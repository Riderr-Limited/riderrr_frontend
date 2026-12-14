import Link from "next/link";
import {
  Activity,
  BellRing,
  Calculator,
  Check,
  ClipboardList,
  Clock,
  CreditCard,
  Flame,
  FlaskConical,
  Gift,
  Inbox,
  KeyRound,
  MapPin,
  Phone,
  ReceiptText,
  Send,
  Users,
  Wallet,
  Webhook,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

/** What the side panel of a sign-in or sign-up page says. */
export interface AsideContent {
  eyebrow?: string;
  title: string;
  intro?: string;
  benefits: { icon: LucideIcon; text: string }[];
  /** "What happens next", shown on sign-up pages with the person's current step marked. */
  steps?: string[];
  note?: React.ReactNode;
}

export type AsideKey = "customer" | "rider" | "business" | "developer" | "app" | "portal";

// Facts here come from the product itself (what each area of the site does) and
// the RIDERR company description. Keep them true to what is live.
export const ASIDE: Record<AsideKey, AsideContent> = {
  customer: {
    eyebrow: "Customer account",
    title: "Get things delivered across town, without the phone calls.",
    intro: "Tell us what to pick up and where it's going. We find a nearby rider and show you the price before you book.",
    benefits: [
      { icon: ReceiptText, text: "See the price upfront, based on distance, before you book." },
      { icon: MapPin, text: "Follow your rider live from pickup to drop-off." },
      { icon: KeyRound, text: "Pickup and drop-off codes help your package reach the right person." },
      { icon: Phone, text: "Call or message your rider while the delivery is on." },
      { icon: CreditCard, text: "Pay securely by card, bank transfer or USSD." },
    ],
    steps: ["Create your account", "Confirm your email with a 6-digit code", "Book your first delivery"],
    note: "One account works on the web and in the Riderr mobile app.",
  },
  rider: {
    eyebrow: "Rider account",
    title: "Earn with your bike, car, van or truck.",
    intro:
      "Riderr started by connecting traders in Kari Market, Kano with trusted local riders. Today the same network sends delivery requests straight to your phone.",
    benefits: [
      { icon: BellRing, text: "Get delivery requests from customers and businesses near you." },
      { icon: Clock, text: "Go online when it suits you, and offline when it doesn't." },
      { icon: Flame, text: "See busy areas on the hotspot map, so you spend less time waiting." },
      { icon: Wallet, text: "Track your earnings and get paid to your own bank account." },
      { icon: Gift, text: "Earn bonuses, and invite other riders with your referral code." },
    ],
    steps: [
      "Create your account",
      "Confirm your email",
      "Verify your NIN and take a selfie",
      "Add your vehicle and its plate number",
      "Name two guarantors and add your bank account",
      "Riderr reviews you, then you go online and take jobs",
    ],
    note: "Riding for a logistics company? You don't sign up here. Your company adds you and gives you your login.",
  },
  business: {
    eyebrow: "Logistics company account",
    title: "Bring your riders onto Riderr's delivery network.",
    intro: "Connect your company to customers and businesses who need things delivered, and run your whole operation from one dashboard.",
    benefits: [
      { icon: Inbox, text: "Receive delivery requests from customers and businesses near you." },
      { icon: Users, text: "Add, verify and manage your riders in one place." },
      { icon: Activity, text: "Follow every delivery live, with rider availability and performance." },
      { icon: Wallet, text: "Track earnings, settlements and payouts to your bank." },
      { icon: ClipboardList, text: "Keep records of deliveries you take outside the app." },
    ],
    steps: ["Register your company", "Confirm your email", "Add your bank account for payouts", "Add your riders and start taking deliveries"],
    note: "Riderr isn't a courier with its own fleet. We bring the delivery requests; partners like you bring the riders.",
  },
  developer: {
    eyebrow: "Developer account",
    title: "Add Riderr delivery to your online shop.",
    intro: "Shoppers pay for their goods and the delivery in one checkout. The order flows to Riderr and nearby riders are notified automatically.",
    benefits: [
      { icon: Calculator, text: "Show the delivery fee at your checkout, locked for 24 hours." },
      { icon: Send, text: "Send paid orders with one API call. Nearby riders pick them up from you." },
      { icon: Webhook, text: "Get a webhook at every step: assigned, picked up, delivered, failed or cancelled." },
      { icon: FlaskConical, text: "Build and test for free in test mode: no real riders, no SMS, no charges." },
    ],
    steps: ["Create your merchant account", "Confirm your email", "Get test API keys and build your integration", "Go live once Riderr approves your business"],
    note: (
      <Link href="/developers/docs" className="underline-offset-4 hover:text-white hover:underline">
        Read the API docs
      </Link>
    ),
  },
  app: {
    title: "Everything in the Riderr app, now in your browser.",
    benefits: [
      { icon: MapPin, text: "Send packages with an upfront fare and live tracking." },
      { icon: Phone, text: "Call or message your rider while the delivery is on." },
      { icon: Wallet, text: "Riders can go online, take requests and track earnings." },
    ],
    note: "Install it from your browser to use it like an app.",
  },
  portal: {
    title: "Add Riderr delivery to your online shop.",
    benefits: [
      { icon: Calculator, text: "Show your shoppers the delivery fee at checkout, locked for 24 hours." },
      { icon: Send, text: "Send paid orders with one API call. Nearby riders pick them up from you." },
      { icon: Webhook, text: "Get a webhook at every step, and pay Riderr afterwards." },
    ],
    note: (
      <Link href="/developers/docs" className="underline-offset-4 hover:text-white hover:underline">
        Read the API docs
      </Link>
    ),
  },
};

/** The navy side panel's middle and bottom, for wide screens. */
export function AsidePanel({ content, current = 0 }: { content: AsideContent; current?: number }) {
  return (
    <>
      <div className="max-w-md py-8">
        {content.eyebrow && <p className="mb-3 text-xs font-medium tracking-[0.08em] text-white/55 uppercase">{content.eyebrow}</p>}
        <h2 className="text-3xl leading-tight font-semibold tracking-tight">{content.title}</h2>
        {content.intro && <p className="mt-4 text-[15px] leading-relaxed text-white/70">{content.intro}</p>}

        <ul className="mt-7 space-y-3">
          {content.benefits.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-start gap-3 text-[15px] text-white/80">
              <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-white/10">
                <Icon aria-hidden className="size-4 text-white" />
              </span>
              <span className="pt-0.5">{text}</span>
            </li>
          ))}
        </ul>

        {content.steps && (
          <div className="mt-8 border-t border-white/10 pt-6">
            <p className="mb-4 text-sm font-medium text-white">What happens next</p>
            <Steps steps={content.steps} current={current} tone="dark" />
          </div>
        )}
      </div>
      {content.note ? <div className="text-sm text-white/55">{content.note}</div> : <span />}
    </>
  );
}

