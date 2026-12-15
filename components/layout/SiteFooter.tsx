import Image from "next/image";
import Link from "next/link";
import { FaInstagram, FaLinkedinIn, FaWhatsapp } from "react-icons/fa";
import { StoreBadges } from "@/components/marketing/AppVisuals";
import { COMPANY_NAME, CONTACT_EMAIL, CONTACT_PHONES, SUPPORT_PHONE, WHATSAPP_DELIVERY_URL } from "@/lib/site";

type FooterLink = { label: string; href: string };

const columns: { title: string; links: FooterLink[] }[] = [
  {
    title: "Company",
    links: [
      { label: "Become a Riderr", href: "/become-a-rider" },
      { label: "For logistics companies", href: "/logistics-companies" },
      { label: "Register your company", href: "/signup/business" },
      { label: "Log in", href: "/login" },
    ],
  },
  {
    title: "Developers",
    links: [
      { label: "Delivery API", href: "/delivery-api" },
      { label: "Developer portal", href: "/developers" },
      { label: "API docs", href: "/developers/docs" },
    ],
  },
  {
    title: "About",
    links: [
      { label: "About us", href: "/about" },
      { label: "Send a package", href: "/send-a-package" },
      { label: "Pricing", href: "/#pricing" },
      { label: "FAQs", href: "/#faqs" },
    ],
  },
  {
    title: "Contact",
    links: [
      { label: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` },
      ...CONTACT_PHONES.map((p) => ({ label: p.display, href: `tel:${p.tel}` })),
      { label: `Support: ${SUPPORT_PHONE.display}`, href: `tel:${SUPPORT_PHONE.tel}` },
    ],
  },
  {
    title: "Privacy",
    links: [
      { label: "Privacy policy", href: "/privacy-policy" },
      { label: "Terms of service", href: "/terms-of-service" },
      { label: "Cookie policy", href: "/cookie-policy" },
      { label: "Delete my account", href: "/account-deletion" },
    ],
  },
];

const socials = [
  { label: "Riderr on LinkedIn", href: "https://www.linkedin.com/company/riderr-logistics/", Icon: FaLinkedinIn },
  { label: "Riderr on Instagram", href: "https://www.instagram.com/riderr.ng", Icon: FaInstagram },
  { label: "Send a delivery with Riderr on WhatsApp", href: WHATSAPP_DELIVERY_URL, Icon: FaWhatsapp },
];

/** Blue footer with a diagonal blue edge across the top. */
export default function SiteFooter() {
  return (
    <footer className="relative text-white">
      {/* Diagonal top edge: a yellow stripe running along the top of the blue. */}
      <div aria-hidden className="relative h-12 sm:h-24">
        <div className="absolute inset-0 bg-rb-yellow [clip-path:polygon(0_55%,100%_0,100%_100%,0_100%)]" />
        <div className="absolute inset-0 bg-rb-blue [clip-path:polygon(0_80%,100%_25%,100%_100%,0_100%)]" />
      </div>

      <div className="-mt-px bg-rb-blue">
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-8 sm:px-6 lg:px-8 lg:pt-10">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_3fr] lg:gap-16">
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <Image src="/logo.png" alt="Riderr logo" width={40} height={40} className="h-10 w-10 rounded-lg ring-2 ring-white" />
              <span className="text-xl font-bold tracking-[-0.02em]">RIDERR</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/90">Fast, trackable package delivery across Kano, for individuals, vendors and companies.</p>
            <StoreBadges size="sm" className="mt-6" />
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-5">
            {columns.map((col) => (
              <div key={col.title}>
                <h3 className="text-sm font-semibold text-white">{col.title}</h3>
                <ul className="mt-4 space-y-3">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link href={l.href} className="break-words text-sm text-white/90 transition-colors hover:text-rb-yellow">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-5 rounded-2xl border border-white/20 bg-white/[0.06] px-5 py-4 sm:flex-row">
          <div className="flex gap-2.5">
            {socials.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                aria-label={label}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15 text-white transition-colors hover:bg-rb-yellow hover:text-rb-ink"
              >
                <Icon aria-hidden />
              </a>
            ))}
          </div>
          <p className="text-center text-sm text-white/85 sm:text-right">
            © {new Date().getFullYear()} {COMPANY_NAME}. All rights reserved.
          </p>
        </div>
      </div>
      </div>
    </footer>
  );
}
