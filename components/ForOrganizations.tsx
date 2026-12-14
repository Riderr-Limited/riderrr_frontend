"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowRight, Check, Route, Users, Wallet } from "lucide-react";

const blocks = [
  {
    title: "Manage your riders",
    description: "Bring your whole team onto Riderr and see who's ready to work.",
    icon: Users,
    points: ["Add and verify riders from the dashboard", "See who's online right now", "Follow each rider's deliveries and performance"],
  },
  {
    title: "Run your deliveries",
    description: "Receive requests from customers and businesses near you, and keep every job moving.",
    icon: Route,
    points: ["Follow active and completed deliveries live", "Assign riders to errands", "Handle pay-on-delivery orders from request to settlement"],
  },
  {
    title: "Get paid and keep records",
    description: "Know what you've earned, and keep your books in one place.",
    icon: Wallet,
    points: ["Earnings, settlements and payment history", "Payouts to your company bank account", "Manual records for jobs taken outside the app"],
  },
];

export default function ForOrganizations() {
  return (
    <section id="organizations" className="py-24 bg-white scroll-mt-20">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <p className="mb-3 text-sm font-semibold text-brand-primary">For logistics companies</p>
          <h2 className="text-4xl md:text-5xl font-bold mb-5 tracking-[-0.02em] text-brand-ink">
            More deliveries for your riders, <span className="text-brand-primary">less paperwork</span>
          </h2>
          <p className="text-lg text-brand-ink-muted leading-relaxed">
            Riderr isn&apos;t a courier with its own fleet. We bring delivery requests to logistics companies like yours, and
            give you one web dashboard in place of calls, chats and paper records.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {blocks.map((b, index) => {
            const Icon = b.icon;
            return (
              <motion.div
                key={b.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="flex flex-col rounded-xl border border-brand-hairline bg-brand-canvas-soft p-7"
              >
                <span className="inline-flex size-12 items-center justify-center rounded-xl bg-white text-brand-primary ring-1 ring-brand-hairline">
                  <Icon aria-hidden className="size-6" strokeWidth={1.75} />
                </span>
                <h3 className="mt-5 text-xl font-bold tracking-[-0.01em] text-brand-ink">{b.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-brand-ink-muted">{b.description}</p>
                <ul className="mt-5 space-y-2.5">
                  {b.points.map((p) => (
                    <li key={p} className="flex items-start gap-2.5 text-[15px] text-brand-ink-secondary">
                      <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-primary text-white">
                        <Check aria-hidden className="size-3" strokeWidth={3} />
                      </span>
                      {p}
                    </li>
                  ))}
                </ul>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-12 flex flex-col items-center gap-3 text-center sm:flex-row sm:justify-center">
          <Link
            href="/signup/business"
            className="inline-flex items-center gap-2 rounded-full bg-brand-primary px-7 py-3.5 font-semibold text-white transition-colors hover:bg-brand-primary-active"
          >
            Register your company
            <ArrowRight aria-hidden className="size-5" />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center rounded-full border border-brand-hairline px-7 py-3.5 font-semibold text-brand-ink transition-colors hover:border-brand-primary/40"
          >
            Log in to your dashboard
          </Link>
        </div>
      </div>
    </section>
  );
}
