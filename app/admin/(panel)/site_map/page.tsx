import Link from "next/link";
import { connection } from "next/server";
import { PageHeader } from "../../ui";
import { getUnitTypes } from "@/lib/content";
import { db, unwrap } from "@/lib/db";
import { effectiveStatus, type UnitStatus } from "@/lib/admin/unit-status";

type Unit = { id: number; name: string; unit_type_id: number | null; status: UnitStatus; rentals: { ended_on: string | null; confirmed: boolean | null }[] };

export default async function SiteMapPage() {
  await connection();
  const types = await getUnitTypes();
  const units = (unwrap(await db().from("units").select("id,name,unit_type_id,status,rentals(ended_on,confirmed)").limit(1000), "units") as unknown as Unit[])
    .map((unit) => ({ ...unit, status: effectiveStatus(unit.status, unit.rentals) }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

  const groups = [
    ...types.map((type) => ({ key: String(type.id), title: type.name, units: units.filter((unit) => unit.unit_type_id === type.id) })),
    { key: "none", title: "No unit type", units: units.filter((unit) => !unit.unit_type_id) },
  ].filter((group) => group.units.length > 0);
  const vacant = units.filter((unit) => unit.status === "vacant").length;

  return (
    <>
      <PageHeader title="Site Map" description={`Layout of the facility by unit size. ${units.length - vacant} of ${units.length} units are not vacant.`} />
      <div className="adm-legend">
        <span><i style={{ background: "#e3e6ec" }} />Vacant</span>
        <span><i style={{ background: "#e5484d" }} />Not vacant (rented, reserved or unavailable)</span>
      </div>
      <div className="adm-sitemap">
        {groups.map((group) => (
          <div className="adm-building" key={group.key}>
            <h4>{group.title}</h4>
            <div className="adm-units">
              {group.units.map((unit) => (
                <Link key={unit.id} href={`/admin/units/${unit.id}/edit`} className={`adm-unit ${unit.status === "unavailable" ? "late" : unit.status}`} title={unit.status}>
                  {unit.name}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
