"use client";

import { useEffect, useState } from "react";

type Row = { day: string; status: "Open" | "Closed"; open: string; close: string };

// "9:00 AM" -> minutes after midnight (null when the text isn't a time).
function minutes(time: string) {
  const match = time.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (!match) return null;
  const hour = (Number(match[1]) % 12) + (match[3].toUpperCase() === "PM" ? 12 : 0);
  return hour * 60 + Number(match[2] ?? 0);
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function status(rows: Row[], now: Date): { open: boolean; label: string } | null {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "long", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(now);
  const day = parts.find((part) => part.type === "weekday")?.value ?? "";
  const clock = Number(parts.find((part) => part.type === "hour")?.value ?? 0) * 60 + Number(parts.find((part) => part.type === "minute")?.value ?? 0);
  const today = rows.find((row) => row.day === day);
  if (!today) return null;
  const opens = minutes(today.open);
  const closes = minutes(today.close);
  if (today.status === "Open" && opens !== null && closes !== null) {
    if (clock >= opens && clock < closes) return { open: true, label: `Open now · until ${today.close}` };
    if (clock < opens) return { open: false, label: `Closed · opens today at ${today.open}` };
  }
  // Closed right now: find the next day with opening hours.
  const start = DAYS.indexOf(day);
  for (let step = 1; step <= 7; step += 1) {
    const name = DAYS[(start + step) % 7];
    const next = rows.find((row) => row.day === name && row.status === "Open");
    if (next) return { open: false, label: `Closed · opens ${step === 1 ? "tomorrow" : name} at ${next.open}` };
  }
  return { open: false, label: "Closed" };
}

// "Open now" badge. It works out the state in the browser (New York time), so it is always current.
export function OpenNow({ hours }: { hours: Row[] }) {
  const [state, setState] = useState<{ open: boolean; label: string } | null>(null);
  useEffect(() => {
    const update = () => setState(status(hours, new Date()));
    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, [hours]);
  if (!state) return <span className="open-now is-pending">Office hours</span>;
  return (
    <span className={`open-now ${state.open ? "is-open" : "is-closed"}`}>
      <i aria-hidden="true" />
      {state.label}
    </span>
  );
}
