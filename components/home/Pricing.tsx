import Image from "next/image";
import Link from "next/link";
import { Check, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { MOCKUPS } from "./mockups";
import { PRICES, PRICING_STAT } from "./placeholders";

const BUSINESS_WHATSAPP_URL = `https://wa.me/2349043238328?text=${encodeURIComponent(
  "Hi Riderr, I'd like to talk about business deliveries.",
)}`;

// TODO: confirm both feature lists with the team before launch.
const plans = [
  {
    name: "Pay per delivery",
    blurb: "For individuals and anyone sending now and then.",
    price: PRICES.payPerDelivery,
    features: [
      "Upfront price before you book",
      "Live tracking from pickup to drop-off",
      "Pickup and drop-off codes",
      "Pay by card, transfer, OPay or USSD",
      "Book now or schedule up to 7 days ahead",
    ],
    cta: { label: "Send a package", href: "/send-a-package", external: false },
    highlighted: false,
  },
  {
    name: "Business",
    blurb: "For shops, vendors and companies that deliver regularly.",
    price: PRICES.business,
    features: [
      "Everything in Pay per delivery",
      "Pricing for regular delivery volume",
      "Delivery API for your online shop",
      "All your deliveries and records in one place",
      "A direct line to our team on WhatsApp",
    ],
    cta: { label: "Talk to us", href: BUSINESS_WHATSAPP_URL, external: true },
    highlighted: true,
  },
];

/** Heading and photo on the left, a white card and a highlighted blue card on the right. */
export default function Pricing() {
  return (
    <section id="pricing" className="scroll-mt-24 border-t border-black/5 bg-white py-20 sm:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.6fr] lg:gap-14 lg:px-8">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-rb-blue">Pricing</p>
          <h2 className="mt-3 text-3xl font-bold tracking-[-0.02em] text-rb-ink sm:text-4xl">Simple pricing, no surprises</h2>
          <p className="mt-4 leading-relaxed text-rb-body">
            Every delivery is priced from distance and what you&apos;re sending, and you always see the price before you book.
          </p>

          <div className="relative mt-8 hidden max-w-xs justify-center rounded-3xl bg-rb-blue-soft px-6 pb-16 pt-8 sm:flex lg:max-w-none">
            <Image
              src={MOCKUPS.fare.src}
              alt={MOCKUPS.fare.alt}
              width={MOCKUPS.fare.width}
              height={MOCKUPS.fare.height}
              sizes="240px"
              className="h-auto w-[220px] drop-shadow-xl lg:w-[240px]"
            />
            {/* TODO: placeholder stat, see components/home/placeholders.ts */}
            <div className="absolute bottom-0 left-4 right-10 flex items-center gap-3 rounded-2xl bg-white p-4 shadow-xl shadow-rb-blue/10 ring-1 ring-black/5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rb-blue/10 text-rb-blue">
                <TrendingUp className="h-5 w-5" aria-hidden />
              </span>
              <span>
                <span className="block text-lg font-bold leading-tight text-rb-ink">{PRICING_STAT.value}</span>
                <span className="block text-xs text-rb-body">{PRICING_STAT.label}</span>
              </span>
            </div>
          </div>
        </div>

        <div className="grid items-start gap-6 md:grid-cols-2">
          {plans.map((p) => (
            <div
              key={p.name}
              className={cn(
                "flex h-full flex-col rounded-3xl p-7 sm:p-8",
                p.highlighted ? "bg-rb-blue text-white shadow-2xl shadow-rb-blue/30" : "border border-black/10 bg-white",
              )}
            >
              {p.highlighted ? (
                <span className="mb-4 self-start rounded-full bg-rb-yellow px-3 py-1 text-xs font-bold text-rb-ink">Popular</span>
              ) : (
                <span aria-hidden className="mb-4 hidden h-6 md:block" />
              )}
              {/* TODO: placeholder price, see components/home/placeholders.ts */}
              <p className="flex items-baseline gap-2">
                <span className={cn("text-4xl font-bold tracking-tight", p.highlighted ? "text-white" : "text-rb-ink")}>{p.price.amount}</span>
                <span className={cn("text-sm", p.highlighted ? "text-white/85" : "text-rb-body")}>{p.price.note}</span>
              </p>
              <h3 className={cn("mt-4 text-xl font-bold", p.highlighted ? "text-white" : "text-rb-ink")}>{p.name}</h3>
              <p className={cn("mt-1.5 text-sm", p.highlighted ? "text-white/90" : "text-rb-body")}>{p.blurb}</p>

              <ul className={cn("mt-6 flex-1 space-y-3.5 border-t pt-6", p.highlighted ? "border-white/20" : "border-black/10")}>
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-3 text-[15px]">
                    <span
                      className={cn(
                        "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                        p.highlighted ? "bg-rb-yellow text-rb-ink" : "bg-rb-blue-soft text-rb-blue",
                      )}
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
                    </span>
                    <span className={p.highlighted ? "text-white" : "text-rb-ink"}>{f}</span>
                  </li>
                ))}
              </ul>

              <Link
                href={p.cta.href}
                {...(p.cta.external && { target: "_blank", rel: "noopener noreferrer" })}
                className={cn(
                  "mt-8 inline-flex w-full items-center justify-center rounded-xl px-6 py-3.5 text-base font-semibold transition-colors",
                  p.highlighted ? "bg-white text-rb-blue hover:bg-rb-yellow hover:text-rb-ink" : "border border-rb-blue/30 text-rb-blue hover:bg-rb-blue-soft",
                )}
              >
                {p.cta.label}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
