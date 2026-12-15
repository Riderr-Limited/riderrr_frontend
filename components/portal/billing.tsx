"use client";

import React, { useState } from "react";
import { CreditCard } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button, Modal, Notice } from "@/components/app/ui";
import { FormField } from "@/components/portal/kit";
import { toPortalError } from "@/lib/portal/api";
import { MAX_PAYMENT, MIN_PAYMENT, naira } from "@/lib/portal/format";
import { startPayment } from "@/lib/portal/services";
import type { BillingMode, BillingPeriod, PaymentRequest } from "@/lib/portal/types";

/** Where Flutterwave sends the merchant back after checkout. */
export const PAYMENT_RETURN_PATH = "/developers/billing/payment";

/** The reference of the checkout just opened, so the return page can find it even without ?tx_ref. */
const PENDING_KEY = "riderr.portal.pendingPayment";

export function rememberPendingPayment(reference: string) {
  try {
    sessionStorage.setItem(PENDING_KEY, reference);
  } catch {
    /* private mode: the return page falls back to ?tx_ref */
  }
}

export function readPendingPayment(): string | null {
  try {
    return sessionStorage.getItem(PENDING_KEY);
  } catch {
    return null;
  }
}

export function forgetPendingPayment() {
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Opens a Flutterwave checkout and sends the merchant there (same tab).
 * Throws a PortalError when the checkout can't be opened.
 */
export async function payOnline(request: Omit<PaymentRequest, "redirectUrl">) {
  const redirectUrl = `${window.location.origin}${PAYMENT_RETURN_PATH}`;
  let payment;
  try {
    payment = await startPayment({ ...request, redirectUrl });
  } catch (e) {
    const pe = toPortalError(e);
    // The backend only accepts its own DEVELOPER_PORTAL_URL: on another address
    // (a preview deploy), let it use its default return page instead.
    if (pe.code !== "VALIDATION_FAILED" || !/redirectUrl/i.test(pe.message)) throw pe;
    payment = await startPayment(request);
  }
  if (!payment.checkoutUrl) throw new Error("Checkout link missing. Please try again.");
  rememberPendingPayment(payment.reference);
  window.location.assign(payment.checkoutUrl);
  return payment;
}

/** Shows the right words for a failed attempt to open a checkout. */
export function paymentErrorMessage(e: unknown): string {
  const pe = toPortalError(e, "We couldn't open the payment page. Please try again.");
  if (pe.code === "PAYMENT_UNAVAILABLE") return "Online payment isn't available right now. Try again in a few minutes.";
  if (pe.code === "INVOICE_PAID") return "That invoice is already paid.";
  if (pe.code === "INVOICE_NOT_FOUND") return "We couldn't find that invoice.";
  return pe.message;
}

/** A button that pays a fixed request (an invoice, everything owed) in one click. */
export function PayButton({
  request,
  children,
  variant = "primary",
  size,
  className,
  onError,
  "data-testid": testId,
}: {
  request: Omit<PaymentRequest, "redirectUrl">;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  className?: string;
  onError?: () => void;
  "data-testid"?: string;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      loading={busy}
      data-testid={testId}
      onClick={async () => {
        setBusy(true);
        try {
          await payOnline(request);
          // Leaving for the checkout: keep the spinner until the page goes.
        } catch (e) {
          setBusy(false);
          toast.error(paymentErrorMessage(e));
          onError?.();
        }
      }}
    >
      {children}
    </Button>
  );
}

const PRESETS = [5000, 10000, 20000, 50000];

/** Prepaid top-up (or any amount): pick or type the amount, then go to the checkout. */
export function TopUpDialog({
  open,
  onClose,
  suggested,
  title = "Top up your wallet",
}: {
  open: boolean;
  onClose: () => void;
  /** Prefilled amount, e.g. what's needed for the next delivery. */
  suggested?: number | null;
  title?: string;
}) {
  const [amount, setAmount] = useState(() => (suggested ? String(Math.ceil(suggested)) : ""));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => {
    if (busy) return;
    setError(null);
    onClose();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Math.ceil(Number(amount.replace(/[,\s₦]/g, "")));
    if (!Number.isFinite(n) || n < MIN_PAYMENT || n > MAX_PAYMENT) {
      setError(`Enter an amount from ${naira(MIN_PAYMENT)} to ${naira(MAX_PAYMENT)}.`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await payOnline({ amount: n });
    } catch (err) {
      setBusy(false);
      setError(paymentErrorMessage(err));
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={title}
      description="Pay by card, bank transfer or USSD on Flutterwave. Your balance updates by itself once the payment is confirmed."
      size="sm"
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick amounts">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                setAmount(String(p));
                setError(null);
              }}
              className={cn(
                "h-8 rounded-full border px-3 text-[13px] tabular-nums transition-colors",
                Number(amount) === p
                  ? "border-brand-primary bg-brand-primary/10 font-medium text-brand-primary-active"
                  : "border-brand-hairline text-brand-ink-muted hover:bg-brand-canvas-soft",
              )}
            >
              {naira(p)}
            </button>
          ))}
        </div>
        <FormField label="Amount (₦)" htmlFor="topup-amount" hint={`${naira(MIN_PAYMENT)} to ${naira(MAX_PAYMENT)}`}>
          <input
            id="topup-amount"
            inputMode="numeric"
            type="number"
            min={MIN_PAYMENT}
            max={MAX_PAYMENT}
            className="dash-input"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setError(null);
            }}
            placeholder="20000"
            autoComplete="off"
          />
        </FormField>
        {error && <Notice tone="danger">{error}</Notice>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" loading={busy} data-testid="topup-pay">
            <CreditCard aria-hidden className="size-4" />
            Continue to payment
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/* --------------------------- How you pay ---------------------------- */

const MODE_CHOICES: { value: BillingMode; title: string; body: string }[] = [
  { value: "prepaid", title: "Prepaid", body: "Fund your delivery wallet, and each delivery is deducted automatically." },
  { value: "postpaid", title: "Postpaid", body: "Send deliveries now, and get an invoice every week or month." },
];

/** Prepaid / Postpaid cards, plus Weekly / Monthly for postpaid. Used on sign-up and on Billing. */
export function BillingChoice({
  mode,
  period,
  onMode,
  onPeriod,
  disabled = false,
  idPrefix = "billing",
}: {
  mode: BillingMode;
  period: BillingPeriod;
  onMode: (m: BillingMode) => void;
  onPeriod: (p: BillingPeriod) => void;
  disabled?: boolean;
  idPrefix?: string;
}) {
  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-label="How you pay" className="grid gap-2 sm:grid-cols-2">
        {MODE_CHOICES.map((c) => (
          <button
            key={c.value}
            type="button"
            role="radio"
            aria-checked={mode === c.value}
            disabled={disabled}
            data-testid={`${idPrefix}-${c.value}`}
            onClick={() => onMode(c.value)}
            className={cn(
              "rounded-lg border px-3.5 py-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60",
              mode === c.value ? "border-brand-primary bg-brand-primary/5" : "border-brand-hairline hover:bg-brand-canvas-soft",
            )}
          >
            <span className="flex items-center gap-2 text-sm font-medium text-brand-ink">
              <span
                aria-hidden
                className={cn(
                  "inline-flex size-4 items-center justify-center rounded-full border",
                  mode === c.value ? "border-brand-primary" : "border-brand-hairline",
                )}
              >
                {mode === c.value && <span className="size-2 rounded-full bg-brand-primary" />}
              </span>
              {c.title}
            </span>
            <span className="mt-1 block text-[13px] text-brand-ink-muted">{c.body}</span>
          </button>
        ))}
      </div>
      {mode === "postpaid" && (
        <div role="radiogroup" aria-label="Invoice period" className="flex items-center gap-2 text-sm">
          <span className="text-brand-ink-muted">Invoice me</span>
          {(["weekly", "monthly"] as BillingPeriod[]).map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={period === p}
              disabled={disabled}
              onClick={() => onPeriod(p)}
              className={cn(
                "h-8 rounded-full border px-3 text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                period === p
                  ? "border-brand-primary bg-brand-primary/10 font-medium text-brand-primary-active"
                  : "border-brand-hairline text-brand-ink-muted hover:bg-brand-canvas-soft",
              )}
            >
              {p === "weekly" ? "Weekly" : "Monthly"}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
