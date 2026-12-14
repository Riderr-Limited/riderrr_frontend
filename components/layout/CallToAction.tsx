import Link from "next/link";
import { PhoneShot, StoreBadges } from "@/components/marketing/AppVisuals";

export default function CallToAction() {
  return (
    <section id="download" className="scroll-mt-20 overflow-hidden bg-brand-canvas-soft">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 py-20 lg:grid-cols-2 lg:py-24">
        <div>
          <h2 className="text-4xl font-bold tracking-[-0.02em] text-brand-ink md:text-5xl">Get the Riderr app</h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-brand-ink-muted">
            One app for sending packages and for riding. Sign in as a customer to book and track deliveries, or as a rider to
            take jobs near you.
          </p>

          <StoreBadges className="mt-8" />

          <p className="mt-8 text-sm text-brand-ink-muted">
            No app? Use Riderr in your browser at{" "}
            <Link href="/app" className="font-medium text-brand-primary hover:underline">
              riderr.ng/app
            </Link>{" "}
            and add it to your home screen.
          </p>
        </div>

        <div className="flex justify-center gap-4 lg:justify-end">
          <PhoneShot screen="customerHome" className="w-[220px] sm:w-[250px]" />
          <PhoneShot screen="riderOnline" className="mt-12 hidden w-[220px] sm:block sm:w-[250px]" />
        </div>
      </div>
    </section>
  );
}
