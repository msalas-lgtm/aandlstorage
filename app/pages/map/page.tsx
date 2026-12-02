import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/app/components/Icon";
import { PageBanner } from "@/app/components/PageBanner";
import { JsonLd } from "@/app/components/JsonLd";
import { OpenNow } from "@/app/components/OpenNow";
import { PageShell } from "@/app/components/PageShell";
import { getSettings, telHref } from "@/lib/content";
import { groupHours, groupLabel } from "@/lib/hours";
import { breadcrumbSchema } from "@/lib/seo-extra";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/pages/map");
}

const MAP_EMBED_URL =
  "https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d11915.553254000362!2d-73.8718752!3d41.7013467!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0xf357940ba2f04ec5!2sA%26L%20Self%20Storage!5e0!3m2!1sen!2sus!4v1581711789866!5m2!1sen!2sus";

export default async function MapPage() {
  const settings = await getSettings();
  const address = `${settings.street}, ${settings.city}, ${settings.state} ${settings.zip}`;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
  return (
    <PageShell>
      <PageBanner title="Directions to A&L Self Storage">
        <div className="banner-actions">
          <a className="button primary" href={directions} target="_blank" rel="noopener noreferrer">
            <Icon name="pin" />
            Get Directions
          </a>
          <a className="button ghost" href={telHref(settings.phone)}>
            <Icon name="phone" />
            Call {settings.phone}
          </a>
        </div>
      </PageBanner>

      <section className="section inner mapx">
        <div className="wrap mapx-stage">
          <div className="mapx-map">
            <iframe
              title="Map showing A and L Self Storage"
              src={MAP_EMBED_URL}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
            />
            <div className="mapx-pin">
              <span className="mapx-pin-icon"><Icon name="pin" /></span>
              <div>
                <strong>A&amp;L Self Storage</strong>
                <span>{address}</span>
              </div>
              <a className="button small primary" href={directions} target="_blank" rel="noopener noreferrer">
                Directions
              </a>
            </div>
          </div>

          <div className="mapx-side">
            <div className="mapx-card prose">
              <span className="mapx-eyebrow">Conveniently Located Near You!</span>
              <h1>Self Storage Facility in Poughkeepsie, NY (Arlington)</h1>
              <p>
                A&amp;L Self Storage is conveniently located at 220 Overocker Rd,
                Arlington, NY 12603. The facility is located in a secure location
                while still being easy to find. The convenient location allows us
                to serve many of the neighboring towns, including Poughkipsee.
                We have an attractive storage facility with a variety of unit
                sizes, and state of the art security. Also, you can rent a self
                storage unit from us online hassle-free and have the convenience
                of Easy Pay.
              </p>
              <div className="mapx-actions">
                <Link className="button primary" href="/pages/rent">
                  Rent Storage Online
                  <Icon name="arrow" />
                </Link>
                <a className="button outline" href={directions} target="_blank" rel="noopener noreferrer">
                  Open in Google Maps
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section inner mapx-tiles">
        <div className="wrap">
          <div className="tile-grid">
            <a className="tile" href={telHref(settings.phone)}>
              <span className="tile-icon"><Icon name="phone" /></span>
              <span className="tile-label">Call Us</span>
              <strong>{settings.phone}</strong>
              <span className="tile-hint">Rentals &amp; payments</span>
            </a>
            <a className="tile" href={directions} target="_blank" rel="noopener noreferrer">
              <span className="tile-icon"><Icon name="pin" /></span>
              <span className="tile-label">Visit Us</span>
              <strong>
                {settings.street}
                <br />
                {settings.city}, {settings.state} {settings.zip}
              </strong>
              <span className="tile-hint">Get directions</span>
            </a>
            <a className="tile" href={`mailto:${settings.email}`}>
              <span className="tile-icon"><Icon name="mail" /></span>
              <span className="tile-label">Email Us</span>
              <strong>{settings.email}</strong>
              <span className="tile-hint">We&apos;ll get back to you</span>
            </a>
            <div className="tile tile-hours">
              <span className="tile-icon"><Icon name="clock" /></span>
              <span className="tile-label">Office Hours</span>
              <OpenNow hours={settings.hours} />
              <ul className="tile-hours-list">
                {groupHours(settings.hours).map((group) => (
                  <li key={group.first}>
                    <span>{groupLabel(group)}</span>
                    <span>{group.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="section inner mapx-plan">
        <div className="wrap mapx-plan-grid">
          <div className="mapx-plan-copy">
            <span className="mapx-eyebrow">Facility site plan</span>
            <h2>Find your unit and the office</h2>
            <p>
              The site plan shows every building on the property, the office and the unit numbers, so you can head
              straight to your unit when you arrive.
            </p>
            <ul className="check-list">
              <li>Unit numbers are marked on each building</li>
              <li>The office is marked on the plan</li>
              <li>Retail and apartment parking are marked too</li>
            </ul>
            <p>
              <Link className="text-link" href="/pages/mall">
                See the businesses next door &rarr;
              </Link>
            </p>
          </div>
          <figure className="mapx-plan-figure">
            <Image
              src="/uploads/widget_image/image/30116/web_pic.jpg"
              alt="Aerial site plan of A&L Self Storage showing the buildings, the office, parking and unit numbers"
              title=""
              width={600}
              height={760}
              sizes="(max-width: 700px) 100vw, 520px"
            />
          </figure>
        </div>
      </section>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Map", path: "/pages/map" }])} />
    </PageShell>
  );
}
