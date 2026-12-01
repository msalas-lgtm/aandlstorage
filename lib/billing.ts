import "server-only";
import { db } from "@/lib/db";

// Billing model:
//  - A charge (rent, fee, ...) is a ledger entry. Its amount plus tax is what is owed; paid_cents is what has been paid.
//  - A payment pays the oldest unpaid charges first. Credit on the account is applied first, and any
//    amount left over (or not enough to pay a charge in full) is added to the credit.
//  - Balance = what is outstanding minus the credit.

export type Charge = {
  id: number;
  date: string;
  item: string;
  description: string;
  amountCents: number;
  taxCents: number;
  paidCents: number;
  dueCents: number;
  rentalId: number | null;
};

export type Billing = {
  charges: Charge[]; // charges that still have an amount due, oldest first
  outstandingCents: number;
  creditCents: number;
  balanceCents: number; // outstanding minus credit (negative means the customer is in credit)
  amountDueCents: number; // what they still need to pay after credit is applied
};

type LedgerRow = {
  id: number;
  entry_date: string;
  item: string;
  description: string;
  amount_cents: number;
  tax_cents: number;
  paid_cents: number;
  rental_id: number | null;
};

export function summarize(rows: LedgerRow[], creditCents: number): Billing {
  const charges = rows
    .map((row) => ({
      id: row.id,
      date: row.entry_date,
      item: row.item,
      description: row.description,
      amountCents: row.amount_cents,
      taxCents: row.tax_cents,
      paidCents: row.paid_cents,
      dueCents: row.amount_cents + row.tax_cents - row.paid_cents,
      rentalId: row.rental_id,
    }))
    .filter((charge) => charge.dueCents > 0)
    .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  const outstandingCents = charges.reduce((sum, charge) => sum + charge.dueCents, 0);
  return {
    charges,
    outstandingCents,
    creditCents,
    balanceCents: outstandingCents - creditCents,
    amountDueCents: Math.max(0, outstandingCents - creditCents),
  };
}

// `fresh` re-reads the account even if it was already read earlier in the same page render. Next.js reuses the result of an
// identical database read within one render, so without this a balance read again right after a payment was recorded would
// still show the old, unpaid amount. An abort signal is what tells Next.js not to reuse the earlier result.
export async function getBilling(customerId: number, options: { fresh?: boolean } = {}): Promise<Billing> {
  const client = db();
  const signal = options.fresh ? new AbortController().signal : undefined;
  const ledger = client.from("ledger_entries").select("*").eq("customer_id", customerId);
  const credit = client.from("customers").select("credit_cents").eq("id", customerId);
  const [{ data: rows }, { data: customer }] = await Promise.all([signal ? ledger.abortSignal(signal) : ledger, (signal ? credit.abortSignal(signal) : credit).maybeSingle()]);
  return summarize((rows ?? []) as LedgerRow[], customer?.credit_cents ?? 0);
}

export async function addCharge(
  customerId: number,
  charge: { item: string; description?: string; amountCents: number; taxCents?: number; date?: string; rentalId?: number | null; kind?: string },
) {
  return db().from("ledger_entries").insert({
    customer_id: customerId,
    rental_id: charge.rentalId ?? null,
    entry_date: charge.date ?? new Date().toISOString().slice(0, 10),
    item: charge.item,
    description: charge.description ?? "",
    amount_cents: charge.amountCents,
    tax_cents: charge.taxCents ?? 0,
    kind: charge.kind ?? "other",
  });
}

// Payments for the same customer are applied one at a time (within this server), so two payments that arrive together
// can't both read the same unpaid charges and overwrite each other.
const customerLocks = new Map<number, Promise<unknown>>();
async function withCustomerLock<T>(customerId: number, task: () => Promise<T>): Promise<T> {
  const previous = customerLocks.get(customerId) ?? Promise.resolve();
  const next = previous.catch(() => {}).then(task);
  customerLocks.set(customerId, next);
  try {
    return await next;
  } finally {
    if (customerLocks.get(customerId) === next) customerLocks.delete(customerId);
  }
}

