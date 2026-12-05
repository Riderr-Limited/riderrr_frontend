"use client";

// Hosted checkout (Flutterwave: card, bank transfer, OPay, USSD).
// The site sends the customer to the payment page, then /app/payment-done polls
// GET /payments/status/:reference to confirm (the redirect alone isn't trusted).
import { errorMessage } from "./api";
import { apiCode } from "./rider-api";
import { payments } from "./services";

export type CheckoutJob = { deliveryId: string } | { rideId: string } | { errandId: string };

export interface PendingCheckout {
  reference: string;
  kind: "delivery" | "ride" | "errand";
  id: string;
  /** Where to send the customer once paid. */
  returnTo: string;
  startedAt: number;
}

const KEY = "riderr_app_pending_checkout";

/** The backend only honours redirects to riderr.ng, the apps, or localhost; anything else is ignored. */
export function checkoutRedirectUrl(): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const allowed = /^https:\/\/(www\.)?riderr\.ng$/.test(origin) || /^http:\/\/localhost(:\d+)?$/.test(origin);
  return `${allowed ? origin : "https://riderr.ng"}/app/payment-done`;
}

export function readPendingCheckout(): PendingCheckout | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as PendingCheckout) : null;
  } catch {
    return null;
  }
}

export function clearPendingCheckout() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {}
}

/** Thrown when there's nothing to pay; callers refresh instead of showing an error. */
export class AlreadyPaidError extends Error {
  constructor() {
    super("This booking is already paid.");
    this.name = "AlreadyPaidError";
  }
}

function describe(job: CheckoutJob): { kind: PendingCheckout["kind"]; id: string; returnTo: string } {
  if ("deliveryId" in job) return { kind: "delivery", id: job.deliveryId, returnTo: `/app/deliveries/${job.deliveryId}` };
  if ("rideId" in job) return { kind: "ride", id: job.rideId, returnTo: "/app/deliveries" };
  return { kind: "errand", id: job.errandId, returnTo: "/app/deliveries?tab=errands" };
}

/**
 * Opens the checkout page for a booking. Calling it again gives a fresh link for the same payment,
 * so "Pay now" can be offered any time the booking is still unpaid.
 */
export async function startCheckout(job: CheckoutJob, opts: { returnTo?: string } = {}): Promise<void> {
  const meta = describe(job);
  try {
    const res = await payments.checkout(job, checkoutRedirectUrl());
    const pending: PendingCheckout = { reference: res.reference, kind: meta.kind, id: meta.id, returnTo: opts.returnTo ?? meta.returnTo, startedAt: Date.now() };
    try {
      window.localStorage.setItem(KEY, JSON.stringify(pending));
    } catch {}
    window.location.href = res.link;
  } catch (e) {
    const code = apiCode(e);
    if (code === "ALREADY_PAID") throw new AlreadyPaidError();
    if (code === "JOB_CANCELLED") throw new Error(errorMessage(e, "This booking was cancelled. Book again."));
    if (code === "CHECKOUT_UNAVAILABLE") throw new Error("The payment page isn't available right now. Please try again in a moment.");
    throw new Error(errorMessage(e, "We couldn't open the payment page. Please try again."));
  }
}

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  card: "Card",
  bank_transfer: "Bank transfer",
  banktransfer: "Bank transfer",
  opay: "OPay",
  ussd: "USSD",
  checkout: "Not paid yet",
};
