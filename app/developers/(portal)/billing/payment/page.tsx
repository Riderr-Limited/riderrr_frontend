"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import React, { Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { Button, Spinner } from "@/components/app/ui";
import { PayButton, forgetPendingPayment, readPendingPayment } from "@/components/portal/billing";
import { Card, PageHeader } from "@/components/portal/kit";
import { toPortalError } from "@/lib/portal/api";
import { MIN_PAYMENT, billingModeOf, naira } from "@/lib/portal/format";
import { getPayment } from "@/lib/portal/services";
import type { Billing, MerchantPayment } from "@/lib/portal/types";

const POLL_MS = 5000;
const GIVE_UP_MS = 60000;

type State =
  | { kind: "checking" }
  | { kind: "paid"; payment: MerchantPayment; billing: Billing }
  | { kind: "failed"; payment: MerchantPayment }
  | { kind: "waiting"; payment: MerchantPayment | null }
  | { kind: "missing"; message: string };

/** Our references look like RMB-<ms>-<hex>; drop anything Flutterwave may add after them. */
function cleanReference(ref: string | null): string | null {
  if (!ref) return null;
  const m = /RMB-\d+-[0-9A-Fa-f]+/.exec(ref);
  return m ? m[0] : ref.trim() || null;
}

const noSubscribe = () => () => {};

export default function PaymentReturnPage() {
  return (
    <Suspense fallback={null}>
      <PaymentReturn />
    </Suspense>
  );
}

/**
 * Where Flutterwave sends the merchant back. Never trusts ?status= in the URL:
 * asks the backend (which asks Flutterwave) every 5 seconds for up to a minute.
 */
