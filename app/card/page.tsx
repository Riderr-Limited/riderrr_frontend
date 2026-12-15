import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Mail, MessageCircle, Phone, UserPlus, Users } from "lucide-react";
import {
  APP_STORE_URL,
  COMPANY_NAME,
  CONTACT_EMAIL,
  CONTACT_PHONES,
  PLAY_STORE_URL,
  SITE_URL,
  WHATSAPP_DELIVERY,
} from "@/lib/site";

export const metadata: Metadata = {
  title: "Riderr · Digital card",
  description: "Riderr makes local deliveries easy to request, track and trust. Contact us, meet the team, or get the app.",
  alternates: { canonical: "/card" },
};

const INSTAGRAM_URL = "https://www.instagram.com/riderr.ng";
const LINKEDIN_URL = "https://www.linkedin.com/company/riderr-logistics/";

/** A vCard so "Save contact" adds Riderr straight to the phone's address book. */
const VCARD = [
  "BEGIN:VCARD",
  "VERSION:3.0",
  "FN:Riderr",
  `ORG:${COMPANY_NAME}`,
  `EMAIL;TYPE=WORK:${CONTACT_EMAIL}`,
  ...CONTACT_PHONES.map((p) => `TEL;TYPE=WORK,VOICE:${p.tel}`),
  `TEL;TYPE=CELL:${WHATSAPP_DELIVERY.tel}`,
  `URL:${SITE_URL}`,
  "ADR;TYPE=WORK:;;;Kano;;;Nigeria",
  "END:VCARD",
].join("\r\n");
const VCARD_HREF = `data:text/vcard;charset=utf-8,${encodeURIComponent(VCARD)}`;

const contacts = [
  { icon: Mail, label: "Email", value: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` },
  { icon: Phone, label: "Call", value: CONTACT_PHONES[0].display, href: `tel:${CONTACT_PHONES[0].tel}` },
  {
    icon: MessageCircle,
    label: "WhatsApp",
    value: WHATSAPP_DELIVERY.display,
    href: `https://wa.me/${WHATSAPP_DELIVERY.tel.replace("+", "")}`,
    external: true,
  },
];

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rb-blue";

/** The badge files are square with the badge in a band across the middle; crop to the badge (135:40). */
function StoreBadge({ href, src, alt }: { href: string; src: string; alt: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`relative block aspect-[135/40] overflow-hidden rounded-[10px] transition-transform duration-200 hover:-translate-y-0.5 ${focusRing}`}
    >
      <Image src={src} alt={alt} fill sizes="180px" className="scale-[1.02] object-cover" />
    </a>
  );
}

