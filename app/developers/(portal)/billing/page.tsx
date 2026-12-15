"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import React, { Suspense, useEffect, useState } from "react";
import { CreditCard, ExternalLink, Info, Lock, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ListState } from "@/components/app/ListState";
import { Button, Notice, StatusBadge } from "@/components/app/ui";
import { BillingChoice, PayButton, TopUpDialog } from "@/components/portal/billing";
import { Card, PageHeader, Pager, TableWrap, td, th } from "@/components/portal/kit";
import { usePortalAccount } from "@/lib/portal/account";
import { toPortalError } from "@/lib/portal/api";
import {
  INVOICE_STATUS,
  LEDGER_TYPE,
  MAX_PAYMENT,
  MIN_PAYMENT,
  PAYMENT_STATUS,
  billingModeOf,
  formatDate,
  formatDateTime,
  invoicePeriod,
  lagosDate,
  naira,
  prepaidAvailable,
  typicalFee,
} from "@/lib/portal/format";
import { useLoad } from "@/lib/portal/hooks";
import { getBilling, getBillingSettings, getRates, listInvoices, listLedger, listPayments, saveBillingSettings } from "@/lib/portal/services";
import type { Billing, BillingMode, BillingPeriod, InvoiceStatus, LedgerType } from "@/lib/portal/types";

/** Flutterwave's default return page is /billing: hand ?tx_ref to the payment page. */
function ReturnFromCheckout() {
  const router = useRouter();
  const txRef = useSearchParams()?.get("tx_ref");
  useEffect(() => {
    if (txRef) router.replace(`/developers/billing/payment?tx_ref=${encodeURIComponent(txRef)}`);
  }, [txRef, router]);
  return null;
}

export default function BillingPage() {
  const { account, reload: reloadAccount } = usePortalAccount();
  const billing = useLoad(() => getBilling(), []);
  const rates = useLoad(() => getRates(), []);
  const b = billing.data;
  const mode = b ? billingModeOf(b) : (account?.billingMode ?? null);

  return (
    <>
      <Suspense fallback={null}>
        <ReturnFromCheckout />
      </Suspense>
      <PageHeader
        title="Billing"
        description={
          mode === "postpaid"
            ? "Riderr Postpaid: send deliveries now and pay Riderr's fees on an invoice at the end of each billing period."
            : mode === "prepaid"
              ? "Riderr Prepaid: top up your wallet, and each live delivery's fee is taken from it once it's delivered."
              : "What you pay Riderr for live deliveries."
        }
      />

      {!account?.liveEnabled && (
        <Notice tone="info" className="mb-6">
          Billing starts once Riderr approves your business and you send live deliveries. Test deliveries are never charged.
        </Notice>
      )}

      {billing.error && !b && (
        <Notice tone="danger" className="mb-6">
          {billing.error}{" "}
          <button type="button" className="font-medium underline" onClick={() => billing.reload()}>
            Retry
          </button>
        </Notice>
      )}

      {!b && !billing.error && (
        <div className="mb-8 grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Card key={i}>
              <div className="dash-skeleton h-3 w-24" />
              <div className="dash-skeleton mt-3 h-9 w-32" />
            </Card>
          ))}
        </div>
      )}

      {b && (mode === "postpaid" ? <Postpaid b={b} /> : <Prepaid b={b} minimumFare={rates.data?.minimumFare} />)}

      <HowYouPay
        onChanged={() => {
          billing.reload();
          reloadAccount();
        }}
      />

      {b && (
        <Card className="mb-10">
          <h2 className="mb-3 text-sm font-semibold">All-time totals</h2>
          <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            <Total label={`Delivery fees (${b.totals.deliveriesCharged})`} value={b.totals.deliveryFees} />
            <Total label="Cancellation fees" value={b.totals.cancellationFees} />
            <Total label="Paid to Riderr" value={b.totals.settled} />
            <Total label="Adjustments" value={b.totals.adjustments} signed />
          </dl>
        </Card>
      )}

      {mode === "postpaid" && <Invoices />}
      <Payments />
      <Statement />
    </>
  );
}

/* ----------------------------- How you pay ----------------------------- */

