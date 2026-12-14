"use client";

import Link from "next/link";
import React, { useState } from "react";
import { Info, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ListState } from "@/components/app/ListState";
import { Notice, StatusBadge } from "@/components/app/ui";
import { Card, PageHeader, Pager, TableWrap, td, th } from "@/components/portal/kit";
import { usePortalAccount } from "@/lib/portal/account";
import { LEDGER_TYPE, formatDate, naira } from "@/lib/portal/format";
import { useLoad } from "@/lib/portal/hooks";
import { getBilling, listLedger } from "@/lib/portal/services";
import type { LedgerType } from "@/lib/portal/types";

/** How merchants pay. Set NEXT_PUBLIC_PORTAL_PAYMENT_DETAILS to Riderr's bank details once agreed. */
const PAYMENT_DETAILS = (process.env.NEXT_PUBLIC_PORTAL_PAYMENT_DETAILS ?? "").trim();

export default function BillingPage() {
  const { account } = usePortalAccount();
  const billing = useLoad(() => getBilling(), []);
  const b = billing.data;

  const [types, setTypes] = useState<LedgerType[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const ledger = useLoad(() => listLedger({ type: types, from, to, page, limit: 25 }), [types.join(","), from, to, page]);

  const lowCredit = !!b && b.creditLimit > 0 && b.creditAvailable !== null && b.creditAvailable <= b.creditLimit * 0.1;
  const filtered = types.length > 0 || !!from || !!to;

  return (
    <>
      <PageHeader
        title="Billing"
        description={
          <>
            Your statement for live deliveries. Fees paid by split on your gateway show as a fee and a matching payment, so they don&apos;t add to
            what you owe. Fees Riderr bills you for are paid here.{" "}
            <Link href="/developers/settlement" className="font-medium text-brand-primary hover:underline">
              Settlement
            </Link>
          </>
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

      {lowCredit && (
        <Notice tone="warning" className="mb-6">
          <strong>You&apos;re close to your credit limit.</strong> New deliveries will be refused once you reach your limit. Pay your balance
          to continue.
        </Notice>
      )}

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Card>
          <p className="text-xs text-brand-ink-muted">{b && b.owed < 0 ? "Credit in your favour" : "You owe Riderr"}</p>
          {b ? (
            <p className={cn("mt-1 text-3xl font-semibold tabular-nums", b.owed < 0 && "text-emerald-700")} data-testid="owed">
              {naira(Math.abs(b.owed))}
            </p>
          ) : (
            <div className="dash-skeleton mt-2 h-9 w-32" />
          )}
          {b && b.owed < 0 && (
            <p className="mt-2 text-sm text-brand-ink-muted">
              Riderr pays it back to you, for example the rest of a split-paid fee after a cancellation.
            </p>
          )}
          {account?.allowBilled || (b && b.owed > 0) ? (
            <>
              <p className="mt-2 text-sm text-brand-ink-muted">
                To pay, transfer to Riderr&apos;s account and send us the reference. Riderr records the payment and your balance goes down.
              </p>
              {PAYMENT_DETAILS && <p className="mt-2 text-sm whitespace-pre-line text-brand-ink-secondary">{PAYMENT_DETAILS}</p>}
            </>
          ) : (
            b &&
            b.owed === 0 && (
              <p className="mt-2 text-sm text-brand-ink-muted">Your delivery fees are paid by split at checkout, so there&apos;s nothing to pay here.</p>
            )
          )}
        </Card>
        <Card>
          <p className="text-xs text-brand-ink-muted">In progress</p>
          {b ? (
            <>
              <p className="mt-1 text-3xl font-semibold tabular-nums">{naira(b.inProgress.fees)}</p>
              <p className="mt-2 text-sm text-brand-ink-muted">
                {b.inProgress.orders} live {b.inProgress.orders === 1 ? "delivery" : "deliveries"} not delivered yet. Their fees are charged
                when delivered.
              </p>
            </>
          ) : (
            <div className="dash-skeleton mt-2 h-9 w-32" />
          )}
        </Card>
        <Card>
          <p className="text-xs text-brand-ink-muted">Credit limit</p>
          {b ? (
            <>
              <p className="mt-1 text-3xl font-semibold tabular-nums">{b.creditLimit > 0 ? naira(b.creditLimit) : "No limit"}</p>
              {b.creditLimit > 0 && b.creditAvailable !== null && (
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
            </>
          ) : (
            <div className="dash-skeleton mt-2 h-9 w-32" />
          )}
        </Card>
      </div>

      {b && (
        <Card className="mb-10">
          <h2 className="mb-3 text-sm font-semibold">All-time totals</h2>
          <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            <Total label={`Delivery fees (${b.totals.deliveriesCharged})`} value={b.totals.deliveryFees} />
            <Total label="Cancellation fees" value={b.totals.cancellationFees} />
            <Total label="Paid" value={b.totals.settled} />
            <Total label="Adjustments" value={b.totals.adjustments} signed />
          </dl>
        </Card>
      )}

      <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-base font-semibold">Statement</h2>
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
    </>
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
