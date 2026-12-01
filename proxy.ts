import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { sqliteAdminRole, sqliteBlogSlugExists } from "@/lib/sqlite-db";
import { pathAllowed, staffRoleOf } from "@/lib/admin/roles";
import { SESSION_COOKIE, TENANT_COOKIE, readToken, tenantSecret, verifyToken } from "@/lib/admin/token";

// The saved role of an admin_users person ("admin" or "manager"), or null when they are disabled, deleted or can't be checked.
// "select=*" is used so a database that doesn't have the role column yet still answers (everyone counts as an admin).
async function adminRoleOf(id: number): Promise<string | null> {
  if (!Number.isInteger(id)) return null;
  if ((process.env.DATABASE_DRIVER ?? "").trim().toLowerCase() === "sqlite") return sqliteAdminRole(id);
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  try {
    const response = await fetch(`${url}/rest/v1/admin_users?select=*&id=eq.${id}&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    if (!response.ok) return null;
    const rows = (await response.json()) as { role?: string; disabled?: boolean }[];
    if (!rows[0] || rows[0].disabled) return null;
    return staffRoleOf(rows[0].role);
  } catch {
    return null;
  }
}

// Asks Supabase whether the post exists (one tiny request, never cached) so deleted or unknown posts get a real 404.
async function blogSlugExists(slug: string) {
  if ((process.env.DATABASE_DRIVER ?? "").trim().toLowerCase() === "sqlite") return sqliteBlogSlugExists(slug);
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return true;
  try {
    const response = await fetch(
      `${url}/rest/v1/blog_posts?select=slug&slug=eq.${encodeURIComponent(slug)}&limit=1`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: "no-store" },
    );
    if (!response.ok) return true; // if the lookup fails, let the page decide
    return ((await response.json()) as unknown[]).length > 0;
  } catch {
    return true;
  }
}

const TENANT_PAGES = ["/account", "/dashboard", "/statement", "/billing_accounts", "/edit_profile", "/rentals"];

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // /blog is a normal page now. Feed readers that were subscribed to the old /blog feed ask for XML
  // (and never for HTML), so they are still served the feed from /blog.rss.
  if (pathname === "/blog") {
    const accept = request.headers.get("accept") ?? "";
    if (/(rss|atom)\+xml|application\/xml|text\/xml/i.test(accept) && !/text\/html/i.test(accept)) {
      return NextResponse.rewrite(new URL("/blog.rss", request.url));
    }
    return NextResponse.next();
  }

  // Unknown or deleted blog posts get a real 404 (not a streamed "soft 404").
  if (pathname.startsWith("/blog/")) {
    let slug = pathname.slice("/blog/".length);
    try {
      slug = decodeURIComponent(slug);
    } catch {
      // keep the raw value
    }
    if (!(await blogSlugExists(slug))) {
      return NextResponse.rewrite(new URL("/blog/__not-found__/missing", request.url));
    }
    return NextResponse.next();
  }

  // The customer pages need a tenant session (each page checks again against the database).
  if (TENANT_PAGES.some((page) => pathname === page || pathname.startsWith(`${page}/`))) {
    const sub = readToken(request.cookies.get(TENANT_COOKIE)?.value, tenantSecret(process.env.ADMIN_SECRET));
    return sub?.startsWith("tenant:") ? NextResponse.next() : NextResponse.redirect(new URL("/login", request.url));
  }

  // Keeps every /admin page behind the login. Server actions check the session again.
  if (!pathname.startsWith("/admin") || pathname === "/admin/login") return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (verifyToken(token, process.env.ADMIN_SECRET)) {
    // Managers can't open settings, website content, prices or other admin-only pages. The role is read from the database
    // (not from the cookie), so changing someone's role takes effect on their very next click. Admin-only server actions
    // check the role again themselves.
    if (!pathAllowed("manager", pathname)) {
      const subject = readToken(token, process.env.ADMIN_SECRET);
      if (subject?.startsWith("admin:") && (await adminRoleOf(Number(subject.slice(6)))) !== "admin") {
        return NextResponse.redirect(new URL("/admin/reports/dashboard", request.url));
      }
    }
    return NextResponse.next();
  }

  const login = new URL("/admin/login", request.url);
  if (pathname !== "/admin") login.searchParams.set("next", pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
    "/blog",
    "/blog/:slug+",
    "/account",
    "/dashboard",
    "/statement/:path*",
    "/statement",
    "/billing_accounts",
    "/edit_profile/:path*",
    "/edit_profile",
    "/rentals",
    "/rentals/:path*",
  ],
};