function HowYouPay({ onChanged }: { onChanged: () => void }) {
  const settings = useLoad(() => getBillingSettings(), []);
  const saved = settings.data;
  // Unsaved choice; null until the merchant changes something.
  const [draft, setDraft] = useState<{ mode: BillingMode; period: BillingPeriod } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; owed?: number } | null>(null);

  if (!saved) {
    return settings.error ? (
      <Notice tone="danger" className="mb-6">
        {settings.error}{" "}
        <button type="button" className="font-medium underline" onClick={() => settings.reload()}>
          Retry
        </button>
      </Notice>
    ) : (
      <Card className="mb-6">
        <div className="dash-skeleton h-24" />
      </Card>
    );
  }

  const mode = draft?.mode ?? saved.billingMode;
  const period = draft?.period ?? saved.billingPeriod;
  const changed = mode !== saved.billingMode || (mode === "postpaid" && period !== saved.billingPeriod);
  const locked = saved.billingLocked;

  const choose = (next: { mode: BillingMode; period: BillingPeriod }) => {
    setDraft(next);
    setError(null);
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const body =
        mode !== saved.billingMode
          ? { billingMode: mode, ...(mode === "postpaid" ? { billingPeriod: period } : {}) }
          : { billingPeriod: period };
      const { data, message } = await saveBillingSettings(body);
      settings.setData({
        billingMode: data.billingMode,
        billingPeriod: data.billingPeriod,
        paymentTermsDays: data.paymentTermsDays,
        creditLimit: data.creditLimit,
        billingLocked: data.billingLocked,
      });
      setDraft(null);
      toast.success(message ?? "Billing settings saved");
      onChanged();
    } catch (e) {
      const pe = toPortalError(e);
      if (pe.code === "BALANCE_OUTSTANDING") {
        const owed = Number(pe.data?.owed);
        setError({ message: pe.message, owed: Number.isFinite(owed) ? owed : undefined });
      } else if (pe.code === "BILLING_LOCKED") {
        setError({ message: pe.message });
        setDraft(null);
        settings.reload();
      } else {
        setError({ message: pe.message });
      }
    } finally {
      setBusy(false);
    }
  };

  const periodWord = period === "weekly" ? "week" : "month";

  return (
    <Card className="mb-6">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">How you pay</h2>
          <p className="mt-0.5 text-sm text-brand-ink-muted">
            {locked ? "Set by Riderr. Contact Riderr to change it." : "Choose how you pay Riderr. You can change it at any time."}
          </p>
        </div>
        {locked && (
          <span className="inline-flex shrink-0 items-center gap-1 text-xs text-brand-ink-muted" data-testid="billing-locked">
            <Lock aria-hidden className="size-3.5" />
            Set by Riderr
          </span>
        )}
      </div>

      <BillingChoice
        mode={mode}
        period={period}
        disabled={locked || busy}
        onMode={(m) => choose({ mode: m, period })}
        onPeriod={(p) => choose({ mode, period: p })}
      />

      {mode === "postpaid" && (
        <p className="mt-3 text-sm text-brand-ink-muted">
          Invoices are due {saved.paymentTermsDays === 0 ? "when they're issued" : `${saved.paymentTermsDays} days after they're issued`}
          {saved.creditLimit > 0 ? `, with a credit limit of ${naira(saved.creditLimit)}` : ""}. Riderr sets the payment terms and credit
          limit. An overdue invoice pauses new live deliveries until it&apos;s paid.
        </p>
      )}

      {changed && (
        <Notice tone="info" className="mt-4">
          {mode === "postpaid"
            ? `From the moment you save, your live deliveries are invoiced at the end of each ${periodWord}. Any wallet balance you have left is used against your first charges.`
            : mode !== saved.billingMode
              ? "You'll need money in your wallet before you send live deliveries. You can switch back to prepaid only once nothing is owed."
              : `Your invoices will be issued each ${periodWord}.`}
        </Notice>
      )}

      {error && (
        <Notice tone="danger" className="mt-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span data-testid="billing-settings-error">{error.message}</span>
            {error.owed !== undefined && error.owed >= MIN_PAYMENT && (
              <PayButton request={{}} size="sm" className="shrink-0">
                Pay {naira(error.owed)} now
              </PayButton>
            )}
          </div>
        </Notice>
      )}

      {!locked && changed && (
        <div className="mt-4 flex justify-end gap-2">
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => {
              setDraft(null);
              setError(null);
            }}
          >
            Cancel
          </Button>
          <Button onClick={save} loading={busy} data-testid="save-billing-settings">
            {mode !== saved.billingMode ? `Switch to ${mode}` : "Save"}
          </Button>
        </div>
      )}
    </Card>
  );
}

