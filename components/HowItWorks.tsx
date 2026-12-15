import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PhoneShot } from "@/components/marketing/AppVisuals";

const steps = [
  {
    title: "Enter the pickup and drop-off",
    description: "Add the addresses, the recipient's phone number and what you're sending. Book it for now or schedule it for later.",
  },
  {
    title: "Check the fare and pay",
    description: "See the price and the expected time, then pay online by card, transfer, OPay or USSD, or by bank transfer.",
  },
  {
    title: "A nearby rider accepts",
    description: "Available riders close to your pickup get the request, and the first to accept takes the job.",
  },
  {
    title: "Track it to the door",
    description: "Follow the rider on the map, call or message them, confirm the handover and rate the delivery.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 bg-brand-canvas-soft py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <h2 className="text-4xl font-bold tracking-[-0.02em] text-brand-ink md:text-5xl">How sending works</h2>
          <p className="mt-4 max-w-xl text-lg text-brand-ink-muted">
            You say what&apos;s going where. Riderr handles the matching, pricing, tracking and records.
          </p>

          <ol className="mt-10 space-y-7">
            {steps.map((s, i) => (
              <li key={s.title} className="flex gap-5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-brand-hairline bg-white text-sm font-semibold text-brand-ink">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-semibold text-brand-ink">{s.title}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-brand-ink-muted">{s.description}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              href="/app/send"
              className="inline-flex items-center gap-2 rounded-full bg-brand-primary px-7 py-3.5 font-semibold text-white transition-colors hover:bg-brand-primary-active"
            >
              Send your first package
              <ArrowRight aria-hidden className="size-5" />
            </Link>
            <p className="text-sm text-brand-ink-muted">You&apos;ll create a free account on the way.</p>
          </div>
        </div>

        <div className="flex justify-center">
          <PhoneShot screen="customerTracking" />
        </div>
      </div>
    </section>
  );
}
