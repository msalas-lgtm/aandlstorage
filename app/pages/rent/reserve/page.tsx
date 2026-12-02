import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageBanner } from "@/app/components/PageBanner";
import { PageShell } from "@/app/components/PageShell";
import { bookingWindow } from "@/lib/booking";
import { getRules, getSettings, getUnitTypes, telHref } from "@/lib/content";
import { unitArea } from "@/lib/unit-size";
import { getCurrentTenant } from "@/lib/tenant/session";
import { releaseExpiredHolds } from "@/lib/rental-payment";
import { RentForm } from "./RentForm";

export const metadata: Metadata = {
  title: { absolute: "Rent This Unit | A&L Self Storage" },
  robots: { index: false, follow: true },
};

async function ReserveBody({ searchParams }: { searchParams: PageProps<"/pages/rent/reserve">["searchParams"] }) {
  await connection();
  await releaseExpiredHolds(); // units held by people who never paid go back on sale
  const raw = (await searchParams).unit_type_id;
  const id = Number(Array.isArray(raw) ? raw[0] : raw);
  // Signed-in customers rent from their own dashboard, with no username or password to enter.
  if (await getCurrentTenant()) redirect(`/rentals/rent${id ? `?unit_type_id=${id}` : ""}`);
  const [units, settings, rules] = await Promise.all([getUnitTypes(), getSettings(), getRules()]);
  const unit = units.find((type) => type.id === id && type.onWebsite);

  if (!unit) {
    return (
      <div className="panel">
        <h3>Choose a unit size</h3>
        <p>Please pick a unit size on the Rent page first.</p>
        <p>
          <Link className="button primary" href="/pages/rent">
            See available units
          </Link>
        </p>
      </div>
    );
  }

  if (!rules.onlineRentals) {
    return (
      <div className="panel">
        <h3>Online rentals are paused</h3>
        <p>
          Please call the office at <a href={telHref(settings.phone)}>{settings.phone}</a> to rent a unit.
        </p>
      </div>
    );
  }

  if (unit.vacant === 0) {
    return (
      <div className="panel">
        <h3>{unit.name} is full right now</h3>
        <p>Join the waiting list and we&apos;ll contact you as soon as one opens up.</p>
        <p>
          <Link className="button primary" href={`/waiting_list?unit_type_id=${unit.id}`}>
            Join the Waiting List
          </Link>
        </p>
      </div>
    );
  }

  const { minDate, maxDate } = bookingWindow(rules.moveInWindowDays);
  const price = unit.price.replace(/\.00$/, "");
  const area = unitArea(unit.name);

  return (
    <div className="rent-checkout">
      <aside className="rent-summary" aria-label="Your unit">
        <div className="rent-summary-media">
          {unit.image && <Image src={unit.image} alt="" width={200} height={200} sizes="200px" />}
          {unit.note && <span className="unit-badge low"><i aria-hidden="true" />{unit.note.replace(/!$/, "")}</span>}
        </div>
        <div className="rent-summary-body">
          <div className="unit-head">
            <h2>{unit.name}</h2>
            {area && <span className="unit-area">{area} sq ft</span>}
          </div>
          {unit.description && <p className="unit-desc">{unit.description}</p>}
          <dl className="rent-summary-lines">
            <div><dt>Monthly rent</dt><dd>{price}</dd></div>
            <div className="is-total"><dt>Due to complete the rental</dt><dd>{price}</dd></div>
          </dl>
          <p className="rent-summary-note">
            Pay your first month&apos;s rent by card to rent this unit. The unit is yours as soon as the payment goes
            through, with nothing else to wait for. Questions? Call <a href={telHref(settings.phone)}>{settings.phone}</a>.
          </p>
          <ol className="rent-next">
            <li><span>1</span>We hold a unit for you while you pay</li>
            <li><span>2</span>You pay your first month by card</li>
            <li><span>3</span>Your rental confirms itself and your account is ready</li>
          </ol>
          <Link className="rent-back" href="/pages/rent#sizes">&larr; Choose a different size</Link>
        </div>
      </aside>
      <div className="rent-formcard">
        <RentForm unitTypeId={unit.id} minDate={minDate} maxDate={maxDate} />
      </div>
    </div>
  );
}

export default function ReservePage({ searchParams }: PageProps<"/pages/rent/reserve">) {
  return (
    <PageShell>
      <PageBanner as="h1" title="Rent This Unit" />
      <section className="section inner">
        <div className="wrap">
          <Suspense fallback={<div className="panel" />}>
            <ReserveBody searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </PageShell>
  );
}
