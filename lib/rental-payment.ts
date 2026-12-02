import "server-only";
import { db } from "@/lib/db";
import { money, voidCharge } from "@/lib/billing";
import { sendEmail } from "@/lib/notify";
import { stripe, stripeConfigured } from "@/lib/stripe";
import { expireOpenSessions, syncCustomerPayments } from "@/lib/stripe-sync";

// Online rentals are pay-first: a unit is only held while the customer pays, and the rental confirms itself the
// moment the payment is recorded. Whoever pays first keeps the unit; an unpaid hold is released.
export const HOLD_MINUTES = 35;
const SESSION_MINUTES = 31; // Stripe's minimum is 30; shorter than the hold so a form can never outlive it
// Reservations made before pay-first rentals went live were paid at the office, so they are never auto-released.
const HOLDS_START = "2026-12-02T00:00:00Z";

export type RentalCheckout = { status: "checkout"; message: ""; clientSecret: string; publishableKey: string } | { status: "error"; message: string };

// Opens a Stripe payment for one rental's first month. The amount comes from the rental's own charge, never the browser.
export async function startRentalCheckout(customerId: number, rentalId: number, phone: string): Promise<RentalCheckout> {
  const fail = (message = `Sorry, we couldn't start the payment. Please try again or call the office at ${phone}.`) => ({ status: "error" as const, message });
  const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY;
  if (!stripeConfigured() || !publishableKey?.startsWith("pk_")) return fail(`Online payments aren't available right now. Please call the office at ${phone} to rent a unit.`);

  const { data: charges } = await db().from("ledger_entries").select("amount_cents,tax_cents,paid_cents").eq("rental_id", rentalId);
  const cents = (charges ?? []).reduce((sum, row) => sum + row.amount_cents + row.tax_cents - row.paid_cents, 0);
  if (cents < 50) return fail();

  await expireOpenSessions(customerId); // only one live payment form at a time
  try {
    const session = await stripe().checkout.sessions.create({
      ui_mode: "embedded_page",
      redirect_on_completion: "never",
      mode: "payment",
      expires_at: Math.floor(Date.now() / 1000) + SESSION_MINUTES * 60,
      line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: cents, product_data: { name: "A&L Self Storage: first month's rent", description: `Account #${customerId}` } } }],
      client_reference_id: String(customerId),
      metadata: { customer_id: String(customerId), rental_id: String(rentalId) },
      payment_intent_data: { metadata: { customer_id: String(customerId), rental_id: String(rentalId) } },
    });
    if (!session.client_secret) return fail();
    return { status: "checkout", message: "", clientSecret: session.client_secret, publishableKey };
  } catch (error) {
    console.error("Stripe rental checkout failed:", error instanceof Error ? error.message : error);
    return fail();
  }
}

// Drops an unpaid hold: its charge, the rental, and the unit goes back on sale.
export async function cancelHold(rentalId: number, unitId: number | null) {
  const client = db();
  const { data: charges } = await client.from("ledger_entries").select("id").eq("rental_id", rentalId);
  for (const charge of charges ?? []) await voidCharge(charge.id);
  await client.from("rentals").delete().eq("id", rentalId).eq("confirmed", false);
  if (unitId) await client.from("units").update({ status: "vacant", updated_at: new Date().toISOString() }).eq("id", unitId).eq("status", "reserved");
}

// A customer's unpaid, still-held rental (if any), so a second click resumes it instead of taking another unit.
export async function findPendingRental(customerId: number): Promise<number | null> {
  const { data } = await db().from("rentals").select("id").eq("customer_id", customerId).eq("confirmed", false).is("ended_on", null).order("id", { ascending: false }).limit(1);
  return data?.[0]?.id ?? null;
}

// Confirms every held rental of this customer whose charges are fully paid, and marks its unit rented.
// Safe to call any number of times.
export async function confirmPaidRentals(customerId: number) {
  const client = db();
  const { data: held } = await client.from("rentals").select("id,unit_id,unit_name,monthly_rent_cents").eq("customer_id", customerId).eq("confirmed", false).is("ended_on", null);
  for (const rental of held ?? []) {
    const { data: charges } = await client.from("ledger_entries").select("amount_cents,tax_cents,paid_cents").eq("rental_id", rental.id);
    const owed = (charges ?? []).reduce((sum, row) => sum + row.amount_cents + row.tax_cents - row.paid_cents, 0);
    if (!charges?.length || owed > 0) continue;
    // Only one caller wins this update, so the office is emailed once.
    const { data: won } = await client.from("rentals").update({ confirmed: true }).eq("id", rental.id).eq("confirmed", false).select("id");
    if (!won?.length) continue;
    if (rental.unit_id) await client.from("units").update({ status: "rented", updated_at: new Date().toISOString() }).eq("id", rental.unit_id);
    const { data: customer } = await client.from("customers").select("full_name").eq("id", customerId).maybeSingle();
    await sendEmail({
      subject: `Unit ${rental.unit_name} rented and paid (${customer?.full_name ?? `account ${customerId}`})`,
      text: `${customer?.full_name ?? "A customer"} paid ${money(rental.monthly_rent_cents)} online and unit ${rental.unit_name} is now rented. Nothing to confirm.`,
    });
  }
}

// Puts units back on sale when their customer never paid within the hold. A payment made right at the deadline is
// recorded first, and any payment form still open is closed, so nobody pays for a unit that is being released.
export async function releaseExpiredHolds() {
  const client = db();
  const cutoff = new Date(Date.now() - HOLD_MINUTES * 60_000).toISOString();
  const { data: stale } = await client
    .from("rentals")
    .select("id,customer_id,unit_id")
    .eq("confirmed", false)
    .is("ended_on", null)
    .gte("created_at", HOLDS_START)
    .lt("created_at", cutoff)
    .limit(25);
  for (const rental of stale ?? []) {
    await expireOpenSessions(rental.customer_id);
    await syncCustomerPayments(rental.customer_id);
    await confirmPaidRentals(rental.customer_id);
    const { data: still } = await client.from("rentals").select("id").eq("id", rental.id).eq("confirmed", false).maybeSingle();
    if (!still) continue;
    const { data: charges } = await client.from("ledger_entries").select("id").eq("rental_id", rental.id);
    for (const charge of charges ?? []) await voidCharge(charge.id);
    await client.from("rentals").delete().eq("id", rental.id);
    if (rental.unit_id) await client.from("units").update({ status: "vacant", updated_at: new Date().toISOString() }).eq("id", rental.unit_id).eq("status", "reserved");
  }
}