/** On phones the side panel is hidden, so the same information folds up below the form. */
export function AsideSummary({ content, current = 0, className }: { content: AsideContent; current?: number; className?: string }) {
  return (
    <details className={cn("group mt-8 rounded-lg border border-brand-hairline bg-brand-canvas-soft text-sm lg:hidden", className)}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-medium text-brand-ink-secondary [&::-webkit-details-marker]:hidden">
        {content.steps ? "What you get, and what happens next" : "What you can do with Riderr"}
        <span aria-hidden className="text-brand-ink-faint transition-transform group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="space-y-5 border-t border-brand-hairline px-4 py-4">
        <ul className="space-y-2.5">
          {content.benefits.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-start gap-2.5 text-brand-ink-muted">
              <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-primary" />
              {text}
            </li>
          ))}
        </ul>
        {content.steps && (
          <div>
            <p className="mb-3 font-medium text-brand-ink-secondary">What happens next</p>
            <Steps steps={content.steps} current={current} tone="light" />
          </div>
        )}
        {content.note && typeof content.note === "string" && <p className="text-[13px] text-brand-ink-faint">{content.note}</p>}
      </div>
    </details>
  );
}

function Steps({ steps, current, tone }: { steps: string[]; current: number; tone: "dark" | "light" }) {
  const dark = tone === "dark";
  return (
    <ol className="space-y-2.5">
      {steps.map((step, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <li key={step} aria-current={now ? "step" : undefined} className="flex items-start gap-3">
            <span
              className={cn(
                "inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                dark && done && "bg-emerald-400/20 text-emerald-300",
                dark && now && "bg-white text-brand-secondary",
                dark && !done && !now && "border border-white/25 text-white/60",
                !dark && done && "bg-emerald-100 text-emerald-700",
                !dark && now && "bg-brand-primary text-white",
                !dark && !done && !now && "border border-brand-hairline text-brand-ink-faint",
              )}
            >
              {done ? <Check aria-hidden className="size-3.5" /> : i + 1}
            </span>
            <span
              className={cn(
                "pt-0.5",
                dark ? (now ? "font-medium text-white" : done ? "text-white/55" : "text-white/70") : now ? "font-medium text-brand-ink" : "text-brand-ink-muted",
              )}
            >
              {step}
              {now && <span className="sr-only"> (you are here)</span>}
              {done && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
