import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type LegalSection } from "@/app/components/LegalPage";
import { getSettings, telHref } from "@/lib/content";
import { socialMetadata } from "@/lib/seo-extra";
import { SITE_URL } from "@/lib/site";

const TITLE = "Terms & Conditions | A&L Self Storage";
const DESCRIPTION =
  "The terms for using the A&L Self Storage website, reserving and renting a storage unit online, and paying through your customer account.";
const PATH = "/terms-and-conditions";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}${PATH}` },
  ...socialMetadata({ title: TITLE, description: DESCRIPTION, path: PATH }),
};

export default async function TermsPage() {
  const settings = await getSettings();
  const address = `${settings.street}, ${settings.city}, ${settings.state} ${settings.zip}`;

  const sections: LegalSection[] = [
    {
      id: "using-the-website",
      title: "Using this website",
      body: (
        <p>
          You may use this website to learn about our storage units, contact us, reserve or rent a unit, join the
          waiting list and manage your customer account. Please use it lawfully and do not try to disrupt it, access
          areas you are not allowed to, or use it to send spam or anything harmful.
        </p>
      ),
    },
    {
      id: "prices-and-availability",
      title: "Prices and availability",
      body: (
        <p>
          Unit sizes, monthly prices and availability on the website are shown as of the time you view them and can
          change. A size marked &quot;Available&quot; may be rented before you finish, and a size marked &quot;Waiting
          list&quot; has no vacant units right now. Illustrations and descriptions are for reference only. Prices shown
          are monthly rent and may not include taxes or fees that apply to your rental.
        </p>
      ),
    },
    {
      id: "reservations-and-rentals",
      title: "Reservations and rentals",
      body: (
        <>
          <p>
            When you reserve a unit online, we hold a unit of the size you chose for you. Your first month&apos;s rent
            is due to complete the rental, and your rental is confirmed by the office once it is paid. Until then the
            reservation is awaiting confirmation, and we may release the unit if it is not completed.
          </p>
          <p>
            Your rental is also governed by the written rental agreement you sign or accept with A&amp;L Self Storage.
            That agreement sets out the details of your rental, including what you may store, access, late fees and
            responsibility for your belongings. If anything in these Terms conflicts with your rental agreement, the
            rental agreement applies to your rental.
          </p>
        </>
      ),
    },
    {
      id: "your-account",
      title: "Your account",
      body: (
        <p>
          When you create an account you choose a username and password. Please give us accurate information, keep your
          sign-in details private and tell us right away if you think someone else has used your account. You are
          responsible for activity under your account. We may disable an account that is misused or put at risk.
        </p>
      ),
    },
    {
      id: "payments",
      title: "Payments and automatic billing",
      body: (
        <>
          <p>
            You agree to pay your rent and any other charges on your account when they are due. You can pay at the
            office or, where available, online through our payment processor, Stripe. Card details are entered into
            Stripe&apos;s secure form and are not stored by us.
          </p>
          <p>
            If you turn on automatic payments, you authorize us to charge the saved card for the amounts due on your
            account. You can change or turn off automatic payments in your account. If a payment is declined several
            times in a row, automatic payments may switch themselves off and you will still owe the amount due.
          </p>
        </>
      ),
    },
    {
      id: "text-messages",
      title: "Text messages",
      body: (
        <p>
          If you agree to receive text messages, we may text you about your account and rental. You can change this at
          any time on your <Link href="/edit_profile">Edit Profile</Link> page or by contacting the office. Message and data rates may
          apply.
        </p>
      ),
    },
    {
      id: "content-and-links",
      title: "Website content and links",
      body: (
        <p>
          The text, images, logo and design of this website belong to A&amp;L Self Storage or its licensors and may not
          be copied or reused without permission. The site links to other businesses and services (for example the
          businesses on our <Link href="/pages/mall">Mall page</Link>, Google Maps and Facebook). We do not control those sites and are not
          responsible for them.
        </p>
      ),
    },
    {
      id: "disclaimer",
      title: "Disclaimer and limits of liability",
      body: (
        <>
          <p>
            We work to keep the website accurate and available, but it is provided &quot;as is&quot; and we do not
            promise it will always be error-free or uninterrupted.
          </p>
          <p>
            To the fullest extent the law allows, A&amp;L Self Storage is not liable for indirect or consequential
            losses arising from your use of the website. Nothing in these Terms limits any right or responsibility that
            cannot be limited by law, or any term of your rental agreement.
          </p>
        </>
      ),
    },
    {
      id: "privacy",
      title: "Privacy",
      body: (
        <p>
          How we collect and use your information is explained in our <Link href="/privacy-policy">Privacy Policy</Link>, which is part
          of these Terms.
        </p>
      ),
    },
    {
      id: "governing-law",
      title: "Governing law",
      body: <p>These Terms are governed by the laws of the State of New York, without regard to its conflict-of-law rules.</p>,
    },
    {
      id: "changes",
      title: "Changes to these terms",
      body: (
        <p>
          We may update these Terms from time to time. The &quot;Last updated&quot; date at the top shows the latest
          version. By continuing to use the website after a change, you accept the updated Terms.
        </p>
      ),
    },
    {
      id: "contact",
      title: "Contact us",
      body: (
        <>
          <p>Questions about these Terms? Contact A&amp;L Self Storage:</p>
          <ul className="legal-contact">
            <li>{address}</li>
            <li>Phone: <a href={telHref(settings.phone)}>{settings.phone}</a></li>
            <li>Email: <a href={`mailto:${settings.email}`}>{settings.email}</a></li>
          </ul>
        </>
      ),
    },
  ];

  return (
    <LegalPage
      title="Terms & Conditions"
      path={PATH}
      updated="December 1, 2026"
      intro={
        <p>
          These Terms &amp; Conditions apply when you use the A&amp;L Self Storage website, reserve or rent a unit
          online, or use your customer account. By using the site you agree to them. If you do not agree, please do
          not use the site.
        </p>
      }
      sections={sections}
    />
  );
}
