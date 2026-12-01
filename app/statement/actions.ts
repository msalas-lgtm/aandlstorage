"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSettings } from "@/lib/content";
import { stripe, stripeConfigured, returnBaseUrl } from "@/lib/stripe";
import { expireOpenSessions, getBillingSynced } from "@/lib/stripe-sync";
import { requireTenant } from "@/lib/tenant/session";

// "checkout" means the payment popup should open: it carries the Checkout session secret and the publishable key.
export type PayState = { status: "idle" | "info" | "error" | "checkout"; message: string; clientSecret?: string; publishableKey?: string };

const MIN_CENTS = 50; // Stripe's minimum charge

// Starts a Stripe Checkout payment for the customer's FULL amount due. Neither the customer nor the amount comes
// from the form: the customer is the signed-in session, and the amount is worked out here from their account, so it
// can't be changed from the browser. The payment is only recorded later when Stripe's signed webhook confirms it
// (app/api/stripe/webhook/route.ts), never from the browser.
export async function proceedToPaymentAction(_prev: PayState, _data: FormData): Promise<PayState> {
  const tenant = await requireTenant();
  const settings = await getSettings();

  if (!stripeConfigured()) {
    return {
      status: "info",
      message: `Online payments aren't switched on yet. To pay now, call the office at ${settings.phone} or stop by during office hours, and we'll record your payment right away.`,
    };
  }

  // Check with Stripe first: a payment made a moment ago (even in another tab) is recorded now, so the amount below is
  // never something that has already been paid. Any payment form still open is closed so only one can be paid.
  const billing = await getBillingSynced(tenant.id);
  const cents = billing.amountDueCents;
  if (cents <= 0) return { status: "error", message: "Nothing is due right now. If you just paid, your payment is already on your account." };
  await expireOpenSessions(tenant.id);
  if (cents < MIN_CENTS) {
    return { status: "error", message: `Amounts under $0.50 can't be paid online. Please call the office at ${settings.phone}.` };
  }

  const host = (await headers()).get("host");
  const base = returnBaseUrl(host ? `${host.startsWith("localhost") ? "http" : "https"}://${host}` : "");
  // With STRIPE_PUBLISHABLE_KEY set, the card form opens in a popup on this page. Without it, Stripe's own page is used.
  const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY;
  const popup = Boolean(publishableKey?.startsWith("pk_"));
  let url: string | null = null;
  let clientSecret: string | null = null;
  try {
    const session = await stripe().checkout.sessions.create({
      ...(popup ? { ui_mode: "embedded_page" as const, redirect_on_completion: "never" as const } : { success_url: `${base}/statement?paid=1`, cancel_url: `${base}/statement?canceled=1` }),
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: cents,
            product_data: { name: "A&L Self Storage payment", description: `Account #${tenant.id}` },
          },
        },
      ],
      client_reference_id: String(tenant.id),
      metadata: { customer_id: String(tenant.id) },
      payment_intent_data: { metadata: { customer_id: String(tenant.id) } },
    });
    url = session.url;
    clientSecret = session.client_secret;
  } catch (error) {
    console.error("Stripe checkout failed:", error instanceof Error ? error.message : error);
  }
  if (popup && clientSecret) return { status: "checkout", message: "", clientSecret, publishableKey };
  if (!url) {
    return { status: "error", message: `Sorry, we couldn't start the payment. Please try again or call the office at ${settings.phone}.` };
  }
  redirect(url);
}
