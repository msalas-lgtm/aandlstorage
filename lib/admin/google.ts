import "server-only";

// Sign in with Google for the admin dashboard. Only these Google accounts may sign in, and only as admins.
// Any other @engin8.io address (or any other domain) is turned away.
export const GOOGLE_ADMIN_DOMAIN = "engin8.io";
export const GOOGLE_ADMIN_EMAILS = [
  "robert@engin8.io",
  "msalas@engin8.io",
  "ritchie.diputado@engin8.io",
  "henrik@engin8.io",
] as const;

export const GOOGLE_STATE_COOKIE = "al_google_oauth";

export function googleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function googleAllowed(email: string) {
  const e = email.trim().toLowerCase();
  return e.endsWith(`@${GOOGLE_ADMIN_DOMAIN}`) && (GOOGLE_ADMIN_EMAILS as readonly string[]).includes(e);
}

// The address Google sends people back to. It must also be listed in the Google Cloud OAuth client.
export function googleRedirectUri(request: Request) {
  const base = process.env.NODE_ENV === "production" && process.env.SITE_URL ? process.env.SITE_URL : new URL(request.url).origin;
  return `${base.replace(/\/+$/, "")}/api/admin/google/callback`;
}
