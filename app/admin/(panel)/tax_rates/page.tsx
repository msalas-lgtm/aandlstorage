import { EntityManager } from "../../EntityManager";
import { requireAdminRole } from "@/lib/admin/auth";

export default async function TaxRatesPage({ searchParams }: PageProps<"/admin/tax_rates">) {
  await requireAdminRole();
  const { edit } = await searchParams;
  return <EntityManager entityKey="tax_rates" edit={typeof edit === "string" ? edit : undefined} />;
}
