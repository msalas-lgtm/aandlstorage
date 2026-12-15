import { EntityManager } from "../../EntityManager";
import { requireAdminRole } from "@/lib/admin/auth";

export default async function ManualFeesPage({ searchParams }: PageProps<"/admin/manual_fees">) {
  await requireAdminRole();
  const { edit } = await searchParams;
  return <EntityManager entityKey="fees" edit={typeof edit === "string" ? edit : undefined} />;
}
