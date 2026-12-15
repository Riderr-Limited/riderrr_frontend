import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

const blocks = [
  {
    title: "Manage your riders",
    description: "Bring your whole team onto Riderr and see who's ready to work.",
    points: ["Add and verify riders from the dashboard", "See who's online right now", "Follow each rider's deliveries and performance"],
  },
  {
    title: "Run your deliveries",
    description: "Receive requests from customers and businesses near you, and keep every job moving.",
    points: ["Accept requests and assign them to your riders", "Follow active and completed deliveries live", "Keep a manual record of jobs taken outside the app"],
  },
  {
    title: "Get paid and keep records",
    description: "Know what you've earned, and keep your books in one place.",
    points: ["Earnings, settlements and payment history", "Payouts to your company bank account", "One record of every delivery your riders make"],
  },
];

export default function ForOrganizations() {
  return (
    <section id="organizations" className="scroll-mt-20 bg-white py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-14 max-w-3xl">
          <p className="mb-3 text-sm font-semibold text-brand-primary">For logistics companies</p>
          <h2 className="mb-5 text-4xl font-bold tracking-[-0.02em] text-brand-ink md:text-5xl">More jobs for your riders, less paperwork</h2>
          <p className="text-lg leading-relaxed text-brand-ink-muted">
            Riderr isn&apos;t a courier with its own fleet. We bring delivery requests to logistics companies like yours, and give
            you one web dashboard in place of calls, chats and paper records.
          </p>
        </div>

        <div className="grid gap-10 md:grid-cols-3">
          {blocks.map((b) => (
            <div key={b.title} className="border-t border-brand-ink pt-6">
              <h3 className="text-xl font-bold tracking-[-0.01em] text-brand-ink">{b.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-brand-ink-muted">{b.description}</p>
              <ul className="mt-5 space-y-2.5">
                {b.points.map((p) => (
                  <li key={p} className="flex items-start gap-2.5 text-[15px] text-brand-ink-secondary">
                    <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-primary" strokeWidth={2.5} />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/signup/business"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-primary px-7 py-3.5 font-semibold text-white transition-colors hover:bg-brand-primary-active"
          >
            Register your company
            <ArrowRight aria-hidden className="size-5" />
          </Link>
          <Link
            href="/logistics-companies"
            className="inline-flex items-center justify-center rounded-full border border-brand-hairline px-7 py-3.5 font-semibold text-brand-ink transition-colors hover:border-brand-primary/40"
          >
            Learn more
          </Link>
        </div>
      </div>
    </section>
  );
}