// Records a payment and applies it: credit first, then the oldest charges, then any leftover becomes credit.
// For Stripe payments, `stripe` carries the Checkout session id: a unique index makes a repeated confirmation a no-op (duplicate: true).
//
// Every change is checked against what was read, so a payment recorded at the same moment on another server can't be
// overwritten or lost: a charge is only updated if nobody else has changed it, and the credit is changed by the amount
// this payment adds or uses (not set to a total), so simultaneous payments add up correctly.
export async function applyPayment(
  customerId: number,
  amountCents: number,
  method: string,
  note = "",
  stripe?: { sessionId: string; paymentIntent: string },
) {
  return withCustomerLock(customerId, async () => {
    const client = db();
    const { error } = await client.from("payments").insert({
      customer_id: customerId,
      amount_cents: amountCents,
      method,
      note,
      ...(stripe ? { stripe_session_id: stripe.sessionId, stripe_payment_intent: stripe.paymentIntent } : {}),
    });
    if (error) return stripe && error.code === "23505" ? { error: null, duplicate: true } : { error: error.message, duplicate: false };

    const { data: customer } = await client.from("customers").select("credit_cents").eq("id", customerId).maybeSingle();
    const startCredit = customer?.credit_cents ?? 0;
    const { data: rows } = await client.from("ledger_entries").select("*").eq("customer_id", customerId);
    const billing = summarize((rows ?? []) as LedgerRow[], 0);

    let available = startCredit + amountCents;
    for (const charge of billing.charges) {
      if (available <= 0) break;
      let due = charge.dueCents;
      let paid = charge.paidCents;
      for (let attempt = 0; attempt < 4 && due > 0 && available > 0; attempt += 1) {
        const pay = Math.min(due, available);
        const { data: updated } = await client.from("ledger_entries").update({ paid_cents: paid + pay }).eq("id", charge.id).eq("paid_cents", paid).select("id");
        if (updated?.length) {
          available -= pay;
          break;
        }
        // Someone else changed this charge a moment ago: look at it again and use what is still owed.
        const { data: fresh } = await client.from("ledger_entries").select("amount_cents,tax_cents,paid_cents").eq("id", charge.id).maybeSingle();
        if (!fresh) break;
        paid = fresh.paid_cents;
        due = fresh.amount_cents + fresh.tax_cents - fresh.paid_cents;
      }
    }

    // Whatever is left over (or whatever credit was used) changes the credit by the difference.
    const delta = available - startCredit;
    if (delta !== 0) {
      for (let attempt = 0; attempt < 6; attempt += 1) {
        const { data: current } = await client.from("customers").select("credit_cents").eq("id", customerId).maybeSingle();
        const now = current?.credit_cents ?? 0;
        const { data: updated } = await client
          .from("customers")
          .update({ credit_cents: Math.max(0, now + delta), updated_at: new Date().toISOString() })
          .eq("id", customerId)
          .eq("credit_cents", now)
          .select("id");
        if (updated?.length) break;
      }
    } else {
      await client.from("customers").update({ updated_at: new Date().toISOString() }).eq("id", customerId);
    }
    return { error: null, duplicate: false };
  });
}

// Removes a charge. Whatever was already paid toward it goes back to the customer as credit.
export async function voidCharge(chargeId: number) {
  const client = db();
  const { data: entry } = await client.from("ledger_entries").select("customer_id,paid_cents").eq("id", chargeId).maybeSingle();
  if (!entry) return;
  if (entry.paid_cents > 0) {
    const { data: customer } = await client.from("customers").select("credit_cents").eq("id", entry.customer_id).maybeSingle();
    await client.from("customers").update({ credit_cents: (customer?.credit_cents ?? 0) + entry.paid_cents }).eq("id", entry.customer_id);
  }
  await client.from("ledger_entries").delete().eq("id", chargeId);
}

export const money = (cents: number) =>
  `${cents < 0 ? "-" : ""}$${(Math.abs(cents) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
