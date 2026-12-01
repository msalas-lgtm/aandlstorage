import type { Metadata } from "next";
import Link from "next/link";
import { ExternalArrow, Icon } from "@/app/components/Icon";
import { PageBanner } from "@/app/components/PageBanner";
import { JsonLd } from "@/app/components/JsonLd";
import { PageShell } from "@/app/components/PageShell";
import { breadcrumbSchema } from "@/lib/seo-extra";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/pages/mall");
}

type Business = {
  name: string;
  tag: string;
  tone: "rose" | "green" | "amber";
  intro: string;
  rest: string;
  phones: { label: string; tel: string }[];
  links: { label: string; href: string }[];
};

// What each business does and how to reach them. Phone numbers become tap-to-call buttons.
const BUSINESSES: Business[] = [
  {
    name: "Cuttin' Corner Hair Studio",
    tag: "Hair & beauty salon",
    tone: "rose",
    intro: "Full service hair and beauty salon, featuring hair care & hair cutting for the entire family.",
    rest: "Have any questions? Give them a call or visit their Facebook page to learn more.",
    phones: [{ label: "(845) 473-2134", tel: "+18454732134" }],
    links: [{ label: "Facebook page", href: "https://www.facebook.com/Cuttin-Corner-630965760275791/" }],
  },
  {
    name: "Organic Matters",
    tag: "Gardening & landscapes",
    tone: "green",
    intro:
      "Fine gardening firm that offers design, installation, and stewardship of sustainable landscapes in the Hudson Valley.",
    rest: "Their mission is to create engaging outdoor spaces that thrive on their own, with minimal need for maintenance. Please feel free to call them or visit their website to learn more.",
    phones: [{ label: "(845) 483-0349", tel: "+18454830349" }],
    links: [{ label: "Website", href: "https://organicmattersgardening.com/" }],
  },
  {
    name: "Empire Fuel",
    tag: "Home heating fuel",
    tone: "amber",
    intro: "They offer high quality home heating fuel and guarantee the lowest and most competitive price.",
    rest: "Senior citizen and quantity discounts available! Give them a call or visit their website to learn more.",
    phones: [
      { label: "(845) 297-8007", tel: "+18452978007" },
      { label: "(845) 691-2662", tel: "+18456912662" },
    ],
    links: [{ label: "Website", href: "http://www.empirefuelny.com/" }],
  },
];

const initials = (name: string) =>
  name
    .replace(/[^A-Za-z ]/g, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("");

export default function MallPage() {
  return (
    <PageShell>
      <PageBanner as="h1" title="Mall At A&L Self Storage">
        <p className="page-intro">
          For your convenience, located directly next door to A&amp;L Self
          Storage in Arlington, NY is a small strip-mall containing Cuttin&apos;
          Corner Hair Studio, Organic Matter, and Empire Fuel. See below a brief
          description of each business and if interested, how to find them
          online and how to contact them. Thank you!
        </p>
        <ul className="mall-chips">
          {BUSINESSES.map((business) => (
            <li key={business.name}>{business.name}</li>
          ))}
        </ul>
      </PageBanner>

      <section className="section inner mallx">
        <div className="wrap">
          <div className="mallx-head">
            <span className="mapx-eyebrow">Right next door</span>
            <h2>Meet your neighbors</h2>
            <p>Three local businesses share the property with A&amp;L Self Storage.</p>
          </div>
          <div className="mallx-grid">
            {BUSINESSES.map((business) => (
              <article className={`mallx-card tone-${business.tone}`} key={business.name}>
                <div className="mallx-top">
                  <span className="mallx-logo" aria-hidden="true">{initials(business.name)}</span>
                  <span className="mallx-tag">{business.tag}</span>
                </div>
                <h3>{business.name}</h3>
                <p>
                  {business.intro} {business.rest}
                </p>
                <div className="mallx-actions">
                  {business.phones.map((phone) => (
                    <a className="button primary small" href={`tel:${phone.tel}`} key={phone.tel}>
                      <Icon name="phone" />
                      {phone.label}
                    </a>
                  ))}
                  {business.links.map((link) => (
                    <a className="button outline small" href={link.href} target="_blank" rel="noopener noreferrer" key={link.href}>
                      {link.label}
                      <ExternalArrow />
                    </a>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section inner rent-help">
        <div className="wrap">
          <div className="rent-help-card">
            <div>
              <h2>Need storage while you&apos;re here?</h2>
              <p>Rent a unit online, or find your way around the property with the site map.</p>
            </div>
            <div className="rent-help-actions">
              <Link className="button primary" href="/pages/rent">
                Rent Storage Online
                <Icon name="arrow" />
              </Link>
              <Link className="button outline" href="/pages/map">
                Directions &amp; site map
              </Link>
            </div>
          </div>
        </div>
      </section>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Mall At A&L Self Storage", path: "/pages/mall" }])} />
    </PageShell>
  );
}
