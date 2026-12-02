import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/admin/auth";
import { getSettings } from "@/lib/content";
import { AdminFrame } from "../AdminFrame";

// The session is read at request time, so the whole panel streams in behind this boundary.
export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="adm-content"><div className="adm-skeleton"><i /><i /><i /></div></div>}>
      <PanelGate>{children}</PanelGate>
    </Suspense>
  );
}

async function PanelGate({ children }: { children: ReactNode }) {
  const me = await currentAdmin();
  if (!me) redirect("/admin/login");
  const hidden = (await getSettings()).hiddenMenu ?? [];
  return <AdminFrame role={me.role} name={me.name || me.email} hidden={hidden}>{children}</AdminFrame>;
}
