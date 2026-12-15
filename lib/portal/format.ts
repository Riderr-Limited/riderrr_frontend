import { naira, type Tone } from "@/lib/app/format";
import type {
  Billing,
  Commission,
  DeliveryStatus,
  EventStatus,
  Invoice,
  InvoiceStatus,
  LedgerType,
  MaskedKey,
  OnboardingStep,
  PaymentStatus,
  WebhookEvent,
} from "./types";

export { naira, formatDate, formatDateTime, timeAgo } from "@/lib/app/format";

export const DELIVERY_STATUSES: DeliveryStatus[] = [
  "searching",
  "assigned",
  "picked_up",
  "delayed",
  "delivered",
  "cancelled",
  "failed",
];

export const DELIVERY_STATUS: Record<DeliveryStatus, { label: string; tone: Tone }> = {
  searching: { label: "Finding a rider", tone: "info" },
  assigned: { label: "Rider assigned", tone: "info" },
  picked_up: { label: "Picked up", tone: "info" },
  delayed: { label: "Delayed", tone: "warning" },
  delivered: { label: "Delivered", tone: "success" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  failed: { label: "Failed", tone: "danger" },
};

export function deliveryStatus(status: string) {
  return DELIVERY_STATUS[status as DeliveryStatus] ?? { label: status.replace(/_/g, " "), tone: "neutral" as Tone };
}

/** Statuses a delivery is still moving through: the detail screen keeps refreshing these. */
export const ACTIVE_STATUSES: DeliveryStatus[] = ["searching", "assigned", "picked_up", "delayed"];

/** Same rule as the backend (services/partner/ledger.service.js cancellationFeeFor). */
export function cancellationFee(status: DeliveryStatus, fee: number | null | undefined): number | null {
  const amount = Number(fee) || 0;
  if (status === "searching") return 0;
  if (status === "assigned") return Math.round(amount * 0.1);
  if (status === "picked_up") return Math.round(amount * 0.2);
  return null; // can't be cancelled
}

export function eventStatus(e: Pick<WebhookEvent, "status" | "attempts" | "nextAttemptAt">): { label: string; tone: Tone } {
  switch (e.status as EventStatus) {
    case "delivered":
      return { label: "Delivered", tone: "success" };
    case "pending":
      return e.attempts > 0 ? { label: "Retrying", tone: "warning" } : { label: "Queued", tone: "neutral" };
    case "sending":
      return { label: "Sending", tone: "info" };
    case "failed":
      return { label: "Failed", tone: "danger" };
    case "no_endpoint":
      return { label: "No URL set", tone: "warning" };
    default:
      return { label: String(e.status), tone: "neutral" };
  }
}

export const EVENT_TYPES = [
  "delivery.assigned",
  "delivery.rider_reassigned",
  "delivery.picked_up",
  "delivery.delayed",
  "delivery.delivered",
  "delivery.cancelled",
  "delivery.failed",
  "ping",
];

export const LEDGER_TYPE: Record<LedgerType, { label: string; tone: Tone }> = {
  delivery_fee: { label: "Delivery fee", tone: "neutral" },
  cancellation_fee: { label: "Cancellation fee", tone: "warning" },
  settlement: { label: "Payment", tone: "success" },
  adjustment: { label: "Adjustment", tone: "info" },
};

export const INVOICE_STATUS: Record<InvoiceStatus, { label: string; tone: Tone }> = {
  open: { label: "Open", tone: "info" },
  overdue: { label: "Overdue", tone: "danger" },
  paid: { label: "Paid", tone: "success" },
};

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: Tone }> = {
  pending: { label: "Not finished", tone: "warning" },
  successful: { label: "Received", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
  expired: { label: "Expired", tone: "neutral" },
};

/** Online payments to Riderr, as the backend allows them. */
export const MIN_PAYMENT = 100;
/** Per online payment; more is paid in parts (or by bank transfer). */
export const MAX_PAYMENT = 100_000;

/** Billing days run in Lagos time. */
export function lagosDate(value?: string | null, withYear = true): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-NG", {
    timeZone: "Africa/Lagos",
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  });
}

