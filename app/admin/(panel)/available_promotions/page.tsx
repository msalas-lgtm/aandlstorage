import { EntityManager } from "../../EntityManager";
import { requireAdminRole } from "@/lib/admin/auth";

export default async function PromotionsPage({ searchParams }: PageProps<"/admin/available_promotions">) {
  await requireAdminRole();
  const { edit } = await searchParams;
  return <EntityManager entityKey="promotions" edit={typeof edit === "string" ? edit : undefined} />;
}
