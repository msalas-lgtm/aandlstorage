import type { ReactNode } from "react";
import { JsonLd } from "@/app/components/JsonLd";
import { PageBanner } from "@/app/components/PageBanner";
import { PageShell } from "@/app/components/PageShell";
import { breadcrumbSchema } from "@/lib/seo-extra";

export type LegalSection = { id: string; title: string; body: ReactNode };

// Shared layout for the Privacy Policy and the Terms & Conditions: banner, a "On this page" menu, and one card per section.
export function LegalPage({
  title,
  path,
  updated,
  intro,
  sections,
}: {
  title: string;
  path: string;
  updated: string;
  intro: ReactNode;
  sections: LegalSection[];
}) {
  return (
    <PageShell>
      <PageBanner as="h1" title={title}>
        <p className="page-intro">Last updated: {updated}</p>
      </PageBanner>

      <section className="section inner legal">
        <div className="wrap legal-grid">
          <nav className="legal-toc" aria-label="On this page">
            <strong>On this page</strong>
            <ol>
              {sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`}>{section.title}</a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="legal-body">
            <div className="legal-intro">{intro}</div>
            {sections.map((section, index) => (
              <section className="legal-card" id={section.id} key={section.id}>
                <h2>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  {section.title}
                </h2>
                {section.body}
              </section>
            ))}
          </div>
        </div>
      </section>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: title, path }])} />
    </PageShell>
  );
}
