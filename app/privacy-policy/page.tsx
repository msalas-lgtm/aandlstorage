import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/app/components/LegalPage";
import { getSettings, telHref } from "@/lib/content";
import { socialMetadata } from "@/lib/seo-extra";
import { SITE_URL } from "@/lib/site";

const TITLE = "Privacy Policy | A&L Self Storage";
const DESCRIPTION =
  "How A&L Self Storage in Arlington, NY collects, uses and protects your personal information when you use our website, rent a unit or contact us.";
const PATH = "/privacy-policy";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}${PATH}` },
  ...socialMetadata({ title: TITLE, description: DESCRIPTION, path: PATH }),
};

export default async function PrivacyPolicyPage() {
  const settings = await getSettings();
  const address = `${settings.street}, ${settings.city}, ${settings.state} ${settings.zip}`;

  const sections: LegalSection[] = [
    {
      id: "information-we-collect",
      title: "Information we collect",
      body: (
        <>
          <p>We only collect the information we need to run the storage facility and help you. Depending on how you use the site, that can include:</p>
          <ul>
            <li><strong>Contact form:</strong> your name, email address, phone number (optional) and the message you send us.</li>
            <li><strong>Renting or reserving a unit:</strong> your name, email, phone number, the unit size and move-in date you choose, and the username and password you create.</li>
            <li><strong>Waiting list:</strong> your name, email, phone number, the size you want, the date you need it and any note you add.</li>
            <li><strong>Your customer account:</strong> your contact details and address, your rentals, charges, payments and statements, and whether you agreed to receive text messages.</li>
            <li><strong>Payments:</strong> if you save a card for automatic payments or pay online, the card details are entered into a secure form provided by Stripe. We never see or store your full card number. We keep only the card brand, the last four digits and a Stripe reference so we can show you which card is on file.</li>
            <li><strong>Technical information:</strong> basic details such as your IP address, which we use to keep the site secure and to stop spam and repeated sign-in attempts.</li>
          </ul>
        </>
      ),
    },
    {
      id: "how-we-use-it",
      title: "How we use your information",
      body: (
        <>
          <p>We use your information to:</p>
          <ul>
            <li>answer your messages and reply to your questions;</li>
            <li>reserve and manage your storage unit, and set up and maintain your online account;</li>
            <li>bill your rent and other charges, take payments and send statements and receipts;</li>
            <li>tell you when a unit you asked about becomes available;</li>
            <li>send notices about your rental, such as payment reminders, when you are a customer;</li>
            <li>protect the site and our customers from fraud, abuse and unauthorized access; and</li>
            <li>meet our legal, tax and accounting obligations.</li>
          </ul>
        </>
      ),
    },
    {
      id: "text-messages-and-email",
      title: "Text messages and email",
      body: (
        <>
          <p>
            If you agree to receive text messages (the box on your profile), we may text you about your account and
            rental. You can change this choice at any time on the <Link href="/edit_profile">Edit Profile</Link> page of your
            account, or by calling the office. Message and data rates from your carrier may apply.
          </p>
          <p>We send email about your messages, reservations, rentals and billing.</p>
        </>
      ),
    },
    {
      id: "who-we-share-it-with",
      title: "Who we share it with",
      body: (
        <>
          <p><strong>We do not sell your personal information.</strong> We share it only with the companies that help us run the site and the business, and only for that purpose:</p>
          <ul>
            <li>our website hosting and database providers, which store the information described above;</li>
            <li>our email provider, which delivers messages to you and to the office;</li>
            <li>Stripe, which processes card payments and saved cards; and</li>
            <li>Google Maps, which shows the map on our Directions page (see Cookies below).</li>
          </ul>
          <p>We may also share information when the law requires it, to enforce our agreements, or to protect people, property or our rights.</p>
        </>
      ),
    },
    {
      id: "cookies",
      title: "Cookies",
      body: (
        <>
          <p>
            We use only the cookies the site needs to work: a secure sign-in cookie that keeps you signed in to your
            customer account (and, for staff, the admin area). We do not use advertising or analytics cookies.
          </p>
          <p>
            Our Directions page shows an embedded Google map. Google may set its own cookies when that map loads, under
            Google&apos;s own privacy policy.
          </p>
        </>
      ),
    },
    {
      id: "security",
      title: "How we protect your information",
      body: (
        <p>
          Passwords are stored in scrambled (hashed) form, never in plain text. Our admin area and customer accounts
          require a sign-in, and card details are handled by Stripe. No website or system is completely secure, so we
          cannot promise absolute security, but we work to protect your information and to fix problems quickly.
        </p>
      ),
    },
    {
      id: "how-long-we-keep-it",
      title: "How long we keep it",
      body: (
        <p>
          We keep your information for as long as we need it to run your rental, keep billing and payment records, and
          meet legal, tax and accounting requirements. Messages and waiting-list requests are kept until we no longer
          need them.
        </p>
      ),
    },
    {
      id: "your-choices",
      title: "Your choices",
      body: (
        <>
          <p>
            Customers can update their phone numbers, address, email and text-message choice at any time in their
            account under <Link href="/edit_profile">Edit Profile</Link>. You can also contact us to ask what we hold about you,
            to correct it, or to ask us to delete it. We will do so unless we need to keep it for the reasons above.
          </p>
          <p>To be removed from the waiting list or to stop receiving text messages, contact the office or update your profile.</p>
        </>
      ),
    },
    {
      id: "children",
      title: "Children",
      body: <p>Our website and services are for adults. We do not knowingly collect personal information from children under 13.</p>,
    },
    {
      id: "changes",
      title: "Changes to this policy",
      body: (
        <p>
          We may update this policy from time to time. The &quot;Last updated&quot; date at the top shows when it last
          changed. Please check back if you want to see the latest version.
        </p>
      ),
    },
    {
      id: "contact",
      title: "Contact us",
      body: (
        <>
          <p>Questions about this policy or your information? Contact A&amp;L Self Storage:</p>
          <ul className="legal-contact">
            <li>{address}</li>
            <li>Phone: <a href={telHref(settings.phone)}>{settings.phone}</a></li>
            <li>Email: <a href={`mailto:${settings.email}`}>{settings.email}</a></li>
          </ul>
          <p>You can also use our <Link href="/pages/contact">contact form</Link>.</p>
        </>
      ),
    },
  ];

  return (
    <LegalPage
      title="Privacy Policy"
      path={PATH}
      updated="December 1, 2026"
      intro={
        <p>
          A&amp;L Self Storage (&quot;we&quot;, &quot;us&quot;) respects your privacy. This policy explains what
          information we collect through this website, how we use it, who we share it with and the choices you have.
          By using the site, renting a unit or contacting us, you agree to the practices described here.
        </p>
      }
      sections={sections}
    />
  );
}
