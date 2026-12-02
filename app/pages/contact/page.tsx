import type { Metadata } from "next";
import { Icon } from "@/app/components/Icon";
import { PageBanner } from "@/app/components/PageBanner";
import { JsonLd } from "@/app/components/JsonLd";
import { OpenNow } from "@/app/components/OpenNow";
import { PageShell } from "@/app/components/PageShell";
import { getSettings, telHref } from "@/lib/content";
import { groupHours, groupLabel } from "@/lib/hours";
import { breadcrumbSchema } from "@/lib/seo-extra";
import { pageMetadata } from "@/lib/seo";
import { ContactForm } from "./ContactForm";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/pages/contact");
}

export default async function ContactPage() {
  const settings = await getSettings();
  const { email, phone } = settings;
  const address = `${settings.street}, ${settings.city}, ${settings.state} ${settings.zip}`;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
  return (
    <PageShell>
      <PageBanner title="Contact Us" />

      <section className="section inner cx">
        <div className="wrap cx-grid">
          <aside className="cx-info">
            <div className="cx-info-head">
              <span className="cx-eyebrow">We would love to hear from you!</span>
              <h1>Self Storage Facility Serving Poughkeepsie, Arlington, NY and Surrounding Areas</h1>
            </div>

            <ul className="cx-list">
              <li>
                <span className="cx-ico"><Icon name="phone" /></span>
                <div>
                  <small>For Rentals &amp; Payments, A&amp;L Office</small>
                  <a href={telHref(phone)}>{phone}</a>
                </div>
              </li>
              <li>
                <span className="cx-ico"><Icon name="mail" /></span>
                <div>
                  <small>Email</small>
                  <a href={`mailto:${email}`}>{email}</a>
                </div>
              </li>
              <li>
                <span className="cx-ico"><Icon name="pin" /></span>
                <div>
                  <small>A&amp;L Self Storage</small>
                  <a href={directions} target="_blank" rel="noopener noreferrer">
                    {settings.street}
                    <br />
                    {settings.city}, {settings.state} {settings.zip}
                  </a>
                </div>
              </li>
            </ul>

            <div className="cx-hours">
              <div className="cx-hours-head">
                <strong>Office hours</strong>
                <OpenNow hours={settings.hours} />
              </div>
              <ul>
                {groupHours(settings.hours).map((group) => (
                  <li key={group.first}>
                    <span>{groupLabel(group, false)}</span>
                    <span>{group.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          <div className="cx-formcard">
            <ContactForm />
          </div>
        </div>
      </section>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Contact Us", path: "/pages/contact" }])} />
    </PageShell>
  );
}
