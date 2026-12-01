import type Stripe from "stripe";
import { saveAutopayCard } from "@/lib/autopay";
import { db } from "@/lib/db";
import { stripe, stripeConfigured } from "@/lib/stripe";
import { recordPaidSession } from "@/lib/stripe-sync";

// Stripe calls this after a customer pays. It is the only place an online card payment is recorded.
// Every call is checked against STRIPE_WEBHOOK_SECRET, so nobody else can fake a payment.
export async function POST(request: Request) {
  if (!stripeConfigured()) return new Response("Stripe is not set up", { status: 503 });

  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });

  let event: Stripe.Event;
  try {
    // The signature covers the exact raw body, so read it as text and do not parse it first.
    event = stripe().webhooks.constructEvent(await request.text(), signature, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  // A customer saved a card for autopay (the "Add Payment Account" popup).
  if (event.type === "checkout.session.completed" && (event.data.object as Stripe.Checkout.Session).mode === "setup") {
    const session = event.data.object as Stripe.Checkout.Session;
    const customerId = Number(session.client_reference_id);
    const stripeCustomerId = typeof session.customer === "string" ? session.customer : (session.customer?.id ?? "");
    const setupIntentId = typeof session.setup_intent === "string" ? session.setup_intent : (session.setup_intent?.id ?? "");
    if (!Number.isInteger(customerId) || customerId <= 0 || !stripeCustomerId || !setupIntentId) return new Response("ok");

    // Only trust a card saved for the Stripe customer we created for this account.
    const { data: owner } = await db().from("customers").select("stripe_customer_id").eq("id", customerId).maybeSingle();
    if (!owner || owner.stripe_customer_id !== stripeCustomerId) {
      console.error("Stripe webhook: card saved for a mismatched customer", session.id);
      return new Response("ok");
    }
    try {
      const intent = await stripe().setupIntents.retrieve(setupIntentId);
      const method = typeof intent.payment_method === "string" ? intent.payment_method : intent.payment_method?.id;
      if (intent.status === "succeeded" && method) await saveAutopayCard(customerId, stripeCustomerId, method);
    } catch (error) {
      console.error("Stripe webhook: couldn't save the card", session.id, error instanceof Error ? error.message : error);
      return new Response("Could not save the card", { status: 500 });
    }
    return new Response("ok");
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object as Stripe.Checkout.Session;
    // The same routine the customer pages use, so a payment is recorded once however it is noticed.
    // A failure returns 500 so Stripe tries again later; nothing is lost.
    if ((await recordPaidSession(session)) === "error") return new Response("Could not record payment", { status: 500 });
  }

  return new Response("ok");
}
