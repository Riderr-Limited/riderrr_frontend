import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PhoneShot } from "@/components/marketing/AppVisuals";

const points = [
  { title: "Go online when you're ready", text: "Switch on to receive requests and off when you're done for the day." },
  { title: "See the job before you take it", text: "Each request shows the pickup, drop-off, route, time and what it pays." },
  { title: "Built-in maps", text: "Navigate to the pickup and drop-off, call or message the customer, and mark it delivered." },
  { title: "Earnings and payouts", text: "Follow what you've earned and get paid to a bank account in your name." },
];

/** Homepage section for people who want to deliver with Riderr. */
export function ForRiders() {
  return (
    <section id="riders" className="scroll-mt-20 bg-brand-canvas-soft py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 lg:grid-cols-[1fr_1.2fr]">
        <div className="order-2 flex justify-center gap-4 lg:order-1">
          <PhoneShot screen="riderRequest" className="w-[220px] sm:w-[250px]" />
          <PhoneShot screen="riderNavigation" className="mt-12 hidden w-[220px] sm:block sm:w-[250px]" />
        </div>

        <div className="order-1 lg:order-2">
          <p className="text-sm font-semibold text-brand-primary">For riders</p>
          <h2 className="mt-3 text-4xl font-bold tracking-[-0.02em] text-brand-ink md:text-5xl">Deliver with your bike, car, van or truck</h2>
          <p className="mt-4 text-lg leading-relaxed text-brand-ink-muted">
            Take delivery jobs from customers and businesses near you, on your own schedule.
          </p>

          <dl className="mt-8 grid gap-x-8 sm:grid-cols-2">
            {points.map((p) => (
              <div key={p.title} className="border-t border-brand-hairline py-5">
                <dt className="font-semibold text-brand-ink">{p.title}</dt>
                <dd className="mt-1 text-[15px] leading-relaxed text-brand-ink-muted">{p.text}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-4 text-sm leading-relaxed text-brand-ink-muted">
            To sign up you&apos;ll need your NIN, your vehicle and its plate number, two guarantors and a bank account in your
            name.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/app/signup/rider"
              className="inline-flex items-center gap-2 rounded-full bg-brand-primary px-7 py-3.5 font-semibold text-white transition-colors hover:bg-brand-primary-active"
            >
              Sign up as a rider
              <ArrowRight aria-hidden className="size-5" />
            </Link>
            <Link
              href="/become-a-rider"
              className="inline-flex items-center rounded-full border border-brand-hairline px-7 py-3.5 font-semibold text-brand-ink transition-colors hover:border-brand-primary/40"
            >
              How it works for riders
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
