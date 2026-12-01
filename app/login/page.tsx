import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/app/components/Icon";
import { PageShell } from "@/app/components/PageShell";
import { getPages, getSettings, telHref } from "@/lib/content";
import { getCurrentTenant } from "@/lib/tenant/session";
import { LoginForm } from "./LoginForm";

// Same title as the live site's /login page.
export const metadata: Metadata = {
  title: { absolute: "A&L Self Storage: Log in" },
  alternates: { canonical: "https://www.aandlstorage.com/login" },
};

const BENEFITS = [
  { icon: "card", text: "See your balance and make a payment" },
  { icon: "box", text: "Manage your rentals and recurring billing" },
  { icon: "person", text: "Keep your contact details up to date" },
] as const;

async function LoginBox() {
  if (await getCurrentTenant()) redirect("/dashboard");
  const [pages, settings] = await Promise.all([getPages(), getSettings()]);
  const rentLabel = pages.find((page) => page.path === "/pages/rent")?.loginLinkText || "Not a customer yet? Rent Storage";
  return (
    <div className="lg-grid">
      <aside className="lg-side">
        <span className="lg-eyebrow">
          <i aria-hidden="true" />
          Make a payment / login
        </span>
        <h2>Welcome back</h2>
        <p>Sign in to manage your storage unit online, any time.</p>
        <ul className="lg-benefits">
          {BENEFITS.map((item) => (
            <li key={item.text}>
              <span><Icon name={item.icon} /></span>
              {item.text}
            </li>
          ))}
        </ul>
        <p className="lg-help">
          Need a hand? Call the office at <a href={telHref(settings.phone)}>{settings.phone}</a>.
        </p>
      </aside>
      <div className="lg-card">
        <h1>Log in</h1>
        <p className="lg-sub">Sign in to see your account, your rentals and your balance.</p>
        <LoginForm rentLabel={rentLabel} />
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <PageShell>
      <section className="section inner lg">
        <div className="wrap">
          <Suspense fallback={<div className="lg-grid" aria-busy="true"><div className="lg-side" /><div className="lg-card" /></div>}>
            <LoginBox />
          </Suspense>
        </div>
      </section>
    </PageShell>
  );
}