/* ------------------------------ Prepaid ------------------------------ */

function Prepaid({ b, minimumFare }: { b: Billing; minimumFare?: number }) {
  const [topUp, setTopUp] = useState(false);
  const balance = b.balance ?? -b.owed;
  const available = prepaidAvailable(b);
  const low = available < typicalFee(b, minimumFare);
  // A negative balance (e.g. a cancellation fee after the wallet ran out) has to be covered first.
  const suggested = balance < 0 ? Math.max(MIN_PAYMENT, Math.ceil(-balance / 100) * 100) : null;

  return (
    <>
      {low && (
        <Notice tone={available <= 0 ? "danger" : "warning"} className="mb-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span data-testid="low-balance">
              <strong>{available <= 0 ? "Your wallet is empty." : "Your wallet is running low."}</strong> Top up to keep sending deliveries:
              new live deliveries are refused when there isn&apos;t enough for the fee.
            </span>
            <Button size="sm" onClick={() => setTopUp(true)} className="shrink-0">
              Top up
            </Button>
          </div>
        </Notice>
      )}

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Card>
          <p className="text-xs text-brand-ink-muted">{balance < 0 ? "You owe Riderr" : "Wallet balance"}</p>
          <p className={cn("mt-1 text-3xl font-semibold tabular-nums", balance < 0 && "text-red-700")} data-testid="wallet-balance">
            {naira(Math.abs(balance))}
          </p>
          <Button className="mt-4" onClick={() => setTopUp(true)} data-testid="topup">
            <Plus aria-hidden className="size-4" />
            Top up
          </Button>
        </Card>
        <Card>
          <p className="text-xs text-brand-ink-muted">Available for new deliveries</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums" data-testid="available">
            {naira(Math.max(0, available))}
          </p>
          <p className="mt-2 text-sm text-brand-ink-muted">Your balance, minus the fees set aside for deliveries in progress.</p>
        </Card>
        <Card>
          <p className="text-xs text-brand-ink-muted">In progress</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">{naira(b.inProgress.fees)}</p>
          <p className="mt-2 text-sm text-brand-ink-muted" data-testid="in-progress">
            {b.inProgress.orders > 0
              ? `${naira(b.inProgress.fees)} reserved for ${b.inProgress.orders} ${b.inProgress.orders === 1 ? "delivery" : "deliveries"} in progress. Each fee is taken when delivered; a cancelled delivery frees it again, less any cancellation fee.`
              : "No live deliveries in progress."}
          </p>
        </Card>
      </div>

      {topUp && <TopUpDialog open onClose={() => setTopUp(false)} suggested={suggested} />}
    </>
  );
}

/* ------------------------------ Postpaid ----------------------------- */

