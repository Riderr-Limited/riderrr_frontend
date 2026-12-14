// app/page.tsx
import type { Metadata } from "next";
import { AccountTypes } from "@/components/AccountTypes";
import HowItWorks from "@/components/HowItWorks";
import { FAQ } from "@/components/FAQ";
import { Features } from "@/components/Features";
import ForOrganizations from "@/components/ForOrganizations";
import HeroSectionOne from "@/components/hero-section-demo-1";
import CallToAction from "@/components/layout/CallToAction";
import ContactUs from "@/components/layout/ContactUs";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/navbar";
import { PartnerCTA } from "@/components/PartnerCTA";
import { Traction } from "@/components/Traction";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/** Tells search engines who Riderr is: name, logo, contact details and social profiles. */
const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: "Riderr",
    alternateName: "RIDERR",
    legalName: "RIDERR NG LIMITED",
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    description:
      "A Nigerian logistics technology platform for last-mile delivery, connecting customers and businesses with independent riders and logistics companies.",
    email: "contact@riderr.ng",
    telephone: "+2349026161292",
    address: { "@type": "PostalAddress", addressLocality: "Kano", addressRegion: "Kano", addressCountry: "NG" },
    areaServed: { "@type": "Country", name: "Nigeria" },
    contactPoint: [
      { "@type": "ContactPoint", contactType: "customer support", telephone: "+2349026161292", email: "contact@riderr.ng", areaServed: "NG" },
    ],
    sameAs: ["https://www.linkedin.com/company/riderr-logistics/", "https://www.instagram.com/riderr.ng"],
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: "Riderr",
    alternateName: ["RIDERR", "Riderr.ng"],
    url: SITE_URL,
    publisher: { "@id": `${SITE_URL}/#organization` },
  },
];

export default function Landing() {
  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <Navbar />
      <HeroSectionOne />
      <AccountTypes />
      <Features />
      <HowItWorks />
      <ForOrganizations />
      <PartnerCTA />
      <Traction />
      <FAQ />
      <CallToAction />
      <ContactUs />
      <Footer />
    </div>
  );
}
