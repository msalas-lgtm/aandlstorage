import "server-only";
import { money } from "@/lib/billing";
import { getSettings } from "@/lib/content";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/notify";
import { sendSms, toE164 } from "@/lib/sms";

// Tenants are reminded on the day a charge is due and again when it is 5 and 10 days overdue. The daily billing job runs
// this once a day, so each of those days sends exactly one reminder. Email goes to everyone with an email on file; a text
// only goes to tenants who ticked the text-message consent box in their profile. The office can switch either channel
// off under Messages > Settings; a reminder day that passes while a channel is off is not sent later.
const REMIND_ON_DAYS = [0, 5, 10];

type Entry = {
  customer_id: number;
  entry_date: string;
  kind: string;
  amount_cents: number;
  tax_cents: number;
  paid_cents: number;
  customers: { full_name: string; email: string; phone: string; cell_phone: string; texting_consent: boolean; archived: boolean; credit_cents: number } | null;
};

const daysBetween = (from: string, to: string) => Math.floor((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);

export async function sendDueReminders(today: string) {
  const settings = await getSettings();
  const emailOn = settings.dueReminderEmail !== false;
  const smsOn = settings.dueReminderSms !== false;
  if (!emailOn && !smsOn) return { emailed: 0, texted: 0 };

  const { data } = await db()
    .from("ledger_entries")
    .select("customer_id,entry_date,kind,amount_cents,tax_cents,paid_cents,customers(full_name,email,phone,cell_phone,texting_consent,archived,credit_cents)");
  const unpaid = ((data ?? []) as unknown as Entry[]).filter((entry) => entry.amount_cents + entry.tax_cents - entry.paid_cents > 0 && entry.customers && !entry.customers.archived);

  // One reminder per customer: what they owe in total, and how late their oldest charge is.
  const byCustomer = new Map<number, { entry: Entry; owed: number; remindDay: number | null }>();
  for (const entry of unpaid) {
    const owed = entry.amount_cents + entry.tax_cents - entry.paid_cents;
    const current = byCustomer.get(entry.customer_id) ?? { entry, owed: 0, remindDay: null };
    current.owed += owed;
    const days = daysBetween(entry.entry_date, today);
    if (entry.kind !== "late_fee" && REMIND_ON_DAYS.includes(days) && (current.remindDay === null || days > current.remindDay)) current.remindDay = days;
    byCustomer.set(entry.customer_id, current);
  }

  const site = /^https?:\/\//.test(settings.websiteAddress) ? settings.websiteAddress : `https://${settings.websiteAddress}`;
  let emailed = 0;
  let texted = 0;
  for (const { entry, owed, remindDay } of byCustomer.values()) {
    const customer = entry.customers!;
    const due = Math.max(0, owed - customer.credit_cents);
    if (remindDay === null || due <= 0) continue;
    const first = customer.full_name.split(" ")[0] || "there";
    const when = remindDay === 0 ? "is due today" : `is ${remindDay} days past due`;

    if (emailOn && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) {
      const sent = await sendEmail({
        to: customer.email,
        subject: remindDay === 0 ? `Your storage rent is due today (${money(due)})` : `Your storage payment is ${remindDay} days past due (${money(due)})`,
        text: `Hi ${first},\n\nYour A&L Self Storage balance of ${money(due)} ${when}.\n\nPay online in a minute: ${site}/statement\nQuestions? Call us at ${settings.phone}.\n\nThank you,\nA&L Self Storage`,
      });
      if (sent) emailed += 1;
    }
    if (smsOn && customer.texting_consent && toE164(customer.cell_phone || customer.phone)) {
      const sent = await sendSms(
        customer.cell_phone || customer.phone,
        `A&L Self Storage: Hi ${first}, your balance of ${money(due)} ${when}. Pay at ${site}/statement or call ${settings.phone}. Reply STOP to opt out.`,
      );
      if (sent) texted += 1;
    }
  }
  return { emailed, texted };
}
