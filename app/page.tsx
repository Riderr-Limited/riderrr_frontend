// app/page.tsx
import type { Metadata } from "next";
import SiteNavbar from "@/components/layout/SiteNavbar";
import Hero from "@/components/home/Hero";
import StatsSection from "@/components/home/StatsSection";
import WhoItsFor from "@/components/home/WhoItsFor";
import Pricing from "@/components/home/Pricing";
import Testimonials from "@/components/home/Testimonials";
import HomeFAQ from "@/components/home/HomeFAQ";
import SiteFooter from "@/components/layout/SiteFooter";
import { COMPANY_NAME, CONTACT_EMAIL, CONTACT_PHONES, SITE_URL, SUPPORT_PHONE, WHATSAPP_DELIVERY } from "@/lib/site";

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
    legalName: COMPANY_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    description:
      "A Nigerian logistics technology platform for last-mile delivery, connecting customers and businesses with independent riders and logistics companies.",
    email: CONTACT_EMAIL,
    telephone: CONTACT_PHONES[0].tel,
    address: { "@type": "PostalAddress", addressCountry: "NG" },
    areaServed: { "@type": "Country", name: "Nigeria" },
    contactPoint: [
      { "@type": "ContactPoint", contactType: "customer support", telephone: SUPPORT_PHONE.tel, email: CONTACT_EMAIL, areaServed: "NG" },
      ...CONTACT_PHONES.map((p) => ({ "@type": "ContactPoint", contactType: "customer service", telephone: p.tel, areaServed: "NG" })),
      { "@type": "ContactPoint", contactType: "sales", name: "Deliveries on WhatsApp", telephone: WHATSAPP_DELIVERY.tel, areaServed: "NG" },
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
    <div className="bg-white font-sans">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <SiteNavbar />
      <main>
        <Hero />
        <StatsSection />
        <WhoItsFor />
        <Pricing />
        <Testimonials />
        <HomeFAQ />
      </main>
      <SiteFooter />
    </div>
  );
}