export default function CardPage() {
  return (
    <main className="card-page relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#f4f7fd] px-4 py-10 font-sans sm:py-16">
      {/* Soft background glow */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-rb-blue/15 blur-3xl" />
        <div className="absolute -bottom-48 -right-24 h-[420px] w-[420px] rounded-full bg-rb-yellow/25 blur-3xl" />
      </div>

      <article className="card-rise relative w-full max-w-[420px] overflow-hidden rounded-[28px] bg-white shadow-[0_1px_2px_rgba(17,17,17,0.04),0_24px_60px_-20px_rgba(30,91,216,0.28)] ring-1 ring-black/5">
        {/* Header */}
        <header className="relative bg-rb-blue px-7 pb-16 pt-8 text-white">
          <div aria-hidden className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
          <div aria-hidden className="absolute right-20 top-6 h-5 w-5 rounded-md bg-rb-yellow" />
          <p className="relative text-xs font-medium uppercase tracking-[0.18em] text-white/70">Built in Kano</p>
        </header>

        <div className="relative -mt-12 px-7 pb-7">
          <div className="flex items-end justify-between gap-4">
            <div className="h-24 w-24 overflow-hidden rounded-3xl bg-white p-1.5 shadow-[0_8px_24px_-8px_rgba(17,17,17,0.25)] ring-1 ring-black/5">
              <Image src="/logo.png" alt="Riderr logo" width={160} height={160} priority className="h-full w-full rounded-[18px] object-cover" />
            </div>
            <a
              href={VCARD_HREF}
              download="Riderr.vcf"
              className={`mb-1 inline-flex items-center gap-1.5 rounded-full border border-rb-blue/20 bg-rb-blue-soft px-3.5 py-2 text-xs font-semibold text-rb-blue transition-colors hover:bg-rb-blue hover:text-white ${focusRing}`}
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden />
              Save contact
            </a>
          </div>

          <h1 className="mt-5 text-[28px] font-bold leading-tight tracking-[-0.02em] text-rb-ink">Riderr</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-rb-body">
            Riderr makes local deliveries easy to request, track and trust, connecting you with reliable riders in minutes.
          </p>

          {/* Contacts */}
          <ul className="mt-7 space-y-2.5">
            {contacts.map(({ icon: Icon, label, value, href, external }) => (
              <li key={label}>
                <a
                  href={href}
                  {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className={`group flex items-center gap-4 rounded-2xl border border-black/[0.06] bg-white px-4 py-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-rb-blue/25 hover:shadow-[0_8px_20px_-12px_rgba(30,91,216,0.45)] ${focusRing}`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rb-blue-soft text-rb-blue transition-colors group-hover:bg-rb-blue group-hover:text-white">
                    <Icon className="h-[18px] w-[18px]" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs text-rb-body">{label}</span>
                    <span className="block truncate text-[15px] font-medium text-rb-ink">{value}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>

          {/* Team */}
          <Link
            href="/about#team"
            className={`group mt-3 flex items-center gap-4 rounded-2xl bg-rb-ink px-4 py-3.5 text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-black ${focusRing}`}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rb-yellow text-rb-ink">
              <Users className="h-[18px] w-[18px]" aria-hidden />
            </span>
            <span className="flex-1">
              <span className="block text-xs text-white/60">The people behind Riderr</span>
              <span className="block text-[15px] font-medium">Meet our team</span>
            </span>
            <ArrowRight className="h-4 w-4 text-white/70 transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>

          {/* Apps */}
          <div className="mt-8">
            <p className="text-center text-xs font-medium uppercase tracking-[0.16em] text-rb-body">Get the app</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <StoreBadge href={APP_STORE_URL} src="/app-store.svg" alt="Download Riderr on the App Store" />
              <StoreBadge href={PLAY_STORE_URL} src="/google-play.svg" alt="Get Riderr on Google Play" />
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="flex items-center justify-between border-t border-black/[0.06] bg-[#fafbfd] px-7 py-4">
          <a href={SITE_URL} className={`rounded text-sm font-medium text-rb-blue hover:underline ${focusRing}`}>
            riderr.ng
          </a>
          <div className="flex items-center gap-2">
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="Riderr on Instagram" className={`flex h-9 w-9 items-center justify-center rounded-full text-rb-body transition-colors hover:bg-rb-blue-soft hover:text-rb-blue ${focusRing}`}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[18px] w-[18px]" aria-hidden>
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
              </svg>
            </a>
            <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" aria-label="Riderr on LinkedIn" className={`flex h-9 w-9 items-center justify-center rounded-full text-rb-body transition-colors hover:bg-rb-blue-soft hover:text-rb-blue ${focusRing}`}>
              <svg viewBox="0 0 24 24" fill="currentColor" className="h-[17px] w-[17px]" aria-hidden>
                <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm6.5 0h3.83v1.5h.05c.53-.95 1.84-1.95 3.79-1.95 4.05 0 4.8 2.53 4.8 5.83v5.62h-4v-4.98c0-1.19-.02-2.72-1.66-2.72-1.66 0-1.92 1.3-1.92 2.63v5.07h-4v-11Z" />
              </svg>
            </a>
          </div>
        </footer>
      </article>
    </main>
  );
}
