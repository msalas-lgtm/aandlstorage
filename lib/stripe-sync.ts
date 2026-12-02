import "server-only";
import type Stripe from "stripe";
import { applyPayment, getBilling, money, type Billing } from "@/lib/billing";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/notify";
import { stripe, stripeConfigured } from "@/lib/stripe";
import { confirmPaidRentals } from "@/lib/rental-payment";

// Records a finished Stripe Checkout payment on the customer's account. Used by the Stripe webhook AND by the customer
// pages, so a payment is recorded even when the webhook is slow, switched off or points at the wrong address.
// It is safe to call any number of times for the same session: a session is only ever recorded once (it is checked
// first, and a unique index on the session id backs that up), so nobody is credited twice.
export type RecordResult = "recorded" | "duplicate" | "ignored" | "error";

export async function recordPaidSession(session: Stripe.Checkout.Session): Promise<RecordResult> {
  if (session.mode !== "payment" || session.payment_status !== "paid") return "ignored";
  const customerId = Number(session.client_reference_id);
  const cents = session.amount_total ?? 0;
  if (!Number.isInteger(customerId) || customerId <= 0 || cents <= 0 || session.currency !== "usd") {
    console.error("Stripe: ignored a session with unusable details", session.id);
    return "ignored";
  }
  const client = db();
  const { data: customer } = await client.from("customers").select("full_name").eq("id", customerId).maybeSingle();
  if (!customer) {
    console.error("Stripe: unknown customer for session", session.id);
    return "ignored";
  }
  const { data: existing } = await client.from("payments").select("id").eq("stripe_session_id", session.id).limit(1);
  if (existing?.length) return "duplicate";

  const intent = typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? "");
  const result = await applyPayment(customerId, cents, "card", intent ? `Stripe ${intent}` : "Stripe", { sessionId: session.id, paymentIntent: intent });
  if (result.error) {
    console.error("Stripe: couldn't record payment", session.id, result.error);
    return "error";
  }
  // A paid first month confirms the rental and rents the unit, with nobody in the office having to accept it.
  await confirmPaidRentals(customerId);
  if (result.duplicate) return "duplicate";
  await sendEmail({
    subject: `Online payment received: ${money(cents)} (${customer.full_name})`,
    text: `${customer.full_name} paid ${money(cents)} by card online.\n\nIt was applied to their account automatically. See Admin > Customers.`,
  });
  return "recorded";
}

const inFlight = new Map<number, Promise<void>>();
const lastFinished = new Map<number, number>();
const SYNC_WINDOW_DAYS = 7;

// Asks Stripe which of this customer's recent checkouts were paid, and records any we don't have yet.
// Requests that arrive while a check is running wait for that same check (they never skip it and read a balance that
// is about to change), and a check that finished a moment ago is reused.
export async function syncCustomerPayments(customerId: number): Promise<void> {
  if (!stripeConfigured()) return;
  const running = inFlight.get(customerId);
  if (running) return running;
  if (Date.now() - (lastFinished.get(customerId) ?? 0) < 2000) return;
  const run = (async () => {
    try {
      const list = await stripe().checkout.sessions.list({ limit: 100, created: { gte: Math.floor(Date.now() / 1000) - SYNC_WINDOW_DAYS * 86400 } });
      for (const session of list.data) {
        if (session.client_reference_id === String(customerId) && session.status === "complete") await recordPaidSession(session);
      }
    } catch (error) {
      console.error("Stripe: couldn't check recent payments", error instanceof Error ? error.message : error);
    } finally {
      lastFinished.set(customerId, Date.now());
      inFlight.delete(customerId);
    }
  })();
  inFlight.set(customerId, run);
  return run;
}

// The customer's billing, brought up to date first. Stripe is only asked when something looks unpaid, so customers who
// owe nothing never cost a Stripe request.
export async function getBillingSynced(customerId: number): Promise<Billing> {
  const billing = await getBilling(customerId);
  if (billing.amountDueCents <= 0) return billing;
  await syncCustomerPayments(customerId);
  return getBilling(customerId, { fresh: true });
}

// Closes any payment forms this customer still has open, so there is never more than one live payment form at a time
// (a second tab, or a double click, can't lead to paying twice).
export async function expireOpenSessions(customerId: number) {
  if (!stripeConfigured()) return;
  try {
    const list = await stripe().checkout.sessions.list({ limit: 100, created: { gte: Math.floor(Date.now() / 1000) - 2 * 3600 } });
    for (const session of list.data) {
      if (session.client_reference_id === String(customerId) && session.mode === "payment" && session.status === "open") {
        await stripe().checkout.sessions.expire(session.id).catch(() => {});
      }
    }
  } catch (error) {
    console.error("Stripe: couldn't close old payment forms", error instanceof Error ? error.message : error);
  }
}
