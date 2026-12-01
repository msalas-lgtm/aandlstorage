export type UnitStatus = "vacant" | "reserved" | "rented" | "unavailable";

type RentalLike = { ended_on: string | null; confirmed: boolean | null };

// What a unit really is right now: an active rental decides it (confirmed = rented, awaiting confirmation =
// reserved). Without one, the status saved on the unit is used. This keeps the admin pages in step with
// what the customer sees.
export function effectiveStatus(status: UnitStatus, rentals: RentalLike[] | null | undefined): UnitStatus {
  const active = (rentals ?? []).find((rental) => !rental.ended_on);
  if (!active) return status;
  return active.confirmed === false ? "reserved" : "rented";
}
