"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { APP_STORE_URL, PLAY_STORE_URL, SUPPORT_PHONE, WHATSAPP_DELIVERY, WHATSAPP_DELIVERY_URL } from "@/lib/site";

type Topic = "General" | "Sending" | "Riders" | "Businesses";

const link = "font-medium text-brand-primary hover:underline";

const faqs: { topic: Topic; q: string; a: React.ReactNode }[] = [
  {
    topic: "General",
    q: "What is Riderr?",
    a: "Riderr is a Nigerian logistics technology platform for last-mile delivery. We're not a courier with our own fleet: we connect people and businesses who need things delivered with independent riders and logistics companies, and handle the matching, pricing, tracking and records in between.",
  },
  {
    topic: "General",
    q: "Where does Riderr work?",
    a: "Riderr started in Kano, where it was built and tested with local logistics companies, riders and traders. We're expanding to other Nigerian cities next.",
  },
  {
    topic: "General",
    q: "Do I need to download an app?",
    a: (
      <>
        You can get the Riderr app on the{" "}
        <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" className={link}>
          App Store
        </a>{" "}
        or{" "}
        <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" className={link}>
          Google Play
        </a>
        , or use Riderr in your browser at{" "}
        <Link href="/app" className={link}>
          riderr.ng/app
        </Link>{" "}
        and add it to your home screen. The same account works in both.
      </>
    ),
  },
  {
    topic: "Sending",
    q: "How is the delivery price worked out?",
    a: "The price is calculated upfront from the distance between pickup and drop-off, and from what you're sending. You see it before you book, so you know the cost before a rider sets off.",
  },
  {
    topic: "Sending",
    q: "How do I pay?",
    a: "You pay online on a secure checkout page by card, bank transfer, OPay or USSD, or by transferring to a one-off account number shown in the app. Cash isn't accepted.",
  },
  {
    topic: "Sending",
    q: "How do I track my delivery?",
    a: "Once a rider accepts, you can follow them on the map from pickup to drop-off. The rider updates the status at each stage, and you can call or message them from the app.",
  },
  {
    topic: "Sending",
    q: "What are pickup and drop-off codes?",
    a: "Deliveries can come with a pickup code and a drop-off code. The rider checks the right code at each handover, which helps make sure your package is collected from, and delivered to, the right person.",
  },
  {
    topic: "Sending",
    q: "Can I send a delivery on WhatsApp?",
    a: (
      <>
        Yes. Message us on WhatsApp at{" "}
        <a href={WHATSAPP_DELIVERY_URL} target="_blank" rel="noopener noreferrer" className={link}>
          {WHATSAPP_DELIVERY.display}
        </a>{" "}
        with the pickup and drop-off addresses, the recipient&apos;s phone number and what you&apos;re sending, and we&apos;ll
        arrange the delivery.
      </>
    ),
  },
  {
    topic: "Sending",
    q: "Can I schedule a delivery for later?",
    a: "Yes. When you send a package you can book it for now, or schedule the pickup from 30 minutes to 7 days ahead.",
  },
  {
    topic: "Riders",
    q: "How are riders verified?",
    a: "Independent riders verify their NIN with NIMC, take a selfie that's matched to their NIN photo, check their plate number, add a photo of their vehicle and name two guarantors. Riderr reviews every application before the rider can take jobs. Riders who work for a logistics company are onboarded and vouched for by that company.",
  },
  {
    topic: "Riders",
    q: "How do I become a rider?",
    a: (
      <>
        <Link href="/app/signup/rider" className={link}>
          Sign up as a rider
        </Link>{" "}
        with your bike, car, van or truck. You&apos;ll need your NIN, your vehicle and its plate number, and two people who can
        act as your guarantors, then you add the bank account your earnings go to. If you ride for a logistics company, you don&apos;t sign up yourself: your company adds you.
      </>
    ),
  },
  {
    topic: "Businesses",
    q: "I run a logistics company. How do I join?",
    a: (
      <>
        <Link href="/signup/business" className={link}>
          Register your company
        </Link>{" "}
        with your CAC number and address. From the dashboard you add your riders, receive delivery requests, follow deliveries
        and payments, and keep your records.
      </>
    ),
  },
  {
    topic: "Businesses",
    q: "Can I connect Riderr to my online shop?",
    a: (
      <>
        Yes, with the Riderr Merchant API. Your shoppers see the delivery fee at checkout and pay for goods and delivery
        together, and the order comes to Riderr automatically.{" "}
        <Link href="/developers/signup" className={link}>
          Create a developer account
        </Link>{" "}
        to test for free, and read the{" "}
        <Link href="/developers/docs" className={link}>
          API docs
        </Link>
        . Live deliveries open once Riderr approves your business.
      </>
    ),
  },
  {
    topic: "General",
    q: "What if something goes wrong with a delivery?",
    a: (
      <>
        Contact support from the app, where you can raise a ticket or chat with us, call our support line on{" "}
        <a href={`tel:${SUPPORT_PHONE.tel}`} className={link}>
          {SUPPORT_PHONE.display}
        </a>
        , or email{" "}
        <a href="mailto:contact@riderr.ng" className={link}>
          contact@riderr.ng
        </a>
        . We look into disputes between customers, riders and partners.
      </>
    ),
  },
  {
    topic: "General",
    q: "How do I delete my account?",
    a: (
      <>
        Go to{" "}
        <Link href="/account-deletion" className={link}>
          riderr.ng/account-deletion
        </Link>{" "}
        and follow the steps there.
      </>
    ),
  },
];