/** "1 Nov – 30 Nov 2026": periodEnd is the first moment after the period. */
export function invoicePeriod(inv: Pick<Invoice, "periodStart" | "periodEnd">): string {
  const last = new Date(new Date(inv.periodEnd).getTime() - 1).toISOString();
  return `${lagosDate(inv.periodStart, false)} – ${lagosDate(last)}`;
}

/** Same rule as the backend (services/partner/pricing.service.js commissionFor). */
export function commissionAmount(c: Commission | null | undefined, fee: number): number {
  if (!c || c.type === "none") return 0;
  const v = Number(c.value) || 0;
  return c.type === "fixed" ? v : Math.round((fee * v) / 100);
}

export function describeCommission(c: Commission | null | undefined): string {
  if (!c || c.type === "none" || !c.value) return "None";
  return c.type === "fixed" ? `${naira(c.value)} per delivery` : `${c.value}% of Riderr's fee`;
}

/** Prepaid unless the backend says postpaid (older backends don't say). */
export function billingModeOf(b: Pick<Billing, "mode"> | null | undefined) {
  return b?.mode === "postpaid" ? "postpaid" : "prepaid";
}

/** The sum a prepaid merchant can still spend: `available`, else the balance. */
export function prepaidAvailable(b: Billing): number {
  return b.available ?? b.balance ?? -b.owed;
}

/** A typical fee, for the low-balance warning: the merchant's own average, else a floor. */
export function typicalFee(b: Billing, minimumFare?: number | null): number {
  const avg = b.totals.deliveriesCharged > 0 ? b.totals.deliveryFees / b.totals.deliveriesCharged : 0;
  return Math.max(avg, minimumFare ?? 0, 1000);
}

export const ONBOARDING: Record<OnboardingStep, { title: string; body: string; href?: string; cta?: string }> = {
  verify_email: {
    title: "Verify your email",
    body: "Enter the 6-digit code we emailed you. Keys and webhooks unlock once it's verified.",
    href: "/developers/verify",
    cta: "Verify email",
  },
  add_pickup_location: {
    title: "Add a pickup location",
    body: "The store or warehouse riders collect parcels from.",
    href: "/developers/pickup-locations",
    cta: "Add location",
  },
  create_test_key: {
    title: "Create a test key",
    body: "Build and test your integration for free. Test mode never sends real riders.",
    href: "/developers/keys",
    cta: "Create test key",
  },
  set_test_webhook: {
    title: "Set a test webhook URL",
    body: "Riderr posts delivery updates to it. You get a signing secret once.",
    href: "/developers/webhooks",
    cta: "Set webhook",
  },
  riderr_approval: {
    title: "Riderr approval",
    body: "Nothing to do here: Riderr is reviewing your business and will email you once it's approved. Keep building in test mode.",
  },
  create_live_key: {
    title: "Create your live key",
    body: "Live keys send real riders. Keep it on your server only.",
    href: "/developers/keys",
    cta: "Create live key",
  },
  set_live_webhook: {
    title: "Set your live webhook URL",
    body: "Where live delivery updates are sent.",
    href: "/developers/webhooks",
    cta: "Set live webhook",
  },
};

export function maskedKey(k: MaskedKey) {
  return `${k.prefix}••••${k.last4}`;
}

export const ITEM_TYPES = [
  { value: "parcel", label: "Parcel" },
  { value: "document", label: "Document" },
  { value: "fragile", label: "Fragile" },
  { value: "electronic", label: "Electronic" },
  { value: "perishable", label: "Perishable" },
  { value: "furniture", label: "Furniture" },
] as const;

/** Nigerian phone numbers, as the backend checks them. */
export const NG_PHONE = /^(\+234|234|0)[7-9][0-1]\d{8}$/;

export function cleanPhone(p: string) {
  return p.replace(/[\s\-()]/g, "");
}

export function isHttpsUrl(value: string) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !!u.hostname;
  } catch {
    return false;
  }
}

export function isFullUrl(value: string) {
  try {
    const u = new URL(value);
    return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".");
  } catch {
    return false;
  }
}
