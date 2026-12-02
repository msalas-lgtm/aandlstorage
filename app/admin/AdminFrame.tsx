"use client";

import Image from "next/image";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { findNav, flatNav, visibleNav, type NavItem } from "@/lib/admin/nav";
import { pathAllowed, type StaffRole } from "@/lib/admin/roles";
import { AdminIcon } from "./AdminIcon";
import { NotificationBell } from "./NotificationBell";
import { logoutAction } from "./actions";

function isActive(item: NavItem, pathname: string, search: string) {
  if (item.external) return false;
  const [itemPath, itemQuery] = item.href.split("?");
  if (itemQuery) {
    return pathname === itemPath && search === `?${itemQuery}`;
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

// Small spinner shown inside a sidebar link while its page is loading.
function LinkPending() {
  const { pending } = useLinkStatus();
  return pending ? <span className="adm-link-pending" aria-hidden="true" /> : null;
}

// Letters for the round avatar: two initials from a name, or the first two letters of an email.
function initials(name: string) {
  const words = name.split(/[\s@._-]+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

export function AdminFrame({ children, role = "admin", name = "", hidden = [] }: { children: ReactNode; role?: StaffRole; name?: string; hidden?: string[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const params = useSearchParams();
  const search = params.toString() ? `?${params.toString()}` : "";
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(document.documentElement.getAttribute("data-admin-theme") === "dark");
  }, []);
  const toggleTheme = () => {
    const next = dark ? "light" : "dark";
    document.documentElement.setAttribute("data-admin-theme", next);
    try {
      localStorage.setItem("adm-theme", next);
    } catch {}
    setDark(!dark);
  };

  // The menu only lists pages this role may open. (The server blocks the rest even if the address is typed in.)
  const navGroups = useMemo(
    () => visibleNav(hidden).map((group) => ({ ...group, items: group.items.filter((item) => item.external || pathAllowed(role, item.href)) })).filter((group) => group.items.length > 0),
    [role, hidden],
  );

  const activeGroup = useMemo(() => {
    const onReports = pathname.startsWith("/admin/reports") && !pathname.startsWith("/admin/reports/dashboard");
    return (
      navGroups.find((group) => group.items.some((item) => isActive(item, pathname, search)))?.id ??
      (onReports ? "reports" : "dashboard")
    );
  }, [pathname, search, navGroups]);

  // Only one section is open at a time. Until the user clicks a section, the one holding the current page is open;
  // null means they closed it. Going to a page in another section opens that section again.
  const [openId, setOpenId] = useState<string | null | undefined>(undefined);
  useEffect(() => setOpenId(undefined), [activeGroup]);

  const current = findNav(pathname, search);
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const shown = new Set(navGroups.flatMap((group) => group.items.map((item) => item.href)));
    return flatNav()
      .filter((item) => !item.external && shown.has(item.href) && `${item.label} ${item.group}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [query, navGroups]);

  return (
    <div className="adm">
      {menuOpen && <div className="adm-scrim" onClick={() => setMenuOpen(false)} />}
      <aside className={menuOpen ? "adm-side is-open" : "adm-side"} aria-label="Admin navigation">
        <Link href="/admin/reports/dashboard" className="adm-brand" onClick={() => setMenuOpen(false)}>
          <Image src="/assets/logo.png" alt="A&L Self Storage" width={453} height={270} />
          <div>
            <strong>A&amp;L Self Storage</strong>
            <span>Admin</span>
          </div>
        </Link>
        {navGroups.map((group) => {
          const expanded = (openId === undefined ? activeGroup : openId) === group.id;
          return (
            <div className="adm-group" key={group.id}>
              <button
                type="button"
                className="adm-group-btn"
                aria-expanded={expanded}
                onClick={() => setOpenId(expanded ? null : group.id)}
              >
                {group.label}
                <AdminIcon name="chevron" size={14} />
              </button>
              {expanded && (
                <div className="adm-links">
                  {group.items.map((item) =>
                    item.external ? (
                      <a key={item.label} className="adm-link" href={item.href} target="_blank" rel="noopener noreferrer">
                        {item.label}
                        <span className="adm-ext">
                          <AdminIcon name="external" size={13} />
                        </span>
                      </a>
                    ) : (
                      <Link
                        key={item.href}
                        className="adm-link"
                        href={item.href}
                        aria-current={isActive(item, pathname, search) ? "page" : undefined}
                        onClick={() => setMenuOpen(false)}
                      >
                        {item.label}
                        <LinkPending />
                      </Link>
                    ),
                  )}
                </div>
              )}
            </div>
          );
        })}
      </aside>

      <div className="adm-main">
        <div className="adm-top">
          <button className="adm-menu-btn" type="button" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
            <AdminIcon name="menu" />
          </button>
          <div className="adm-crumbs">
            <span>{current?.group ?? "Admin"}</span>
            <span>/</span>
            <strong>{current?.label ?? "Page"}</strong>
          </div>
          <div className="adm-search">
            <AdminIcon name="search" size={17} />
            <input
              type="search"
              placeholder="Search admin pages"
              aria-label="Search admin pages"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setTimeout(() => setFocused(false), 120)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && results[0]) {
                  router.push(results[0].href);
                  setQuery("");
                }
              }}
            />
            {focused && results.length > 0 && (
              <div className="adm-results">
                {results.map((item) => (
                  <Link key={item.href} href={item.href} onClick={() => setQuery("")}>
                    {item.label}
                    <small>{item.group}</small>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <NotificationBell />
          <button type="button" className="adm-theme-btn" onClick={toggleTheme} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Light mode" : "Dark mode"}>
            <AdminIcon name={dark ? "sun" : "moon"} size={18} />
          </button>
          <div className="adm-user">
            <span className="adm-avatar" title={`${name} (${role})`} aria-hidden="true">{initials(name || "A L")}</span>
            <form action={logoutAction}>
              <button className="adm-btn is-small" type="submit">
                <AdminIcon name="logout" size={14} />
                Log out
              </button>
            </form>
          </div>
        </div>
        <div className="adm-content">{children}</div>
      </div>
    </div>
  );
}