const TOPICS: ("All" | Topic)[] = ["All", "General", "Sending", "Riders", "Businesses"];

export function FAQ() {
  const [topic, setTopic] = useState<"All" | Topic>("All");
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const baseId = useId();
  const shown = faqs.filter((f) => topic === "All" || f.topic === topic);

  return (
    <section id="faqs" className="py-24 bg-brand-canvas-soft relative overflow-hidden scroll-mt-20">
      <div className="max-w-4xl mx-auto px-6 relative z-10">
        <div className="text-center mb-10">
          <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.02em] text-brand-ink mb-4">Frequently asked questions</h2>
          <p className="text-lg text-brand-ink-muted">Answers for customers, riders, logistics companies and developers.</p>
        </div>

        <div role="tablist" aria-label="Question topics" className="mb-6 flex flex-wrap justify-center gap-2">
          {TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={topic === t}
              onClick={() => {
                setTopic(t);
                setOpenIndex(null);
              }}
              className={cn(
                "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                topic === t
                  ? "border-brand-primary bg-brand-primary text-white"
                  : "border-brand-hairline bg-white text-brand-ink-secondary hover:border-brand-primary/40",
              )}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {shown.map((faq, index) => {
            const open = openIndex === index;
            const panelId = `${baseId}-panel-${index}`;
            return (
              <div key={faq.q} className="bg-white rounded-xl border border-brand-hairline overflow-hidden">
                <h3>
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(open ? null : index)}
                    className="w-full px-6 py-5 flex items-center justify-between text-left hover:bg-black/[0.02] transition-colors"
                  >
                    <span className="font-semibold text-[15px] text-brand-ink pr-8">{faq.q}</span>
                    <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.3 }} className="flex-shrink-0">
                      <svg aria-hidden className="w-5 h-5 text-brand-primary" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                      </svg>
                    </motion.span>
                  </button>
                </h3>
                <motion.div
                  id={panelId}
                  role="region"
                  initial={false}
                  animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden"
                  // Closed answers can't be tabbed into or read out, but still animate shut.
                  inert={!open}
                >
                  <div className="px-6 pb-5 text-brand-ink-muted leading-relaxed text-[15px]">{faq.a}</div>
                </motion.div>
              </div>
            );
          })}
        </div>

        <div className="mt-12 text-center">
          <p className="text-brand-ink-muted mb-4">Still have questions?</p>
          <a
            href="#contact"
            className="inline-flex items-center gap-2 bg-brand-primary text-white font-semibold px-7 py-3.5 rounded-full hover:bg-brand-primary-active transition-colors duration-200"
          >
            Contact us
            <svg aria-hidden className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}
