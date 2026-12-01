import { isAdmin } from "@/lib/admin/auth";
import { getAdminCounts } from "@/lib/admin/notifications";

// Live counts for the bell in the admin top bar. Signed-in admins only, never cached.
export async function GET() {
  if (!(await isAdmin())) return new Response("Sign in required", { status: 401 });
  try {
    return Response.json(await getAdminCounts(), { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return new Response("Unavailable", { status: 503, headers: { "Cache-Control": "private, no-store" } });
  }
}
