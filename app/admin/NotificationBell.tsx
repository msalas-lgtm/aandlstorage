"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AdminIcon, type AdminIconName } from "./AdminIcon";

type Counts = { tasksDue: number; reservations: number; messages: number; waiting: number };

const ITEMS: { key: keyof Counts; label: string; icon: AdminIconName; href: string }[] = [
  { key: "reservations", label: "Reservations to confirm", icon: "users", href: "/admin/reservations" },
  { key: "messages", label: "New website messages", icon: "mail", href: "/admin/contact_messages" },
  { key: "tasksDue", label: "Tasks due", icon: "tasks", href: "/admin/tasks" },
  { key: "waiting", label: "On the waiting list", icon: "clock", href: "/admin/waiting_customers" },
];

const REFRESH_MS = 30_000;

// Bell in the top bar: live counts of what needs attention. Refreshes every 30 seconds, when the tab is shown again,
// and when it is opened. Numbers come from the same function as the dashboard, so they always match.
export function NotificationBell() {
  const [counts, setCounts] = useState<Counts | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/admin/notifications", { cache: "no-store" });
      if (!response.ok) throw new Error(String(response.status));
      setCounts((await response.json()) as Counts);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, REFRESH_MS);
    const onShow = () => {
      if (!document.hidden) load();
    };
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("focus", onShow);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("focus", onShow);
    };
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const total = counts ? ITEMS.reduce((sum, item) => sum + counts[item.key], 0) : 0;
  const shown = total > 99 ? "99+" : String(total);

  return (
    <div className="adm-bell" ref={box}>
      <button
        type="button"
        className="adm-theme-btn"
        aria-label={total > 0 ? `Notifications, ${total} need attention` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => {
          setOpen((value) => !value);
          load();
        }}
      >
        <AdminIcon name="bell" size={18} />
        {total > 0 && <span className="adm-bell-badge">{shown}</span>}
      </button>
      {open && (
        <div className="adm-bell-panel" role="region" aria-label="Notifications">
          <div className="adm-bell-head">
            <strong>Notifications</strong>
            <span>{failed ? "Couldn't refresh" : total > 0 ? `${total} need attention` : "All caught up"}</span>
          </div>
          {counts ? (
            <ul>
              {ITEMS.map((item) => (
                <li key={item.key}>
                  <Link href={item.href} onClick={() => setOpen(false)} className={counts[item.key] > 0 ? "is-hot" : undefined}>
                    <span className="adm-dot"><AdminIcon name={item.icon} size={16} /></span>
                    <span className="adm-bell-label">{item.label}</span>
                    <em className={`adm-count${counts[item.key] > 0 ? " is-hot" : ""}`}>{counts[item.key]}</em>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="adm-bell-empty">{failed ? "Notifications are unavailable right now." : "Loading..."}</p>
          )}
        </div>
      )}
    </div>
  );
}
