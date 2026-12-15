import { notFound } from "next/navigation";
import { GenericPage } from "../../GenericPage";
import { SPECS } from "@/lib/admin/specs";
import { currentAdmin } from "@/lib/admin/auth";
import { pathAllowed } from "@/lib/admin/roles";
import { redirect } from "next/navigation";

// Preview pages that mirror the live admin's layout and fields (see lib/admin/specs.ts).
export default async function AdminGenericPage({ params }: PageProps<"/admin/[...slug]">) {
  const { slug } = await params;
  const me = await currentAdmin();
  if (!me) redirect("/admin/login");
  if (!pathAllowed(me.role, `/admin/${slug.join("/")}`)) redirect("/admin/reports/dashboard");
  const spec = SPECS[`/${slug.join("/")}`];
  if (!spec) notFound();
  return <GenericPage spec={spec} />;
}
