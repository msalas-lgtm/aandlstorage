import { cleanHtml } from "@/lib/sanitize";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageBanner } from "@/app/components/PageBanner";
import { JsonLd } from "@/app/components/JsonLd";
import { PageShell } from "@/app/components/PageShell";
import { UnitTypeCards } from "@/app/components/UnitTypeCards";
import defaults from "@/content/rent-page-content.json";
import { Icon } from "@/app/components/Icon";
import { getPages, getSettings, getUnitTypes, telHref } from "@/lib/content";
import { breadcrumbSchema, offerCatalogSchema } from "@/lib/seo-extra";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/pages/rent");
}

type RentContent = typeof defaults;

// "1. Select Storage Unit Size" -> { n: "1", label: "Select Storage Unit Size" }. The wording comes from the admin dashboard.
function stepParts(step: string, index: number) {
  const match = step.match(/^\s*(\d+)\s*[.)]\s*(.*)$/);
  return match ? { n: match[1], label: match[2] } : { n: String(index + 1), label: step };
}

const TRUST = [
  { icon: "box", text: "Easy drive-up access" },
  { icon: "shield", text: "Clean & secure units" },
  { icon: "card", text: "Rent & pay online" },
] as const;

// Everything on this page comes from the admin dashboard: the unit types, prices, photos and
// availability (counted from the units table), plus the text blocks (Website > Pages > Rent).
async function LiveUnitCards() {
  const units = (await getUnitTypes()).filter((unit) => unit.onWebsite);
  return (
    <>
      <UnitTypeCards units={units} />
      <JsonLd data={offerCatalogSchema(units)} />
    </>
  );
}

export default async function RentPage() {
  const [pages, settings] = await Promise.all([getPages(), getSettings()]);
  const saved = (pages.find((page) => page.path === "/pages/rent")?.content ?? {}) as Partial<RentContent>;
  const text: RentContent = { ...defaults, ...saved };

  return (
    <PageShell>
      <PageBanner title={text.bannerTitle}>
        <ol className="steps">
          {text.steps.map((step, index) => {
            const { n, label } = stepParts(step, index);
            return (
              <li key={step}>
                <span className="step-num" aria-hidden="true">{n}</span>
                <h3>{label}</h3>
              </li>
            );
          })}
        </ol>
      </PageBanner>

      <section className="section inner">
        <div className="wrap">
          <div className="rent-intro prose">
            <h1>{text.heading}</h1>
            <p dangerouslySetInnerHTML={{ __html: cleanHtml(text.introHtml) }} />
            <ul className="rent-trust">
              {TRUST.map((item) => (
                <li key={item.text}>
                  <Icon name={item.icon} />
                  {item.text}
                </li>
              ))}
            </ul>
          </div>

          <div className="rent-choose">
            <h2>Choose your unit size</h2>
            <p>Prices are per month. Sizes with no vacant units can join the waiting list.</p>
          </div>

          <Suspense fallback={<div className="unit-grid" aria-busy="true" />}>
            <LiveUnitCards />
          </Suspense>
        </div>
      </section>

      <section className="section inner why-rent">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <h2>{text.whyHeading}</h2>
            </div>
          </div>
          <div className="why-grid">
            {text.why.map((block, index) => (
              <article key={block.title}>
                <span className="why-num" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <h3>{block.title}</h3>
                <p dangerouslySetInnerHTML={{ __html: cleanHtml(block.html) }} />
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="section inner rent-help">
        <div className="wrap">
          <div className="rent-help-card">
            <div>
              <h2>Not sure which size you need?</h2>
              <p>Call the office anytime and we&apos;ll help you pick the right unit.</p>
            </div>
            <div className="rent-help-actions">
              <a className="button primary" href={telHref(settings.phone)}>
                <Icon name="phone" />
                Call {settings.phone}
              </a>
              <a className="button outline" href="#sizes">
                See unit sizes
              </a>
            </div>
          </div>
        </div>
      </section>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Rent Storage", path: "/pages/rent" }])} />
    </PageShell>
  );
}
