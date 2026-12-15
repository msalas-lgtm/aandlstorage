import Link from "next/link";
import { EntityManager } from "../../EntityManager";
import { Notice } from "../../ui";
import { requireAdminRole } from "@/lib/admin/auth";

export default async function LateLienPage({ searchParams }: PageProps<"/admin/past_due_rule_batches">) {
  await requireAdminRole();
  const { edit } = await searchParams;
  return (
    <EntityManager
      entityKey="late_rules"
      edit={typeof edit === "string" ? edit : undefined}
      extra={
        <Notice>
          Rules are applied when you run <Link href="/admin/billing_run"><strong>Monthly Billing</strong></Link>. Each overdue
          charge gets each rule&apos;s fee once. Nothing is emailed or texted to the customer.
        </Notice>
      }
    />
  );
}
