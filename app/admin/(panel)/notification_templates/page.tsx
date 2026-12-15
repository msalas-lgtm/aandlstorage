import { EntityManager } from "../../EntityManager";
import { requireAdminRole } from "@/lib/admin/auth";

export default async function TemplatesPage({ searchParams }: PageProps<"/admin/notification_templates">) {
  await requireAdminRole();
  const { edit } = await searchParams;
  return <EntityManager entityKey="letter_templates" edit={typeof edit === "string" ? edit : undefined} />;
}
