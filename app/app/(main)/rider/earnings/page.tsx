"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, ArrowRight, Gift, Landmark, Target } from "lucide-react";
import { PageHeader, Stat, StatStrip } from "@/components/dashboard/primitives";
import { Button, KeyValue, Modal, Notice, Segmented, StatusBadge } from "@/components/app/ui";
import { Panel, ProgressBar } from "@/components/app/rider/kit";
import { errorMessage } from "@/lib/app/api";
import { formatDate, formatDateTime, humanize, naira, type Tone } from "@/lib/app/format";
import { useResource } from "@/lib/app/hooks";
import { apiCode, riderApi, type Dashboard, type EarningsItem, type Pagination } from "@/lib/app/rider-api";

type PeriodKey = "today" | "thisWeek" | "thisMonth";

const PAYOUT: Record<string, { label: string; tone: Tone }> = {
  paid: { label: "Paid to bank", tone: "success" },
  processing: { label: "Being sent", tone: "info" },
  failed: { label: "Payout failed", tone: "danger" },
  awaiting_customer_confirmation: { label: "Awaiting customer", tone: "warning" },
  cash_collected: { label: "Cash collected", tone: "neutral" },
};

export default function EarningsPage() {
  const dash = useResource(riderApi.dashboard, { pollMs: 60000 });
  const [period, setPeriod] = useState<PeriodKey>("today");
  const [goalsOpen, setGoalsOpen] = useState(false);
  const d = dash.data;
  const p = d?.[period];
  const loading = dash.loading && !d;
  const toCompany = d?.paidTo === "company";

  return (
    <>
      <PageHeader title="Earnings" description={toCompany ? "Your jobs are paid to your company." : "In-app job earnings are sent to your bank automatically after each job."}>
        {!toCompany && (
          <Button variant="secondary" size="sm" onClick={() => setGoalsOpen(true)} disabled={!d}>
            <Target aria-hidden className="size-3.5" /> Goals
          </Button>
        )}
      </PageHeader>

      {dash.error && !d && (
        <Notice tone="danger" className="mb-5">
          {dash.error}{" "}
          <button type="button" className="font-medium underline" onClick={() => dash.reload()}>
            Retry
          </button>
        </Notice>
      )}

      {d && d.pending.payoutsFailed > 0 && (
        <Notice tone="danger" className="mb-5">
          {naira(d.pending.payoutsFailed)} from {d.pending.payoutsFailedJobs} job{d.pending.payoutsFailedJobs === 1 ? "" : "s"} couldn&apos;t be sent to your bank. Riderr retries failed
          payouts — check your bank details, or contact support if it continues.
        </Notice>
      )}

      <Segmented
        label="Period"
        value={period}
        onChange={setPeriod}
        className="mb-4"
        options={[
          { value: "today", label: "Today" },
          { value: "thisWeek", label: "This week" },
          { value: "thisMonth", label: "This month" },
        ]}
      />

      <StatStrip className="mb-6 grid-cols-2 lg:grid-cols-4">
        <Stat label="Total earnings" value={naira(p?.totalEarnings)} hint={p && p.bonuses ? `incl. ${naira(p.bonuses)} bonuses` : undefined} loading={loading} />
        <Stat label="Jobs" value={p?.jobs ?? 0} hint={p ? `${p.deliveries ?? 0} deliveries · ${p.rides ?? 0} rides` : undefined} loading={loading} />
        <Stat label="Active hours" value={p ? p.activeHours.toFixed(1) : "0"} hint={p?.earningsPerActiveHour != null ? `${naira(p.earningsPerActiveHour)} / hour` : "–"} loading={loading} />
        <Stat label="Per job" value={p?.earningsPerJob != null ? naira(p.earningsPerJob) : "–"} loading={loading} />
      </StatStrip>

      {d && p && (
        <div className="mb-8 grid gap-4 lg:grid-cols-3">
          <Panel title="Breakdown">
            <div className="divide-y divide-brand-hairline">
              <KeyValue label="Fares">{naira(p.fares)}</KeyValue>
              <KeyValue label="Riderr commission">−{naira(p.commission)}</KeyValue>
              <KeyValue label="Job earnings">{naira(p.jobEarnings)}</KeyValue>
              <KeyValue label="Bonuses">{naira(p.bonuses)}</KeyValue>
              <KeyValue label="Total" strong>
                {naira(p.totalEarnings)}
              </KeyValue>
            </div>
          </Panel>

          <Panel title="Cash and in-app">
            <div className="divide-y divide-brand-hairline">
              <KeyValue label={`Cash collected (${p.cash.jobs})`}>{naira(p.cash.collected)}</KeyValue>
              <KeyValue label={`In-app earned (${p.inApp.jobs})`}>{naira(p.inApp.earned)}</KeyValue>
              <KeyValue label="Paid to bank">{naira(p.inApp.paidToBank)}</KeyValue>
              {p.inApp.beingSent > 0 && <KeyValue label="Being sent">{naira(p.inApp.beingSent)}</KeyValue>}
              {p.inApp.awaitingCustomerConfirmation > 0 && <KeyValue label="Awaiting customer">{naira(p.inApp.awaitingCustomerConfirmation)}</KeyValue>}
              {p.inApp.commissionDeductedFromPayouts > 0 && <KeyValue label="Commission deducted">{naira(p.inApp.commissionDeductedFromPayouts)}</KeyValue>}
            </div>
          </Panel>

          <div className="space-y-4">
            {!toCompany && <GoalsPanel d={d} onEdit={() => setGoalsOpen(true)} />}
            <MoneyLinks d={d} />
          </div>
        </div>
      )}

      {p && p.daily.length > 1 && (
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-semibold">By day</h2>
          <ul className="divide-y divide-brand-hairline overflow-hidden rounded-lg border border-brand-hairline">
            {[...p.daily].reverse().map((day) => (
              <li key={day.date} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <span>
                  <span className="block">{formatDate(day.date)}</span>
                  <span className="block text-[13px] text-brand-ink-muted">
                    {day.jobs} job{day.jobs === 1 ? "" : "s"} · {naira(day.cash)} cash · {naira(day.inApp)} in app
                  </span>
                </span>
                <span className="font-medium tabular-nums">{naira(day.earnings)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <History />

      {goalsOpen && d && <GoalsModal d={d} onClose={() => setGoalsOpen(false)} onSaved={() => dash.reload(true)} />}
    </>
  );
}

function GoalsPanel({ d, onEdit }: { d: Dashboard; onEdit: () => void }) {
  const goals = [
    { key: "Daily goal", g: d.goals?.daily },
    { key: "Weekly goal", g: d.goals?.weekly },
  ].filter((x) => x.g);
  if (!goals.length) {
    return (
      <Panel>
        <p className="text-sm font-medium">Set an earnings goal</p>
        <p className="mt-0.5 text-[13px] text-brand-ink-muted">Track how close you are each day or week.</p>
        <Button variant="secondary" size="sm" className="mt-3" onClick={onEdit}>
          <Target aria-hidden className="size-3.5" /> Set a goal
        </Button>
      </Panel>
    );
  }
  return (
    <Panel title="Goals" action={<button type="button" onClick={onEdit} className="text-[13px] text-brand-primary hover:underline">Edit</button>}>
      <div className="space-y-4">
        {goals.map(({ key, g }) => (
          <div key={key}>
            <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
              <span>{key}</span>
              <span className="tabular-nums text-brand-ink-muted">
                {naira(g!.earned)} / {naira(g!.target)}
              </span>
            </div>
            <ProgressBar percent={g!.percent} tone={g!.reached ? "success" : "primary"} label={key} />
            <p className="mt-1 text-xs text-brand-ink-faint">{g!.reached ? "Goal reached 🎉" : `${naira(g!.remaining)} to go`}</p>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function MoneyLinks({ d }: { d: Dashboard }) {
  return (
    <ul className="divide-y divide-brand-hairline overflow-hidden rounded-lg border border-brand-hairline text-sm">
      {d.commissionOwedNow > 0 && (
        <li>
          <Link href="/app/rider/commission" className="flex items-center gap-3 px-4 py-3 hover:bg-brand-canvas-soft/60">
            <AlertTriangle aria-hidden className="size-4 text-amber-600" />
            <span className="flex-1">Commission owed</span>
            <span className="font-medium tabular-nums">{naira(d.commissionOwedNow)}</span>
            <ArrowRight aria-hidden className="size-4 text-brand-ink-faint" />
          </Link>
        </li>
      )}
      {d.paidTo !== "company" && d.bonuses && (
        <li>
          <Link href="/app/rider/rewards" className="flex items-center gap-3 px-4 py-3 hover:bg-brand-canvas-soft/60">
            <Gift aria-hidden className="size-4 text-brand-primary" />
            <span className="flex-1">Bonus balance</span>
            <span className="font-medium tabular-nums">{naira(d.bonuses.available)}</span>
            <ArrowRight aria-hidden className="size-4 text-brand-ink-faint" />
          </Link>
        </li>
      )}
      {d.paidTo !== "company" && (
        <li>
          <Link href="/app/rider/bank" className="flex items-center gap-3 px-4 py-3 hover:bg-brand-canvas-soft/60">
            <Landmark aria-hidden className="size-4 text-brand-ink-muted" />
            <span className="flex-1">{d.bankAccount ? `${d.bankAccount.bankName} ••${d.bankAccount.accountLast4}` : "Add a bank account"}</span>
            <ArrowRight aria-hidden className="size-4 text-brand-ink-faint" />
          </Link>
        </li>
      )}
      {d.commissionOwedNow <= 0 && (
        <li>
          <Link href="/app/rider/commission" className="flex items-center gap-3 px-4 py-3 text-brand-ink-muted hover:bg-brand-canvas-soft/60">
            <span className="flex-1">Commission on cash jobs</span>
            <ArrowRight aria-hidden className="size-4 text-brand-ink-faint" />
          </Link>
        </li>
      )}
    </ul>
  );
}

function GoalsModal({ d, onClose, onSaved }: { d: Dashboard; onClose: () => void; onSaved: () => void }) {
  const [daily, setDaily] = useState(d.goals?.daily?.target ? String(d.goals.daily.target) : "");
  const [weekly, setWeekly] = useState(d.goals?.weekly?.target ? String(d.goals.weekly.target) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await riderApi.setGoals({ daily: Number(daily || 0), weekly: Number(weekly || 0) });
      toast.success("Goals saved.");
      onSaved();
      onClose();
    } catch (e) {
      setError(apiCode(e) === "INVALID_GOAL" ? errorMessage(e, "Enter goals as whole naira amounts.") : errorMessage(e, "We couldn't save your goals."));
    } finally {
      setBusy(false);
    }
  };

  const field = (id: string, label: string, value: string, set: (v: string) => void) => (
    <div>
      <label htmlFor={id} className="dash-label">
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-brand-ink-muted">₦</span>
        <input id={id} inputMode="numeric" className="dash-input pl-7 tabular-nums" placeholder="No goal" value={value} onChange={(e) => set(e.target.value.replace(/\D/g, ""))} />
      </div>
    </div>
  );

  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title="Earnings goals"
      description="Leave a field empty to remove that goal."
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={save} loading={busy}>
            Save goals
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {field("goal-daily", "Daily goal", daily, setDaily)}
        {field("goal-weekly", "Weekly goal", weekly, setWeekly)}
        {error && <Notice tone="danger">{error}</Notice>}
      </div>
    </Modal>
  );
}

/* -------------------------------- History -------------------------------- */

type Filter = "all" | "delivery" | "ride" | "cash" | "app";

function History() {
  const [filter, setFilter] = useState<Filter>("all");
  const [items, setItems] = useState<EarningsItem[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (page: number) => {
      setLoading(true);
      setError(null);
      try {
        const params = {
          page,
          limit: 20,
          ...(filter === "delivery" || filter === "ride" ? { type: filter } : {}),
          ...(filter === "cash" || filter === "app" ? { method: filter } : {}),
        };
        const res = await riderApi.earningsHistory(params);
        // New jobs can shift pages while the rider scrolls; never show the same job twice.
        setItems((cur) => {
          if (page === 1) return res.items;
          const seen = new Set(cur.map((i) => i.paymentId));
          return [...cur, ...res.items.filter((i) => !seen.has(i.paymentId))];
        });
        setPagination(res.pagination);
      } catch (e) {
        setError(errorMessage(e, "We couldn't load your history."));
      } finally {
        setLoading(false);
      }
    },
    [filter],
  );

  useEffect(() => {
    load(1);
  }, [load]);

  const more = pagination && pagination.page < pagination.pages;

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">Job history</h2>
        <Segmented
          label="Filter history"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All" },
            { value: "delivery", label: "Deliveries" },
            { value: "ride", label: "Rides" },
            { value: "cash", label: "Cash" },
            { value: "app", label: "In app" },
          ]}
        />
      </div>

      {error && !items.length ? (
        <Notice tone="danger">
          {error}{" "}
          <button type="button" className="font-medium underline" onClick={() => load(1)}>
            Retry
          </button>
        </Notice>
      ) : loading && !items.length ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="dash-skeleton h-16 rounded-lg" />
          ))}
        </div>
      ) : !items.length ? (
        <p className="rounded-lg border border-brand-hairline px-4 py-10 text-center text-sm text-brand-ink-muted">No completed jobs yet.</p>
      ) : (
        <>
          <ul className="divide-y divide-brand-hairline overflow-hidden rounded-lg border border-brand-hairline">
            {items.map((it) => {
              const meta = PAYOUT[it.payout?.status] ?? { label: humanize(it.payout?.status), tone: "neutral" as Tone };
              const href = it.type === "ride" ? `/app/rider/rides/${it.jobId}` : `/app/rider/deliveries/${it.jobId}`;
              return (
                <li key={it.paymentId}>
                  <Link href={href} className="flex items-start gap-4 px-4 py-3.5 hover:bg-brand-canvas-soft/60">
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="truncate">
                        {it.from ?? "Pickup"} → {it.to ?? "Drop-off"}
                      </p>
                      <p className="mt-0.5 text-[13px] text-brand-ink-muted">
                        {humanize(it.type)} · {it.method === "cash" ? "Cash" : "In app"} · {formatDateTime(it.date)}
                      </p>
                      <p className="mt-0.5 text-xs text-brand-ink-faint">
                        Fare {naira(it.fare)} · commission {naira(it.commission)}
                        {it.payout?.commissionDeducted ? ` · ${naira(it.payout.commissionDeducted)} cash commission deducted` : ""}
                      </p>
                      {it.payout?.problem && <p className="mt-1 text-xs text-red-700">{it.payout.problem}</p>}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <span className="text-sm font-medium tabular-nums">{naira(it.earnings)}</span>
                      <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
          {more && (
            <Button variant="secondary" block className="mt-3" loading={loading} onClick={() => load((pagination?.page ?? 1) + 1)}>
              Load more
            </Button>
          )}
        </>
      )}
    </section>
  );
}