function Postpaid({ b }: { b: Billing }) {
  const p = b.postpaid;
  const overdueList = useLoad(() => listInvoices({ status: ["overdue"], limit: 100 }), [p?.overdue ?? 0]);
  const lowCredit = b.creditLimit > 0 && b.creditAvailable !== null && b.creditAvailable <= b.creditLimit * 0.1;
  const overdue = overdueList.data?.items ?? [];
  // One overdue invoice: pay it exactly. Several: pay the overdue total (payments go to the oldest first).
  // Each online payment is at most ₦100,000: a bigger amount is paid in parts.
  const payOverdue =
    overdue.length === 1 ? { invoiceId: overdue[0].id } : { amount: Math.min(MAX_PAYMENT, Math.max(MIN_PAYMENT, Math.ceil(p?.overdue ?? 0))) };
  const overdueInParts = (p?.overdue ?? 0) > MAX_PAYMENT;
  const periodWord = p?.period === "weekly" ? "week" : "month";

  return (
    <>
      {p && p.overdue > 0 && (
        <Notice tone="danger" className="mb-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span data-testid="overdue-banner">
              <strong>Your invoice is overdue.</strong> New deliveries are paused until it&apos;s paid ({naira(p.overdue)} overdue).
              {overdueInParts && <> Paid in parts of up to {naira(MAX_PAYMENT)}.</>}
            </span>
            <PayButton request={payOverdue} size="sm" variant="danger" className="shrink-0" data-testid="pay-overdue">
              {overdueInParts ? `Pay ${naira(MAX_PAYMENT)} now` : "Pay now"}
            </PayButton>
          </div>
        </Notice>
      )}

      {lowCredit && (
        <Notice tone="warning" className="mb-6">
          <strong>You&apos;re close to your credit limit.</strong> New deliveries will be refused once you reach it. Pay your invoices to
          continue.
        </Notice>
      )}

      <div className={cn("mb-6 grid gap-4 md:grid-cols-3", b.creditLimit > 0 && "xl:grid-cols-4")}>
        <Card>
          <p className="text-xs text-brand-ink-muted">This {periodWord} so far</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums" data-testid="current-period">
            {naira(p?.currentPeriod.charges ?? 0)}
          </p>
          <p className="mt-2 text-sm text-brand-ink-muted">
            {p?.currentPeriod.deliveries ?? 0} {p?.currentPeriod.deliveries === 1 ? "delivery" : "deliveries"}.
            {p?.currentPeriod.invoiceOn && <> Invoice on {lagosDate(p.currentPeriod.invoiceOn, false)}.</>}
            {p && <> Due {p.paymentTermsDays === 0 ? "on the day it's issued" : `${p.paymentTermsDays} days after`}.</>}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-brand-ink-muted">Outstanding on invoices</p>
          <p className={cn("mt-1 text-3xl font-semibold tabular-nums", (p?.overdue ?? 0) > 0 && "text-red-700")} data-testid="invoices-due">
            {naira(p?.invoicesDue ?? 0)}
          </p>
          <p className="mt-2 text-sm text-brand-ink-muted">
            {p?.openInvoices ? `${p.openInvoices} open ${p.openInvoices === 1 ? "invoice" : "invoices"}.` : "No open invoices."}
          </p>
          {p && p.invoicesDue >= MIN_PAYMENT && (p.overdue ?? 0) === 0 && (
            <>
              <PayButton request={{ amount: Math.min(MAX_PAYMENT, Math.ceil(p.invoicesDue)) }} variant="secondary" size="sm" className="mt-3">
                <CreditCard aria-hidden className="size-4" />
                {p.invoicesDue > MAX_PAYMENT ? `Pay ${naira(MAX_PAYMENT)}` : "Pay invoices"}
              </PayButton>
              {p.invoicesDue > MAX_PAYMENT && <p className="mt-2 text-xs text-brand-ink-muted">Paid in parts of up to {naira(MAX_PAYMENT)}.</p>}
            </>
          )}
        </Card>
        <Card>
          <p className="text-xs text-brand-ink-muted">{b.owed < 0 ? "Credit in your favour" : "Total unpaid"}</p>
          <p className={cn("mt-1 text-3xl font-semibold tabular-nums", b.owed < 0 && "text-emerald-700")} data-testid="owed">
            {naira(Math.abs(b.owed))}
          </p>
          <p className="mt-2 text-sm text-brand-ink-muted">
            {b.owed < 0 ? "It's used for your next invoices." : "Your invoices plus this period so far."}
            {b.inProgress.orders > 0 && (
              <>
                {" "}
                {b.inProgress.orders} {b.inProgress.orders === 1 ? "delivery" : "deliveries"} in progress ({naira(b.inProgress.fees)}) not
                charged yet.
              </>
            )}
          </p>
          {b.owed >= MIN_PAYMENT && (
            <PayButton request={{}} variant="ghost" size="sm" className="mt-3 -ml-2" data-testid="pay-all">
              {b.owed > MAX_PAYMENT ? `Pay ${naira(MAX_PAYMENT)} now (in parts)` : "Pay everything now"}
            </PayButton>
          )}
        </Card>
        {b.creditLimit > 0 && (
          <Card>
            <p className="text-xs text-brand-ink-muted">Credit limit</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums">{naira(b.creditLimit)}</p>
            {b.creditAvailable !== null && (
              <>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-brand-canvas-soft" aria-hidden>
                  <div
                    className={cn("h-full rounded-full", lowCredit ? "bg-amber-500" : "bg-brand-primary")}
                    style={{ width: `${Math.min(100, Math.max(0, ((b.creditLimit - b.creditAvailable) / b.creditLimit) * 100))}%` }}
                  />
                </div>
                <p className="mt-2 text-sm text-brand-ink-muted">{naira(b.creditAvailable)} available for new deliveries.</p>
              </>
            )}
          </Card>
        )}
      </div>
    </>
  );
}

