"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button, Spinner } from "@/components/app/ui";
import { naira } from "@/lib/app/format";
import { useQueryParam } from "@/lib/app/hooks";
import { AlreadyPaidError, PAYMENT_METHOD_LABEL, clearPendingCheckout, readPendingCheckout, startCheckout, type PendingCheckout } from "@/lib/app/checkout";
import { payments } from "@/lib/app/services";

const POLL_MS = 4000;
const GIVE_UP_MS = 60000;

type State =
  | { kind: "checking" }
  | { kind: "paid"; amount: number; method?: string }
  | { kind: "failed"; reason?: string }
  | { kind: "pending" }
  | { kind: "mismatch"; message: string }
  | { kind: "unknown" };

/**
 * Where the checkout page sends the customer back. Never trusts the redirect on its own:
 * polls GET /payments/status/:reference for up to a minute.
 */
export default function PaymentDonePage() {
  const router = useRouter();
  const txRef = useQueryParam("tx_ref");
  const redirectStatus = useQueryParam("status");
  // Read once on the client; the server render has no localStorage and shows the same "checking" screen.
  const [pending] = useState<PendingCheckout | null>(() => (typeof window === "undefined" ? null : readPendingCheckout()));
  const [state, setState] = useState<State>({ kind: "checking" });
  const [retrying, setRetrying] = useState(false);
  // Each polling loop has a token; starting a new loop (or leaving the page) stops the old one.
  const loop = useRef(0);

  // The stored reference is the one the status endpoint knows; tx_ref can carry a retry suffix.
  const reference = pending?.reference ?? txRef?.replace(/-[0-9A-F]{6}$/, "") ?? null;
  const returnTo = pending?.returnTo ?? "/app/deliveries";

  /** Poll every few seconds for up to a minute; a newer loop (or leaving the page) stops this one. */
  const startPolling = useCallback(() => {
    const token = ++loop.current;
    const startedAt = Date.now();
    const tick = async () => {
      if (token !== loop.current) return;
      if (!reference) return setState({ kind: "unknown" });
      try {
        const s = await payments.status(reference);
        if (token !== loop.current) return;
        if (s.status === "successful" || s.status === "paid") {
          clearPendingCheckout();
          setState({ kind: "paid", amount: s.amount, method: s.paymentMethod });
          return;
        }
        if (s.status === "failed") return setState({ kind: "failed", reason: s.failureReason });
        // Paid less than the fare: Riderr's team follows up; paying again would charge twice.
        if (s.code === "AMOUNT_MISMATCH") return setState({ kind: "mismatch", message: s.message || "The amount we received doesn't match the fare. Our team will contact you." });
      } catch {
        // keep polling through network blips
      }
      if (token !== loop.current) return;
      if (Date.now() - startedAt > GIVE_UP_MS) setState({ kind: "pending" });
      else window.setTimeout(tick, POLL_MS);
    };
    tick();
  }, [reference]);

  useEffect(
    () => () => {
      loop.current++; // stop polling when leaving the page
    },
    [],
  );

  useEffect(() => {
    if (pending === null && !txRef) {
      // Nothing to look up (opened directly, or from another browser).
      const t = window.setTimeout(() => setState({ kind: "unknown" }), 300);
      return () => window.clearTimeout(t);
    }
    startPolling();
  }, [pending, txRef, startPolling]);

  // Paid: go back to the booking.
  useEffect(() => {
    if (state.kind !== "paid") return;
    toast.success("Payment received. We're finding you a rider.");
    const t = window.setTimeout(() => router.replace(returnTo), 1800);
    return () => window.clearTimeout(t);
  }, [state.kind, returnTo, router]);

  const payAgain = async () => {
    if (!pending) return router.push(returnTo);
    setRetrying(true);
    try {
      const job = pending.kind === "delivery" ? { deliveryId: pending.id } : pending.kind === "ride" ? { rideId: pending.id } : { errandId: pending.id };
      await startCheckout(job, { returnTo: pending.returnTo });
    } catch (e) {
      if (e instanceof AlreadyPaidError) {
        clearPendingCheckout();
        router.replace(returnTo);
        return;
      }
      toast.error(e instanceof Error ? e.message : "We couldn't open the payment page.");
      setRetrying(false);
    }
  };

  const checkAgain = () => {
    setState({ kind: "checking" });
    startPolling();
  };

  return (
    <div className="mx-auto max-w-sm py-10 text-center">
      {state.kind === "checking" && (
        <>
          <Spinner className="mx-auto size-7 text-brand-primary" />
          <h1 className="mt-4 text-lg font-semibold">Confirming your payment</h1>
          <p className="mt-1 text-sm text-brand-ink-muted">
            {redirectStatus === "cancelled" ? "Checking whether anything went through…" : "This usually takes a few seconds."}
          </p>
        </>
      )}

      {state.kind === "paid" && (
        <>
          <CheckCircle2 aria-hidden className="mx-auto size-9 text-emerald-600" />
          <h1 className="mt-4 text-lg font-semibold">Payment received</h1>
          <p className="mt-1 text-sm text-brand-ink-muted">
            {naira(state.amount)}
            {state.method ? ` by ${PAYMENT_METHOD_LABEL[state.method] ?? state.method}` : ""}. Taking you back…
          </p>
          <Link href={returnTo} className="dash-btn dash-btn-primary mt-6">
            Continue
          </Link>
        </>
      )}

      {state.kind === "failed" && (
        <>
          <XCircle aria-hidden className="mx-auto size-9 text-red-600" />
          <h1 className="mt-4 text-lg font-semibold">Payment didn&apos;t go through</h1>
          <p className="mt-1 text-sm text-brand-ink-muted">{state.reason || "Nothing was charged. You can try again with any method."}</p>
          <div className="mt-6 flex flex-col gap-2">
            <Button onClick={payAgain} loading={retrying}>
              Try again
            </Button>
            <Link href={returnTo} className="dash-btn dash-btn-secondary">
              Back to my booking
            </Link>
          </div>
        </>
      )}

      {state.kind === "pending" && (
        <>
          <Clock aria-hidden className="mx-auto size-9 text-amber-600" />
          <h1 className="mt-4 text-lg font-semibold">Still waiting for confirmation</h1>
          <p className="mt-1 text-sm text-brand-ink-muted">
            {redirectStatus === "cancelled"
              ? "It looks like the payment page was closed before paying."
              : "Bank transfers and USSD can take a few minutes. We'll start finding a rider as soon as it arrives."}
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Button onClick={checkAgain}>Check again</Button>
            <Button variant="secondary" onClick={payAgain} loading={retrying}>
              Open the payment page again
            </Button>
            <Link href={returnTo} className="text-sm text-brand-ink-muted hover:text-brand-ink">
              Back to my booking
            </Link>
          </div>
        </>
      )}

      {state.kind === "mismatch" && (
        <>
          <XCircle aria-hidden className="mx-auto size-9 text-amber-600" />
          <h1 className="mt-4 text-lg font-semibold">The amount didn&apos;t match</h1>
          <p className="mt-1 text-sm text-brand-ink-muted">{state.message}</p>
          <div className="mt-6 flex flex-col gap-2">
            <Link href="/app/support/chat" className="dash-btn dash-btn-primary">
              Contact support
            </Link>
            <Link href={returnTo} className="dash-btn dash-btn-secondary">
              Back to my booking
            </Link>
          </div>
        </>
      )}

      {state.kind === "unknown" && (
        <>
          <Clock aria-hidden className="mx-auto size-9 text-brand-ink-faint" />
          <h1 className="mt-4 text-lg font-semibold">We couldn&apos;t find that payment</h1>
          <p className="mt-1 text-sm text-brand-ink-muted">Open your booking to see whether it&apos;s paid.</p>
          <Link href="/app/deliveries" className="dash-btn dash-btn-primary mt-6">
            My bookings
          </Link>
        </>
      )}
    </div>
  );
}
