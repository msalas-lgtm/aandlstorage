import Link from "next/link";
import { PortalPage, portalMetadata } from "@/app/components/PortalPage";
import { Icon } from "@/app/components/Icon";
import { money } from "@/lib/billing";
import { getBillingSynced } from "@/lib/stripe-sync";
import { getSettings, telHref } from "@/lib/content";
import { db } from "@/lib/db";
import type { Tenant } from "@/lib/tenant/session";

export const metadata = portalMetadata("Dashboard");

async function Dashboard({ tenant, searchParams }: { tenant: Tenant; searchParams: PageProps<"/dashboard">["searchParams"] }) {
  const justRented = (await searchParams).rented === "1";
  // Waiting-list sign-ups are matched to the customer by the email on their account.
  const emails = [...new Set([tenant.email, tenant.email.toLowerCase()].filter(Boolean))];
  const [billing, settings, { data: rentals }, { data: waitlist }] = await Promise.all([
    getBillingSynced(tenant.id),
    getSettings(),
    db()
      .from("rentals")
      .select("id,unit_name,monthly_rent_cents,started_on,ended_on,confirmed,units(status),unit_types(name)")
      .eq("customer_id", tenant.id)
      .order("started_on", { ascending: false }),
    emails.length
      ? db()
          .from("waiting_list")
          .select("id,name,unit_type_name,requested_move_in,status,created_at")
          .in("email", emails)
          .in("status", ["waiting", "notified"])
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as { id: number; name: string; unit_type_name: string; requested_move_in: string | null; status: string; created_at: string }[] }),
  ]);
  // A rental the office has removed (ended, deleted, or its unit set back to vacant) must not show here.
  const unitStatus = (rental: NonNullable<typeof rentals>[number]) => {
    const unit = rental.units as { status: string } | { status: string }[] | null;
    return Array.isArray(unit) ? unit[0]?.status : unit?.status;
  };
  const active = (rentals ?? []).filter((rental) => !rental.ended_on && unitStatus(rental) !== "vacant");
  const pending = active.filter((rental) => rental.confirmed === false);
  const confirmed = active.filter((rental) => rental.confirmed !== false);
  // Customers can change their email without verifying it, so an entry only counts as theirs when the name matches too
  // (signed-in sign-ups always use the account name).
  const sameName = (name: string) => name.trim().toLowerCase() === tenant.fullName.trim().toLowerCase();
  const requests = (waitlist ?? []).filter((entry) => sameName(entry.name));
  const day = (iso: string | null) => (iso ? new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("en-US", { dateStyle: "medium" }) : "");
  const typeName = (rental: NonNullable<typeof rentals>[number]) => {
    const type = rental.unit_types as { name: string } | { name: string }[] | null;
    return (Array.isArray(type) ? type[0]?.name : type?.name) ?? "";
  };
  const address = [tenant.address, tenant.city, `${tenant.state} ${tenant.zip}`.trim()].filter(Boolean).join(", ");

  return (
    <>
      {justRented && pending[0] && (
        <p className="form-note ok account-banner" role="status">
          Your unit is reserved! Unit {pending[0].unit_name} is held for you starting {pending[0].started_on}. Your first
          month&apos;s rent ({money(pending[0].monthly_rent_cents)}) is due to complete the rental. Call the office at{" "}
          <a href={telHref(settings.phone)}>{settings.phone}</a> or stop by to pay. We&apos;ll confirm your rental shortly.
        </p>
      )}
      <div className="portal-grid">
        <div className="portal-side">
          <section className="pcard">
            <h2 className="pcard-head">Contact Info</h2>
            <dl className="pcard-body pinfo">
              <div><dt><Icon name="person" />Name</dt><dd>{tenant.fullName}</dd></div>
              <div><dt><Icon name="mail" />Email</dt><dd>{tenant.email || "—"}</dd></div>
              <div><dt><Icon name="phone" />Phone</dt><dd>{tenant.phone || "—"}</dd></div>
              <div><dt><Icon name="phone" />Cell Phone</dt><dd>{tenant.cellPhone || "—"}</dd></div>
              <div><dt><Icon name="pin" />Address</dt><dd>{address || "—"}</dd></div>
            </dl>
            <h2 className="pcard-head">Balance</h2>
            <table className="pcard-body pbalance">
              <tbody>
                <tr><th scope="row">Outstanding</th><td>{money(billing.outstandingCents)}</td></tr>
                <tr><th scope="row">Credit</th><td>{money(billing.creditCents)}</td></tr>
                <tr><th scope="row">Balance</th><td>{money(billing.balanceCents)}</td></tr>
              </tbody>
            </table>
            <div className="pcard-foot">
              <Link className="button primary" href="/statement">Make a Payment</Link>
            </div>
          </section>
        </div>
        <div className="portal-main">
          <section className="pcard">
            <h2 className="pcard-head">Your Rentals</h2>
            <div className="pcard-body">
              {confirmed.length === 0 ? (
                <p className="account-note">
                  {pending.length > 0 ? "Your reservation is below, waiting for confirmation. " : "You have no active rentals. "}
                  <Link href="/rentals">Rent a unit</Link>
                </p>
              ) : (
                <ul className="account-list">
                  {confirmed.map((rental) => (
                    <li key={rental.id}>
                      <strong>Unit {rental.unit_name}</strong>
                      <span>{money(rental.monthly_rent_cents)} / month</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
          {(pending.length > 0 || requests.length > 0) && (
            <section className="pcard">
              <h2 className="pcard-head">Your Requests</h2>
              <div className="pcard-body">
                <ul className="account-list request-list">
                  {pending.map((rental) => (
                    <li key={`r-${rental.id}`}>
                      <div>
                        <strong>Reservation: Unit {rental.unit_name}</strong>
                        <span className="request-sub">
                          {[typeName(rental), `${money(rental.monthly_rent_cents)} / month`, rental.started_on && `Move-in ${day(rental.started_on)}`].filter(Boolean).join(" · ")}
                        </span>
                        <span className="request-sub">
                          Pay your first month&apos;s rent at the office or call <a href={telHref(settings.phone)}>{settings.phone}</a> to complete it.
                        </span>
                      </div>
                      <span className="rented-badge wait">Awaiting confirmation</span>
                    </li>
                  ))}
                  {requests.map((entry) => (
                    <li key={`w-${entry.id}`}>
                      <div>
                        <strong>Waiting list: {entry.unit_type_name}</strong>
                        <span className="request-sub">
                          {[entry.requested_move_in && `Needed by ${day(entry.requested_move_in)}`, `Requested ${day(entry.created_at)}`].filter(Boolean).join(" · ")}
                        </span>
                        {entry.status === "notified" && (
                          <span className="request-sub">We&apos;ve been in touch about this size. Call us if you haven&apos;t heard from us.</span>
                        )}
                      </div>
                      <span className={entry.status === "notified" ? "rented-badge ok" : "rented-badge wait"}>
                        {entry.status === "notified" ? "We contacted you" : "On the waiting list"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}
          {/* Gone once everything is paid, including when the customer's credit covers what they owe. */}
          {billing.amountDueCents > 0 && billing.charges.length > 0 && (
            <section className="pcard">
              <h2 className="pcard-head">Amount Due</h2>
              <div className="pcard-body">
                <ul className="account-list">
                  {billing.charges.slice(0, 5).map((charge) => (
                    <li key={charge.id}>
                      <strong>{charge.item}</strong>
                      <span>{money(charge.dueCents)} · {charge.date}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pcard-foot">
                <Link className="button outline" href="/statement">View statement</Link>
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  );
}

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <PortalPage title="Dashboard" active="/dashboard">
      {(tenant) => <Dashboard tenant={tenant} searchParams={searchParams} />}
    </PortalPage>
  );
}