const INVOICE_FILTERS: { value: "" | InvoiceStatus; label: string }[] = [
  { value: "", label: "All" },
  { value: "open", label: "Open" },
  { value: "overdue", label: "Overdue" },
  { value: "paid", label: "Paid" },
];

function Invoices() {
  const [status, setStatus] = useState<"" | InvoiceStatus>("");
  const [page, setPage] = useState(1);
  const invoices = useLoad(() => listInvoices({ status: status ? [status] : [], page, limit: 10 }), [status, page]);

  return (
    <section className="mb-10" aria-labelledby="invoices-title">
      <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 id="invoices-title" className="text-base font-semibold">
            Invoices
          </h2>
          <p className="text-sm text-brand-ink-muted">Issued automatically after each billing period. Payments clear the oldest first.</p>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter invoices">
          {INVOICE_FILTERS.map((f) => (
            <button
              key={f.value || "all"}
              type="button"
              aria-pressed={status === f.value}
              onClick={() => {
                setStatus(f.value);
                setPage(1);
              }}
              className={cn(
                "h-8 rounded-full border px-3 text-[13px] transition-colors",
                status === f.value
                  ? "border-brand-primary bg-brand-primary/10 font-medium text-brand-primary-active"
                  : "border-brand-hairline text-brand-ink-muted hover:bg-brand-canvas-soft",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <ListState
        loading={invoices.loading && !invoices.data}
        error={invoices.error}
        onRetry={() => invoices.reload()}
        empty={!invoices.data?.items.length}
        emptyTitle={status ? `No ${INVOICE_STATUS[status].label.toLowerCase()} invoices` : "No invoices yet"}
        emptyBody={status ? undefined : "Your first invoice is issued after the end of your billing period."}
      >
        <TableWrap>
          <table className="w-full min-w-[860px] border-collapse" data-testid="invoices">
            <thead className="border-b border-brand-hairline bg-brand-canvas-soft/60">
              <tr>
                <th className={th}>Number</th>
                <th className={th}>Period</th>
                <th className={th}>Issued</th>
                <th className={th}>Due</th>
                <th className={cn(th, "text-right")}>Total</th>
                <th className={cn(th, "text-right")}>Paid</th>
                <th className={cn(th, "text-right")}>Due now</th>
                <th className={th}>Status</th>
                <th className={th}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-hairline">
              {invoices.data?.items.map((inv) => {
                const s = INVOICE_STATUS[inv.status] ?? { label: inv.status, tone: "neutral" as const };
                return (
                  <tr key={inv.id}>
                    <td className={td}>
                      <Link href={`/developers/billing/invoices/${inv.id}`} className="font-mono text-xs font-medium text-brand-primary hover:underline">
                        {inv.number}
                      </Link>
                    </td>
                    <td className={cn(td, "whitespace-nowrap")}>{invoicePeriod(inv)}</td>
                    <td className={cn(td, "whitespace-nowrap text-brand-ink-muted")}>{lagosDate(inv.issuedAt)}</td>
                    <td className={cn(td, "whitespace-nowrap", inv.status === "overdue" ? "font-medium text-red-700" : "text-brand-ink-muted")}>
                      {lagosDate(inv.dueDate)}
                    </td>
                    <td className={cn(td, "text-right tabular-nums")}>{naira(inv.total)}</td>
                    <td className={cn(td, "text-right tabular-nums text-brand-ink-muted")}>{naira(inv.amountPaid)}</td>
                    <td className={cn(td, "text-right font-medium tabular-nums")}>{naira(inv.amountDue)}</td>
                    <td className={td}>
                      <StatusBadge tone={s.tone}>{s.label}</StatusBadge>
                    </td>
                    <td className={cn(td, "text-right")}>
                      {inv.amountDue > MAX_PAYMENT && (
                        <span className="mb-1 block text-[11px] whitespace-nowrap text-brand-ink-muted">In parts of {naira(MAX_PAYMENT)}</span>
                      )}
                      {inv.amountDue > 0 && (
                        <PayButton
                          request={{ invoiceId: inv.id }}
                          size="sm"
                          variant={inv.status === "overdue" ? "primary" : "secondary"}
                          onError={() => invoices.reload()}
                        >
                          Pay
                        </PayButton>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableWrap>
        <Pager pagination={invoices.data?.pagination} onPage={setPage} />
      </ListState>
    </section>
  );
}

/* --------------------------- Online payments -------------------------- */

function Payments() {
  const [page, setPage] = useState(1);
  const payments = useLoad(() => listPayments({ page, limit: 5 }), [page]);
  if (!payments.loading && !payments.error && !payments.data?.items.length) return null;

  return (
    <section className="mb-10" aria-labelledby="payments-title">
      <div className="mb-3">
        <h2 id="payments-title" className="text-base font-semibold">
          Online payments
        </h2>
        <p className="text-sm text-brand-ink-muted">Payments you started here. A confirmed payment shows on the statement too.</p>
      </div>
      <ListState loading={payments.loading && !payments.data} error={payments.error} onRetry={() => payments.reload()} empty={false} emptyTitle="">
        <TableWrap>
          <table className="w-full min-w-[640px] border-collapse" data-testid="payments">
            <thead className="border-b border-brand-hairline bg-brand-canvas-soft/60">
              <tr>
                <th className={th}>Date</th>
                <th className={th}>Reference</th>
                <th className={cn(th, "text-right")}>Amount</th>
                <th className={th}>Status</th>
                <th className={th}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-hairline">
              {payments.data?.items.map((p) => {
                const s = PAYMENT_STATUS[p.status] ?? { label: p.status, tone: "neutral" as const };
                return (
                  <tr key={p.id}>
                    <td className={cn(td, "whitespace-nowrap text-brand-ink-muted")}>{formatDateTime(p.createdAt)}</td>
                    <td className={td}>
                      <span className="font-mono text-xs">{p.reference}</span>
                      {(p.failureReason || p.channel) && (
                        <span className="mt-0.5 block text-xs text-brand-ink-muted">{p.failureReason ?? `Paid by ${p.channel}`}</span>
                      )}
                    </td>
                    <td className={cn(td, "text-right font-medium tabular-nums")}>{naira(p.amount)}</td>
                    <td className={td}>
                      <StatusBadge tone={s.tone}>{s.label}</StatusBadge>
                    </td>
                    <td className={cn(td, "text-right whitespace-nowrap")}>
                      {p.status === "pending" && (
                        <span className="inline-flex gap-3 text-[13px] font-medium">
                          <Link href={`/developers/billing/payment?tx_ref=${encodeURIComponent(p.reference)}`} className="text-brand-primary hover:underline">
                            Check
                          </Link>
                          {p.checkoutUrl && (
                            <a href={p.checkoutUrl} className="inline-flex items-center gap-1 text-brand-primary hover:underline">
                              Finish paying
                              <ExternalLink aria-hidden className="size-3" />
                            </a>
                          )}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableWrap>
        <Pager pagination={payments.data?.pagination} onPage={setPage} />
      </ListState>
    </section>
  );
}

/* ------------------------------ Statement ----------------------------- */

function Statement() {
  const [types, setTypes] = useState<LedgerType[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const ledger = useLoad(() => listLedger({ type: types, from, to, page, limit: 25 }), [types.join(","), from, to, page]);
  const filtered = types.length > 0 || !!from || !!to;

  return (
    <section aria-labelledby="statement-title">
      <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 id="statement-title" className="text-base font-semibold">
            Statement
          </h2>
          <p className="text-sm text-brand-ink-muted">Every charge and payment, newest first.</p>
        </div>
        <div className="flex gap-2">
          <label>
            <span className="dash-label">From</span>
            <input
              type="date"
              className="dash-input"
              value={from}
              max={to || undefined}
              onChange={(e) => {
                setFrom(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label>
            <span className="dash-label">To</span>
            <input
              type="date"
              className="dash-input"
              value={to}
              min={from || undefined}
              onChange={(e) => {
                setTo(e.target.value);
                setPage(1);
              }}
            />
          </label>
        </div>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by type">
        {(Object.keys(LEDGER_TYPE) as LedgerType[]).map((t) => {
          const on = types.includes(t);
          return (
            <button
              key={t}
              type="button"
              aria-pressed={on}
              onClick={() => {
                setTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
                setPage(1);
              }}
              className={cn(
                "h-8 rounded-full border px-3 text-[13px] transition-colors",
                on
                  ? "border-brand-primary bg-brand-primary/10 font-medium text-brand-primary-active"
                  : "border-brand-hairline text-brand-ink-muted hover:bg-brand-canvas-soft",
              )}
            >
              {LEDGER_TYPE[t].label}
            </button>
          );
        })}
        {filtered && (
          <button
            type="button"
            onClick={() => {
              setTypes([]);
              setFrom("");
              setTo("");
              setPage(1);
            }}
            className="ml-1 inline-flex h-8 items-center gap-1 px-2 text-[13px] font-medium text-brand-primary hover:underline"
          >
            <X aria-hidden className="size-3.5" />
            Clear filters
          </button>
        )}
      </div>

      <ListState
        loading={ledger.loading && !ledger.data}
        error={ledger.error}
        onRetry={() => ledger.reload()}
        empty={!ledger.data?.items.length}
        emptyTitle={filtered ? "Nothing matches these filters" : "No charges yet"}
        emptyBody={filtered ? undefined : "Delivered live deliveries and payments show up here."}
      >
        <TableWrap>
          <table className="w-full min-w-[720px] border-collapse">
            <thead className="border-b border-brand-hairline bg-brand-canvas-soft/60">
              <tr>
                <th className={th}>Date</th>
                <th className={th}>Description</th>
                <th className={th}>Type</th>
                <th className={cn(th, "text-right")}>Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-hairline">
              {ledger.data?.items.map((e) => {
                const t = LEDGER_TYPE[e.type] ?? { label: e.type, tone: "neutral" as const };
                return (
                  <tr key={e.id}>
                    <td className={cn(td, "whitespace-nowrap text-brand-ink-muted")}>{formatDate(e.createdAt)}</td>
                    <td className={td}>
                      <span className="block">{e.description}</span>
                      <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-brand-ink-muted">
                        {e.deliveryId && (
                          <Link href={`/developers/deliveries/${e.deliveryId}?mode=live`} className="text-brand-primary hover:underline">
                            View delivery
                          </Link>
                        )}
                        {e.paymentReference && <span>Ref {e.paymentReference}</span>}
                        {e.paidAt && <span>Paid {formatDate(e.paidAt)}</span>}
                        {e.note && (
                          <span className="inline-flex items-center gap-1">
                            <Info aria-hidden className="size-3" />
                            {e.note}
                          </span>
                        )}
                      </span>
                    </td>
                    <td className={td}>
                      <StatusBadge tone={t.tone}>{t.label}</StatusBadge>
                    </td>
                    <td className={cn(td, "text-right font-medium whitespace-nowrap tabular-nums", e.amount < 0 && "text-emerald-700")}>
                      {e.amount < 0 ? `−${naira(Math.abs(e.amount))}` : `+${naira(e.amount)}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableWrap>
        <Pager pagination={ledger.data?.pagination} onPage={setPage} />
      </ListState>
    </section>
  );
}

function Total({ label, value, signed }: { label: string; value: number; signed?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-brand-ink-muted">{label}</dt>
      <dd className="mt-0.5 font-semibold tabular-nums">
        {signed && value > 0 ? "+" : signed && value < 0 ? "−" : ""}
        {naira(Math.abs(value))}
      </dd>
    </div>
  );
}
