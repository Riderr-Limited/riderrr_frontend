import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ACCOUNT_TYPES } from "@/components/auth/account-types";

/** Homepage section: the four ways to use Riderr, each going straight to its sign-up. */
export function AccountTypes() {
  return (
    <section id="get-started" aria-labelledby="get-started-title" className="scroll-mt-24 bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <h2 id="get-started-title" className="text-4xl font-bold tracking-[-0.02em] text-brand-ink md:text-5xl">
            One platform, four ways in
          </h2>
          <p className="mt-4 text-lg text-brand-ink-muted">
            Pick what describes you and we&apos;ll take you to the right sign-up. Every account is free.
          </p>
        </div>

        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {ACCOUNT_TYPES.map((t) => {
            const Icon = t.icon;
            return (
              <li key={t.id}>
                <Link
                  href={t.href}
                  className="group flex h-full flex-col rounded-xl border border-brand-hairline bg-brand-canvas-soft p-6 transition-[border-color,background-color] hover:border-brand-primary/40 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                >
                  <span className="inline-flex size-11 items-center justify-center rounded-lg bg-white text-brand-primary ring-1 ring-brand-hairline">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <p className="mt-5 text-xs font-medium tracking-wide text-brand-ink-muted uppercase">{t.label}</p>
                  <h3 className="mt-1 text-xl font-semibold tracking-tight text-brand-ink">{t.title}</h3>
                  <p className="mt-2 flex-1 text-[15px] leading-relaxed text-brand-ink-muted">{t.description}</p>
                  <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-primary">
                    {t.cta}
                    <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

        <nav aria-label="Learn more" className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm">
          <span className="text-brand-ink-muted">Learn more:</span>
          {[
            { href: "/send-a-package", label: "Sending a package" },
            { href: "/become-a-rider", label: "Becoming a Riderr" },
            { href: "/logistics-companies", label: "Logistics companies" },
            { href: "/delivery-api", label: "The Delivery API" },
          ].map((l) => (
            <Link key={l.href} href={l.href} className="font-medium text-brand-primary hover:underline">
              {l.label}
            </Link>
          ))}
        </nav>

        <p className="mt-4 text-center text-sm text-brand-ink-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-brand-primary hover:underline">
            Log in
          </Link>{" "}
          and we&apos;ll take you to the right place.
        </p>
      </div>
    </section>
  );
}
