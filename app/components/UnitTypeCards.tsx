import Image from "next/image";
import Link from "next/link";
import type { UnitType } from "@/lib/content";
import { unitArea } from "@/lib/unit-size";
import { Icon } from "./Icon";
import { UnitBrowser } from "./UnitBrowser";

// "$115.00" -> "$115", as shown on the live Rent page.
const formatPrice = (price: string) => price.replace(/\.00$/, "");

// The unit-size cards shared by the public Rent page and the customer's "Rent Storage" page.
// Availability is counted from the units table: no vacant units means the Waiting List button.
export function UnitTypeCards({ units, portal = false }: { units: UnitType[]; portal?: boolean }) {
  // Inside the customer dashboard the buttons go to the signed-in versions of the forms (no username or password).
  const rentPath = portal ? "/rentals/rent" : "/pages/rent/reserve";
  const waitingPath = portal ? "/rentals/waiting_list" : "/waiting_list";
  const available = units.filter((unit) => unit.availability !== "waiting").length;
  return (
    <UnitBrowser total={units.length} available={available}>
      {units.map((unit) => {
        const waiting = unit.availability === "waiting";
        const area = unitArea(unit.name);
        const low = !waiting && Boolean(unit.note);
        const badge = waiting ? "Waiting list" : low ? unit.note.replace(/!$/, "") : "Available now";
        return (
          <article className={`unit-card ${waiting ? "is-full" : "is-open"}`} key={unit.id}>
            <div className="unit-media">
              {unit.image && <Image src={unit.image} alt="" width={180} height={180} sizes="180px" />}
              <span className={`unit-badge ${waiting ? "wait" : low ? "low" : "ok"}`}>
                <i aria-hidden="true" />
                {badge}
              </span>
            </div>
            <div className="unit-main">
              <div className="unit-head">
                <h3>{unit.name}</h3>
                {area && <span className="unit-area">{area} sq ft</span>}
              </div>
              <p className="unit-desc">{unit.description}</p>
            </div>
            <div className="unit-foot">
              <div className="unit-price">
                <strong>{formatPrice(unit.price)}</strong>
                <span>/ month</span>
              </div>
              {waiting ? (
                <Link className="button outline" href={`${waitingPath}?unit_type_id=${unit.id}`}>
                  Join Waiting List
                </Link>
              ) : (
                <Link className="button primary" href={`${rentPath}?unit_type_id=${unit.id}`}>
                  Rent Now
                  <Icon name="arrow" />
                </Link>
              )}
            </div>
          </article>
        );
      })}
    </UnitBrowser>
  );
}
