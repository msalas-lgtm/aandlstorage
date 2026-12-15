import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { adminConfigured } from "@/lib/admin/auth";
import { GOOGLE_ADMIN_DOMAIN, GOOGLE_STATE_COOKIE, googleConfigured, googleRedirectUri } from "@/lib/admin/google";

// Step 1: send the person to Google. A random state (kept in a short-lived cookie) ties the answer to this browser.
export async function GET(request: Request) {
  const back = (error: string) => NextResponse.redirect(new URL(`/admin/login?error=${error}`, request.url));
  if (!adminConfigured() || !googleConfigured()) return back("google_off");

  const state = randomBytes(24).toString("base64url");
  const nonce = randomBytes(24).toString("base64url");
  const next = new URL(request.url).searchParams.get("next") ?? "";

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID!);
  url.searchParams.set("redirect_uri", googleRedirectUri(request));
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  url.searchParams.set("nonce", nonce);
  url.searchParams.set("hd", GOOGLE_ADMIN_DOMAIN);
  url.searchParams.set("prompt", "select_account");

  const response = NextResponse.redirect(url);
  response.cookies.set(GOOGLE_STATE_COOKIE, JSON.stringify({ state, nonce, next }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/admin/google",
    maxAge: 600,
  });
  return response;
}
