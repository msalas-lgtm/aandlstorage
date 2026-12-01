import type { HoursRow } from "@/lib/content";
import { hoursText } from "@/lib/content";

export type HoursGroup = { first: string; last: string; text: string; days: number };

// Joins neighbouring days with the same hours into one line, so Monday to Friday 9 to 4 becomes a single "Mon–Fri" row.
export function groupHours(rows: HoursRow[]): HoursGroup[] {
  const groups: HoursGroup[] = [];
  for (const row of rows) {
    const text = hoursText(row);
    const last = groups[groups.length - 1];
    if (last && last.text === text) {
      last.last = row.day;
      last.days += 1;
    } else {
      groups.push({ first: row.day, last: row.day, text, days: 1 });
    }
  }
  return groups;
}

// "Monday" / "Friday" -> "Mon–Fri" (or the full names when `short` is false). One day shows just its name.
export function groupLabel(group: HoursGroup, short = true) {
  const name = (day: string) => (short ? day.slice(0, 3) : day);
  return group.first === group.last ? name(group.first) : `${name(group.first)}–${name(group.last)}`;
}
