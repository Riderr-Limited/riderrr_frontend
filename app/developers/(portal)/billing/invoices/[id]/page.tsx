"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import React from "react";
import { ArrowLeft, Printer } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, Notice, PageLoader, StatusBadge } from "@/components/app/ui";
import { PayButton } from "@/components/portal/billing";
import { Card, TableWrap, td, th } from "@/components/portal/kit";
import { usePortalAccount } from "@/lib/portal/account";
import { INVOICE_STATUS, LEDGER_TYPE, MAX_PAYMENT, invoicePeriod, lagosDate, naira } from "@/lib/portal/format";
import { useLoad } from "@/lib/portal/hooks";
import { getInvoice } from "@/lib/portal/services";

export default function InvoicePage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const { account } = usePortalAccount();
  const invoice = useLoad(() => getInvoice(id), [id]);
  const inv = invoice.data;

  if (invoice.loading && !inv) return <PageLoader label="Loading invoice" />;

  if (!inv) {
    return (
      <>
        <BackLink />
        <Notice tone="danger">
          {invoice.errorCode === "INVOICE_NOT_FOUND" || invoice.errorCode === "INVALID_ID" ? "We couldn't find this invoice." : invoice.error}{" "}
          <button type="button" className="font-medium underline" onClick={() => invoice.reload()}>
            Retry
          </button>
        </Notice>
      </>
    );
  }

  const s = INVOICE_STATUS[inv.status] ?? { label: inv.status, tone: "neutral" as const };

  return (
    <>
      <BackLink />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-mono text-xl font-semibold tracking-tight" data-testid="invoice-number">
              {inv.number}
            </h1>
            <StatusBadge tone={s.tone}>{s.label}</StatusBadge>
          </div>
          <p className="mt-1 text-sm text-brand-ink-muted">Riderr deliveries, {invoicePeriod(inv)}</p>
        </div>
        <div className="flex gap-2 print:hidden">
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer aria-hidden className="size-4" />
            Print
          </Button>
          {inv.amountDue > 0 && (
            <PayButton request={{ invoiceId: inv.id }} onError={() => invoice.reload()} data-testid="pay-invoice">
              Pay {naira(Math.min(inv.amountDue, MAX_PAYMENT))}
            </PayButton>
          )}
        </div>
      </div>

      {inv.amountDue > MAX_PAYMENT && (
        <Notice tone="info" className="mb-6 print:hidden">
          Paid in parts of up to {naira(MAX_PAYMENT)}: pay again until nothing is due. You can also pay by bank transfer and tell Riderr.
        </Notice>
      )}

      {inv.status === "overdue" && (
        <Notice tone="danger" className="mb-6 print:hidden">
          This invoice was due on {lagosDate(inv.dueDate)}. New deliveries are paused until it&apos;s paid.
        </Notice>
      )}

      <Card className="mb-6">
        {/* Shown on paper only: who the invoice is from and for. */}
        <div className="mb-5 hidden items-start justify-between gap-6 border-b border-brand-hairline pb-5 print:flex">
          <div className="flex items-center gap-2">
            <Image src="/icons/icon-96.png" alt="" width={28} height={28} className="rounded-md" />
            <span className="text-base font-semibold">Riderr</span>
          </div>
          {account && (
            <div className="text-right text-sm">
              <p className="font-medium">{account.businessName}</p>
              {account.businessAddress && <p className="text-brand-ink-muted">{account.businessAddress}</p>}
              <p className="text-brand-ink-muted">{account.contactEmail}</p>
            </div>
          )}
        </div>
        <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <Field label="Issued">{lagosDate(inv.issuedAt)}</Field>
          <Field label="Due">
            <span className={cn(inv.status === "overdue" && "font-medium text-red-700")}>{lagosDate(inv.dueDate)}</span>
          </Field>
          <Field label="Deliveries">{inv.totals.deliveries}</Field>
          <Field label={inv.status === "paid" ? "Paid on" : "Due now"}>
            {inv.status === "paid" ? lagosDate(inv.paidAt) || "—" : <strong data-testid="invoice-due">{naira(inv.amountDue)}</strong>}
          </Field>
        </dl>
      </Card>

      <h2 className="mb-3 text-sm font-semibold">Charges</h2>
      <TableWrap>
        <table className="w-full min-w-[640px] border-collapse" data-testid="invoice-charges">
          <thead className="border-b border-brand-hairline bg-brand-canvas-soft/60">
            <tr>
              <th className={th}>Date</th>
              <th className={th}>Order ref</th>
              <th className={th}>Description</th>
              <th className={cn(th, "text-right")}>Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-hairline">
            {inv.charges.length === 0 && (
              <tr>
                <td className={cn(td, "text-center text-brand-ink-muted")} colSpan={4}>
                  No charges on this invoice.
                </td>
              </tr>
            )}
            {inv.charges.map((c) => (
              <tr key={c.id}>
                <td className={cn(td, "whitespace-nowrap text-brand-ink-muted")}>{lagosDate(c.createdAt)}</td>
                <td className={cn(td, "font-mono text-xs")}>{c.merchantOrderRef ?? "—"}</td>
                <td className={td}>
                  <span className="block">{c.description}</span>
                  <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-brand-ink-muted">
                    {c.type !== "delivery_fee" && <span>{LEDGER_TYPE[c.type]?.label ?? c.type}</span>}
                    {c.note && <span>{c.note}</span>}
                    {c.deliveryId && (
                      <Link href={`/developers/deliveries/${c.deliveryId}?mode=live`} className="text-brand-primary hover:underline print:hidden">
                        View delivery
                      </Link>
                    )}
                  </span>
                </td>
                <td className={cn(td, "text-right font-medium whitespace-nowrap tabular-nums", c.amount < 0 && "text-emerald-700")}>
                  {c.amount < 0 ? `−${naira(Math.abs(c.amount))}` : naira(c.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>

      <div className="mt-4 ml-auto max-w-xs text-sm">
        <dl className="space-y-1.5">
          <Line label={`Delivery fees (${inv.totals.deliveries})`} value={inv.totals.deliveryFees} />
          {inv.totals.cancellationFees !== 0 && <Line label="Cancellation fees" value={inv.totals.cancellationFees} />}
          {inv.totals.adjustments !== 0 && <Line label="Adjustments" value={inv.totals.adjustments} />}
          <div className="flex justify-between gap-3 border-t border-brand-hairline pt-1.5 font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">{naira(inv.total)}</dd>
          </div>
          {inv.amountPaid > 0 && <Line label="Paid" value={-inv.amountPaid} />}
          <div className="flex justify-between gap-3 border-t border-brand-hairline pt-1.5 text-base font-semibold">
            <dt>Amount due</dt>
            <dd className="tabular-nums">{naira(inv.amountDue)}</dd>
          </div>
        </dl>
      </div>
    </>
  );
}

function BackLink() {
  return (
    <Link
      href="/developers/billing"
      className="mb-4 inline-flex items-center gap-1.5 text-sm text-brand-ink-muted hover:text-brand-ink print:hidden"
    >
      <ArrowLeft aria-hidden className="size-4" />
      Billing
    </Link>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-brand-ink-muted">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}

function Line({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-brand-ink-muted">{label}</dt>
      <dd className="tabular-nums">{value < 0 ? `−${naira(Math.abs(value))}` : naira(value)}</dd>
    </div>
  );
}
