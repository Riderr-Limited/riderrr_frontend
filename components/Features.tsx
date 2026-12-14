"use client";

import { motion } from "framer-motion";
import {
  BadgeCheck,
  CalendarClock,
  KeyRound,
  LifeBuoy,
  MapPinned,
  MessageCircle,
  ReceiptText,
  ShoppingBag,
  Zap,
} from "lucide-react";

// Every line here describes something that works today. Check with the team before adding claims.
const features = [
  {
    title: "Smart rider matching",
    description: "Your request goes to nearby available riders, independent or from partner companies, based on how close and free they are.",
    icon: Zap,
  },
  {
    title: "Live tracking",
    description: "Follow your rider on the map from pickup to drop-off, with a status update at every stage.",
    icon: MapPinned,
  },
  {
    title: "Upfront pricing",
    description: "See the price before you book. It's worked out from the distance, so you know the cost before a rider moves.",
    icon: ReceiptText,
  },
  {
    title: "Pickup and drop-off codes",
    description: "Handover codes help make sure your package is collected from, and delivered to, the right person.",
    icon: KeyRound,
  },
  {
    title: "Errands and pay on delivery",
    description: "Send a rider to buy something for you, or order goods and have the rider collect payment at the door.",
    icon: ShoppingBag,
  },
  {
    title: "Book now or later",
    description: "Send a package right away, or schedule the pickup from 30 minutes to 7 days ahead.",
    icon: CalendarClock,
  },
  {
    title: "Chat with your rider",
    description: "Message your rider in the app about directions, landmarks or timing while the delivery is on.",
    icon: MessageCircle,
  },
  {
    title: "Verified riders",
    description: "Independent riders verify their NIN, take a live selfie and upload vehicle papers before they can take jobs.",
    icon: BadgeCheck,
  },
  {
    title: "Support and disputes",
    description: "Raise a ticket, chat with support, or reach us on WhatsApp, phone or email if something goes wrong.",
    icon: LifeBuoy,
  },
];

export function Features() {
  return (
    <section id="features" className="py-24 bg-white relative overflow-hidden scroll-mt-20">
      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl md:text-5xl font-bold leading-tight tracking-[-0.02em] text-brand-ink mb-5">
            Everything you need for
            <br />
            <span className="text-brand-primary">local deliveries</span>
          </h2>
          <p className="text-lg text-brand-ink-muted max-w-2xl mx-auto">
            Request, pay for, track and confirm a delivery in one place, whether you&apos;re sending one package or running a busy shop.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: (index % 3) * 0.1 }}
                viewport={{ once: true }}
                className="group relative bg-white rounded-xl p-7 border border-brand-hairline hover:shadow-soft transition-shadow duration-300"
              >
                <div className="w-12 h-12 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center mb-5">
                  <Icon aria-hidden className="size-6" strokeWidth={1.75} />
                </div>
                <h3 className="text-lg font-bold mb-2 text-brand-ink">{feature.title}</h3>
                <p className="text-brand-ink-muted leading-relaxed text-[15px]">{feature.description}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
