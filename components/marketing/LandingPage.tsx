import Link from "next/link";
import { ArrowRight, Check, ChevronDown, type LucideIcon } from "lucide-react";
import SiteNavbar from "@/components/layout/SiteNavbar";
import SiteFooter from "@/components/layout/SiteFooter";
import { SITE_URL } from "@/lib/site";
import { PhoneShot, StoreBadges, type AppScreen } from "@/components/marketing/AppVisuals";
import { cn } from "@/lib/utils";

/** A public, server-rendered page for one thing people search for (send a package, become a rider, …). */
export interface Landing {
  path: string;
  /** Short name used in breadcrumbs and the "More from Riderr" links. */
  name: string;
  eyebrow: string;
  title: string;
  highlight?: string;
  intro: string;
  /** A screen from the mobile app shown beside the hero text. */
  screen?: AppScreen;
  primary: { label: string; href: string };
  secondary?: { label: string; href: string };
  benefitsTitle: string;
  benefits: { icon: LucideIcon; title: string; text: string }[];
  stepsTitle: string;
  steps: { title: string; text: string }[];
  needs: { title: string; items: string[] };
  faqs: { q: string; a: string }[];
  closing: { title: string; text: string };
}

/** The four landing pages, linked to each other at the bottom of every page. */
export const LANDINGS = [
  { href: "/send-a-package", label: "Send a package", text: "Book a rider, pay upfront and track it live." },
  { href: "/become-a-rider", label: "Become a Riderr", text: "Earn with your bike, car, van or truck." },
  { href: "/logistics-companies", label: "For logistics companies", text: "Get delivery requests and manage your riders." },
  { href: "/delivery-api", label: "Delivery API", text: "Add Riderr delivery to your online shop." },
];