function PaymentReturn() {
  // undefined until the client has rendered (no query string on the server), then "" if there's none.
  // ?tx_ref (Flutterwave adds it), else the checkout this tab just opened (sessionStorage, client only).
  const txRef = cleanReference(useSearchParams()?.get("tx_ref") ?? null);
  const stored = useSyncExternalStore(noSubscribe, () => cleanReference(readPendingPayment()) ?? "", () => undefined);
  const reference = txRef ?? stored;
  const [state, setState] = useState<State>({ kind: "checking" });
  const loop = useRef(0);

  /** Polls until the payment is final or a minute has passed. Only sets state after the first answer. */
  const poll = useCallback(() => {
    if (!reference) return;
    const token = ++loop.current;
    const startedAt = Date.now();
    const tick = async () => {
      let last: MerchantPayment | null = null;
      try {
        const { payment, billing } = await getPayment(reference);
        if (token !== loop.current) return;
        last = payment;
        if (payment.status === "successful") {
          forgetPendingPayment();
          return setState({ kind: "paid", payment, billing });
        }
        if (payment.status === "failed" || payment.status === "expired") {
          forgetPendingPayment();
          return setState({ kind: "failed", payment });
        }
      } catch (e) {
        if (token !== loop.current) return;
        const pe = toPortalError(e);
        if (pe.code === "NOT_FOUND" || pe.status === 404) {
          return setState({ kind: "missing", message: `We couldn't find payment ${reference}.` });
        }
        // Network blips: keep trying until the minute is up.
      }
      if (token !== loop.current) return;
      if (Date.now() - startedAt > GIVE_UP_MS) setState({ kind: "waiting", payment: last });
      else window.setTimeout(tick, POLL_MS);
    };
    void tick();
  }, [reference]);

  useEffect(() => {
    poll();
    const l = loop;
    return () => {
      l.current++; // stop polling when leaving the page
    };
  }, [poll]);

  const shown: State = reference === "" ? { kind: "missing", message: "We couldn't tell which payment you made." } : state;

  return (
    <>
      <PageHeader title="Payment" />
      <Card className="mx-auto max-w-lg p-8 text-center">
        {shown.kind === "checking" && (
          <>
            <Spinner className="mx-auto size-8 text-brand-primary" />
            <h2 className="mt-4 text-lg font-semibold">Checking your payment…</h2>
            <p className="mt-1 text-sm text-brand-ink-muted">This usually takes a few seconds. Please keep this page open.</p>
            {reference && <p className="mt-3 font-mono text-xs text-brand-ink-faint">{reference}</p>}
          </>
        )}

        {shown.kind === "paid" && (
          <>
            <CheckCircle2 aria-hidden className="mx-auto size-10 text-emerald-600" />
            <h2 className="mt-4 text-lg font-semibold" data-testid="payment-paid">
              Payment received
            </h2>
            <p className="mt-1 text-sm text-brand-ink-muted">
              We&apos;ve received your {naira(shown.payment.amount)}.{" "}
              {billingModeOf(shown.billing) === "prepaid" ? (
                <>
                  Your wallet balance is now{" "}
                  <strong className="text-brand-ink">{naira(Math.max(0, shown.billing.balance ?? -shown.billing.owed))}</strong>.
                </>
              ) : shown.billing.owed > 0 ? (
                <>
                  You now owe <strong className="text-brand-ink">{naira(shown.billing.owed)}</strong>.
                </>
              ) : (
                <>You&apos;re all paid up.</>
              )}
            </p>
            <Link href="/developers/billing" className="dash-btn dash-btn-primary mt-6">
              Back to billing
            </Link>
          </>
        )}

        {shown.kind === "failed" && (
          <>
            <XCircle aria-hidden className="mx-auto size-10 text-red-600" />
            <h2 className="mt-4 text-lg font-semibold" data-testid="payment-failed">
              {shown.payment.status === "expired" ? "This payment expired" : "The payment didn't go through"}
            </h2>
            <p className="mt-1 text-sm text-brand-ink-muted">
              {shown.payment.failureReason ?? "No money was taken."} You can try again.
            </p>
            <div className="mt-6 flex justify-center gap-2">
              <Link href="/developers/billing" className="dash-btn dash-btn-secondary">
                Back to billing
              </Link>
              {shown.payment.amount >= MIN_PAYMENT && (
                <PayButton request={{ amount: shown.payment.amount }}>Try again</PayButton>
              )}
            </div>
          </>
        )}

        {shown.kind === "waiting" && (
          <>
            <Clock aria-hidden className="mx-auto size-10 text-amber-500" />
            <h2 className="mt-4 text-lg font-semibold" data-testid="payment-waiting">
              Waiting for confirmation
            </h2>
            <p className="mt-1 text-sm text-brand-ink-muted">
              Flutterwave hasn&apos;t confirmed this payment yet. Bank transfers can take a few minutes. Your balance updates by itself once
              it&apos;s confirmed, so you don&apos;t need to pay again.
            </p>
            <div className="mt-6 flex justify-center gap-2">
              <Link href="/developers/billing" className="dash-btn dash-btn-secondary">
                Back to billing
              </Link>
              <Button
                onClick={() => {
                  setState({ kind: "checking" });
                  poll();
                }}
              >
                Check again
              </Button>
            </div>
            {shown.payment?.checkoutUrl && (
              <p className="mt-4 text-sm">
                Didn&apos;t finish?{" "}
                <a href={shown.payment.checkoutUrl} className="font-medium text-brand-primary hover:underline">
                  Go back to the payment page
                </a>
              </p>
            )}
          </>
        )}

        {shown.kind === "missing" && (
          <>
            <XCircle aria-hidden className="mx-auto size-10 text-brand-ink-faint" />
            <h2 className="mt-4 text-lg font-semibold">{shown.message}</h2>
            <p className="mt-1 text-sm text-brand-ink-muted">Your payments are listed on the billing page.</p>
            <Link href="/developers/billing" className="dash-btn dash-btn-primary mt-6">
              Back to billing
            </Link>
          </>
        )}
      </Card>
    </>
  );
}
