import { randomBytes, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { adminConfigured, startSession } from "@/lib/admin/auth";
import { GOOGLE_ADMIN_DOMAIN, GOOGLE_STATE_COOKIE, googleAllowed, googleConfigured, googleRedirectUri } from "@/lib/admin/google";
import { sessionVersion } from "@/lib/admin/token";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/tenant/password";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

// Step 2: Google sends the person back with a one-time code. We swap it for their identity, check the email is on the
// admin list, and only then start the normal admin session.
export async function GET(request: Request) {
  const fail = (error: string) => {
    const response = NextResponse.redirect(new URL(`/admin/login?error=${error}`, request.url));
    response.cookies.delete({ name: GOOGLE_STATE_COOKIE, path: "/api/admin/google" });
    return response;
  };
  if (!adminConfigured() || !googleConfigured()) return fail("google_off");

  const params = new URL(request.url).searchParams;
  if (params.get("error")) return fail("google_cancelled");
  const code = params.get("code") ?? "";
  const state = params.get("state") ?? "";

  const cookieHeader = request.headers.get("cookie") ?? "";
  const raw = cookieHeader.split(/;\s*/).find((c) => c.startsWith(`${GOOGLE_STATE_COOKIE}=`))?.slice(GOOGLE_STATE_COOKIE.length + 1);
  let saved: { state?: string; nonce?: string; next?: string } = {};
  try {
    saved = JSON.parse(decodeURIComponent(raw ?? ""));
  } catch {
    return fail("google_failed");
  }
  if (!code || !state || !saved.state || !saved.nonce || !same(state, saved.state)) return fail("google_failed");

  // Swap the code for an ID token, straight from Google over HTTPS.
  let claims: Record<string, unknown>;
  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: googleRedirectUri(request),
        grant_type: "authorization_code",
      }),
      cache: "no-store",
    });
    if (!tokenResponse.ok) return fail("google_failed");
    const { id_token } = (await tokenResponse.json()) as { id_token?: string };
    const payload = id_token?.split(".")[1];
    if (!payload) return fail("google_failed");
    claims = JSON.parse(Buffer.from(payload, "base64url").toString());
  } catch {
    return fail("google_failed");
  }

  const email = typeof claims.email === "string" ? claims.email.trim().toLowerCase() : "";
  const issuerOk = claims.iss === "https://accounts.google.com" || claims.iss === "accounts.google.com";
  if (
    !issuerOk ||
    claims.aud !== process.env.GOOGLE_CLIENT_ID ||
    typeof claims.exp !== "number" || claims.exp * 1000 < Date.now() ||
    typeof claims.nonce !== "string" || !same(claims.nonce, saved.nonce) ||
    claims.email_verified !== true ||
    claims.hd !== GOOGLE_ADMIN_DOMAIN
  ) {
    return fail("google_failed");
  }
  // Only the four named accounts, even though other @engin8.io people can sign in to Google.
  if (!googleAllowed(email)) return fail("google_denied");

  // Find the matching admin account, or create it (as an admin) the first time. Google-created accounts get a
  // random password nobody knows, so Google is the only way in for them.
  let { data: user } = await db().from("admin_users").select("id,password_hash,disabled,role").eq("email", email).maybeSingle();
  if (!user) {
    const name = typeof claims.name === "string" ? claims.name.slice(0, 120) : email;
    let { error } = await db().from("admin_users").insert({ email, name, role: "admin", password_hash: hashPassword(randomBytes(32).toString("hex")) });
    if (error && /role/i.test(error.message ?? "")) {
      ({ error } = await db().from("admin_users").insert({ email, name, password_hash: hashPassword(randomBytes(32).toString("hex")) }));
    }
    if (error) return fail("google_failed");
    ({ data: user } = await db().from("admin_users").select("id,password_hash,disabled,role").eq("email", email).maybeSingle());
  }
  if (!user || user.disabled) return fail("google_denied");
  // The four listed accounts are always admins.
  if (user.role !== undefined && user.role !== "admin") await db().from("admin_users").update({ role: "admin" }).eq("id", user.id);

  await db().from("admin_users").update({ last_login_at: new Date().toISOString() }).eq("id", user.id);
  await startSession(`admin:${user.id}`, sessionVersion(process.env.ADMIN_SECRET, user.password_hash));

  const next = saved.next ?? "";
  const target = next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin/reports/dashboard";
  const response = NextResponse.redirect(new URL(target, request.url));
  response.cookies.delete({ name: GOOGLE_STATE_COOKIE, path: "/api/admin/google" });
  return response;
}
