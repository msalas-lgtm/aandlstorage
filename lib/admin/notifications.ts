import "server-only";
import { db } from "@/lib/db";

export type AdminCounts = { tasksDue: number; reservations: number; messages: number; waiting: number };

// The numbers the office needs to act on. The dashboard and the bell in the top bar both use this, so they always agree.
export async function getAdminCounts(): Promise<AdminCounts> {
  const client = db();
  const today = new Date().toISOString().slice(0, 10);
  const head = (table: string) => client.from(table).select("*", { count: "exact", head: true });
  const [tasksDue, reservations, messages, waiting] = await Promise.all([
    head("tasks").is("done_at", null).or(`due_on.is.null,due_on.lte.${today}`).then((r) => r.count ?? 0),
    head("rentals").eq("confirmed", false).is("ended_on", null).then((r) => r.count ?? 0),
    head("contact_messages").eq("status", "new").then((r) => r.count ?? 0),
    head("waiting_list").eq("status", "waiting").then((r) => r.count ?? 0),
  ]);
  return { tasksDue, reservations, messages, waiting };
}
