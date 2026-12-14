"use client";

import { motion } from "framer-motion";
import { Award, GraduationCap, Mic } from "lucide-react";

// From the RIDERR company description (December 2026). These are pilot and testing
// figures, not active-user numbers: keep them labelled that way, and update them
// when there are real live numbers to show.
const pilot = [
  { value: "100+", label: "deliveries a day at the peak of our first, manual operation in Kari Market" },
  { value: "7", label: "logistics and business partners in our pilot" },
  { value: "26", label: "riders in our pilot" },
  { value: "20", label: "customers in our pilot" },
];

const partners = ["Beeline", "Safiyya", "Baitana", "CC Delivery", "Hamuna", "Aaraf", "Swift"];

const recognition = [
  {
    icon: Award,
    title: "Innovation2Market (I2M)",
    text: "Selected with Bayero University Kano as one of 40 innovations from more than 600 applications, with prototype development support.",
  },
  {
    icon: GraduationCap,
    title: "Top 20 at I2M",
    text: "Chosen among the top 20 innovations, with incubation at the University of Lagos and a place at IREF 2026 (UNILAG).",
  },
  {
    icon: Mic,
    title: "GDG Kano DevFest 2026",
    text: "Invited to exhibit at the DevFest startup exhibition.",
  },
];

export function Traction() {
  return (
    <section id="our-story" className="py-24 bg-white scroll-mt-20">
      <div className="max-w-7xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="mx-auto mb-14 max-w-3xl text-center"
        >
          <p className="mb-3 text-sm font-semibold text-brand-primary">Built in Kano</p>
          <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.02em] text-brand-ink">Started with a notebook in Kari Market</h2>
          <p className="mt-5 text-lg leading-relaxed text-brand-ink-muted">
            As traders in Kano began selling on social media, deliveries piled up with no simple way to arrange them. Our
            founder went shop to shop, wrote down each package in a notebook, grouped them by area and handed them to
            trusted local riders. Riderr is that operation, turned into software anyone can use.
          </p>
        </motion.div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {pilot.map((s, index) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.08 }}
              viewport={{ once: true }}
              className="rounded-xl border border-brand-hairline bg-brand-canvas-soft p-6"
            >
              <p className="text-4xl font-bold tracking-[-0.02em] text-brand-primary md:text-5xl">{s.value}</p>
              <p className="mt-2 text-sm leading-snug text-brand-ink-muted">{s.label}</p>
            </motion.div>
          ))}
        </div>

        <p className="mt-6 text-center text-sm text-brand-ink-muted">
          Tested in Kano with{" "}
          <span className="font-medium text-brand-ink-secondary">{partners.slice(0, -1).join(", ")}</span> and{" "}
          <span className="font-medium text-brand-ink-secondary">{partners[partners.length - 1]}</span>.
        </p>

        <div className="mt-16">
          <h3 className="mb-6 text-center text-sm font-semibold tracking-wide text-brand-ink-muted uppercase">Recognition and support</h3>
          <div className="grid gap-4 md:grid-cols-3">
            {recognition.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex items-start gap-4 rounded-xl border border-brand-hairline p-6">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-primary/10 text-brand-primary">
                  <Icon aria-hidden className="size-5" />
                </span>
                <div>
                  <p className="font-semibold text-brand-ink">{title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-brand-ink-muted">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
