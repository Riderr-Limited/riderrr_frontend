"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { MessageCircleQuestionMark, Minus, Plus } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { cn } from "@/lib/utils";
import { WHATSAPP_DELIVERY_URL } from "@/lib/site";

const link = "font-medium text-rb-blue hover:underline";

// Answers follow the existing site copy (components/FAQ.tsx).
const faqs: { q: string; a: React.ReactNode }[] = [
  {
    q: "How much does a delivery cost?",
    a: "The price is calculated upfront from the distance between pickup and drop-off, and from what you're sending. You see it before you book, so you know the cost before a rider sets off.",
  },
  {
    q: "How do I track my package?",
    a: "Once a rider accepts, you can follow them on the map from pickup to drop-off. The rider updates the status at each stage, and you can call or message them from the app.",
  },
  {
    q: "Which areas do you cover?",
    a: "Riderr started in Kano, where it was built and tested with local logistics companies, riders and traders. We're expanding to other Nigerian cities next.",
  },
  {
    q: "How do I become a Riderr?",
    a: (
      <>
        <Link href="/app/signup/rider" className={link}>
          Sign up as a rider
        </Link>{" "}
        with your bike, car, van or truck. You&apos;ll need your NIN, your vehicle and its plate number, and two people who can act as your
        guarantors, then you add the bank account your earnings go to. If you ride for a logistics company, your company adds you.
      </>
    ),
  },
  {
    q: "Is my package safe?",
    a: "Independent riders verify their NIN, take a selfie that's matched to their NIN photo, and name two guarantors, and Riderr reviews every application before they can take jobs. Deliveries can also come with pickup and drop-off codes, so your package is collected from, and handed to, the right person.",
  },
];

/** "Still have questions?" card on the left, accordion on the right. */
export default function HomeFAQ() {
  const [open, setOpen] = useState<number | null>(0);
  const baseId = useId();

  return (
    <section id="faqs" className="scroll-mt-24 border-t border-black/5 bg-white py-20 sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 lg:px-8">
        <div>
          <h2 className="text-3xl font-bold tracking-[-0.02em] text-rb-ink sm:text-4xl">Frequently asked questions</h2>

          <div id="contact" className="mt-8 scroll-mt-24 rounded-3xl bg-[#f3f6fc] px-6 py-10 text-center sm:px-10">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rb-blue/15 text-rb-blue">
              <MessageCircleQuestionMark className="h-7 w-7" aria-hidden />
            </span>
            <h3 className="mt-5 text-xl font-bold text-rb-ink">Still have questions?</h3>
            <p className="mx-auto mt-2 max-w-xs leading-relaxed text-rb-body">
              Message our team on WhatsApp and we&apos;ll help you send your package or answer anything else.
            </p>
            <a
              href={WHATSAPP_DELIVERY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rb-whatsapp px-6 py-3.5 font-semibold text-white transition-colors hover:bg-rb-whatsapp-dark sm:w-auto"
            >
              <FaWhatsapp className="h-5 w-5" aria-hidden />
              Chat on WhatsApp
            </a>
          </div>
        </div>

        <ul className="space-y-3 lg:pt-[3.75rem]">
          {faqs.map((f, i) => {
            const isOpen = open === i;
            const btnId = `${baseId}-q${i}`;
            const panelId = `${baseId}-a${i}`;
            return (
              <li key={f.q} className={cn("rounded-2xl border transition-colors", isOpen ? "border-rb-blue/30 bg-rb-blue/[0.03]" : "border-black/10 bg-white")}>
                <h3>
                  <button
                    id={btnId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="flex w-full items-center justify-between gap-6 px-5 py-4 text-left text-base font-semibold text-rb-ink transition-colors hover:text-rb-blue sm:px-6 sm:py-5"
                  >
                    {f.q}
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors",
                        isOpen ? "bg-rb-blue text-white" : "bg-rb-blue/10 text-rb-blue",
                      )}
                    >
                      {isOpen ? <Minus className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
                    </span>
                  </button>
                </h3>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={btnId}
                  className={cn("grid transition-[grid-template-rows] duration-300 ease-out", isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}
                >
                  <div className="overflow-hidden" inert={!isOpen}>
                    <p className="px-5 pb-5 pr-14 leading-relaxed text-rb-body sm:px-6 sm:pr-16">{f.a}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