export function LandingPage({ page }: { page: Landing }) {
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Riderr", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: page.name, item: `${SITE_URL}${page.path}` },
    ],
  };

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }} />
      <SiteNavbar />

      {/* Hero */}
      <section className="bg-rb-blue-soft pt-36 pb-20">
        <div
          className={cn(
            "mx-auto px-6",
            page.screen ? "grid max-w-6xl items-center gap-14 lg:grid-cols-[1.3fr_1fr]" : "max-w-4xl text-center",
          )}
        >
          <div>
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-brand-ink-muted">
            <Link href="/" className="hover:text-brand-primary">
              Riderr
            </Link>
            <span aria-hidden className="mx-2 text-brand-ink-faint">
              /
            </span>
            <span aria-current="page">{page.name}</span>
          </nav>
          <p className="mb-4 text-sm font-semibold text-brand-primary">{page.eyebrow}</p>
          <h1 className="text-4xl leading-[1.05] font-bold tracking-[-0.03em] text-brand-ink sm:text-5xl md:text-6xl">
            {page.title} {page.highlight && <span className="text-brand-primary">{page.highlight}</span>}
          </h1>
          <p className={cn("mt-6 max-w-2xl text-lg leading-relaxed text-brand-ink-muted md:text-xl", !page.screen && "mx-auto")}>
            {page.intro}
          </p>
          <div className={cn("mt-9 flex flex-col gap-3 sm:flex-row", !page.screen && "justify-center")}>
            <Link
              href={page.primary.href}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-primary px-7 py-3.5 font-semibold text-white transition-colors hover:bg-brand-primary-active"
            >
              {page.primary.label}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
            {page.secondary && (
              <Link
                href={page.secondary.href}
                className="inline-flex items-center justify-center rounded-xl border border-brand-hairline bg-white px-7 py-3.5 font-semibold text-brand-ink shadow-soft transition-colors hover:border-brand-primary/40"
              >
                {page.secondary.label}
              </Link>
            )}
          </div>
          {page.screen && <StoreBadges size="sm" className="mt-8" />}
          </div>
          {page.screen && (
            <div className="flex justify-center lg:justify-end">
              <PhoneShot screen={page.screen} priority />
            </div>
          )}
        </div>
      </section>

      {/* Benefits */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="mb-12 text-center text-3xl font-bold tracking-[-0.02em] text-brand-ink md:text-4xl">{page.benefitsTitle}</h2>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {page.benefits.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-xl border border-brand-hairline p-6">
                <Icon aria-hidden className="size-5 text-brand-primary" />
                <h3 className="mt-3 text-lg font-bold text-brand-ink">{title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-brand-ink-muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Steps + what you need */}
      <section className="bg-rb-blue-soft py-20">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <h2 className="text-3xl font-bold tracking-[-0.02em] text-brand-ink md:text-4xl">{page.stepsTitle}</h2>
            <ol className="mt-8 space-y-4">
              {page.steps.map((s, i) => (
                <li key={s.title} className="flex items-start gap-4 rounded-xl border border-brand-hairline bg-white p-5">
                  <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-primary text-sm font-semibold text-white">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-semibold text-brand-ink">{s.title}</h3>
                    <p className="mt-0.5 text-[15px] leading-relaxed text-brand-ink-muted">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <aside className="h-fit rounded-xl border border-brand-hairline bg-white p-6 lg:sticky lg:top-28">
            <h2 className="text-lg font-bold text-brand-ink">{page.needs.title}</h2>
            <ul className="mt-4 space-y-3">
              {page.needs.items.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-[15px] text-brand-ink-secondary">
                  <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-primary" strokeWidth={2.5} />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href={page.primary.href}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-6 py-3 font-semibold text-white transition-colors hover:bg-brand-primary-active"
            >
              {page.primary.label}
            </Link>
          </aside>
        </div>
      </section>

      {/* Questions */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-3xl px-6">
          <h2 className="mb-8 text-center text-3xl font-bold tracking-[-0.02em] text-brand-ink md:text-4xl">Common questions</h2>
          <div className="space-y-3">
            {page.faqs.map((f) => (
              <details key={f.q} className="group rounded-xl border border-brand-hairline bg-rb-blue-soft">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 font-semibold text-brand-ink [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown aria-hidden className="size-5 shrink-0 text-brand-primary transition-transform group-open:rotate-180" />
                </summary>
                <p className="px-6 pb-5 text-[15px] leading-relaxed text-brand-ink-muted">{f.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-brand-ink-muted">
            More answers in our{" "}
            <Link href="/#faqs" className="font-medium text-brand-primary hover:underline">
              FAQ
            </Link>
            , or{" "}
            <Link href="/#contact" className="font-medium text-brand-primary hover:underline">
              contact us
            </Link>
            .
          </p>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="bg-rb-blue py-20 text-white">
        <div className="mx-auto max-w-3xl px-6 text-center">
          <h2 className="text-3xl font-bold tracking-[-0.02em] md:text-4xl">{page.closing.title}</h2>
          <p className="mt-4 text-lg leading-relaxed text-white/90">{page.closing.text}</p>
          <Link
            href={page.primary.href}
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 font-semibold text-rb-blue transition-colors hover:bg-rb-yellow hover:text-rb-ink"
          >
            {page.primary.label}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      </section>

      {/* The other ways to use Riderr */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="mb-6 text-center text-sm font-semibold tracking-wide text-brand-ink-muted uppercase">More from Riderr</h2>
          <ul className="grid gap-4 sm:grid-cols-3">
            {LANDINGS.filter((l) => l.href !== page.path).map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="group block h-full rounded-xl border border-brand-hairline p-5 transition-colors hover:border-brand-primary/40"
                >
                  <span className="flex items-center justify-between font-semibold text-brand-ink">
                    {l.label}
                    <ArrowRight aria-hidden className="size-4 text-brand-primary transition-transform group-hover:translate-x-0.5" />
                  </span>
                  <span className="mt-1 block text-sm text-brand-ink-muted">{l.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
