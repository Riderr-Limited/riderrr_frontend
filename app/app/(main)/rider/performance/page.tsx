"use client";

import { useEffect, useRef, useState } from "react";
import { Award, Lightbulb, Star } from "lucide-react";
import { PageHeader, Stat, StatStrip } from "@/components/dashboard/primitives";
import { Notice, Segmented, StatusBadge } from "@/components/app/ui";
import { Panel, ProgressBar, pct } from "@/components/app/rider/kit";
import { formatDate, humanize } from "@/lib/app/format";
import { useResource } from "@/lib/app/hooks";
import { riderApi, type Performance } from "@/lib/app/rider-api";

type Period = "week" | "month" | "year" | "all";

const STANDING = {
  top_rider: { label: "Top rider", tone: "success" as const, body: "You're among the first riders offered jobs." },
  good: { label: "Good standing", tone: "info" as const, body: "Keep it up to stay near the front of the queue." },
  needs_improvement: { label: "Needs improvement", tone: "warning" as const, body: "Riders with better numbers are offered jobs first." },
};

export default function PerformancePage() {
  const [period, setPeriod] = useState<Period>("month");
  const res = useResource(() => riderApi.performance(period));
  const p = res.data;
  const loading = res.loading;
  const first = useRef(true);
  const { reload } = res;

  // useResource loads once on mount; reload when the period changes after that.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    reload();
  }, [period, reload]);

  return (
    <>
      <PageHeader title="Performance" description="These numbers decide who is offered jobs first." />
      <Segmented
        label="Period"
        value={period}
        onChange={setPeriod}
        className="mb-5"
        options={[
          { value: "week", label: "This week" },
          { value: "month", label: "This month" },
          { value: "year", label: "This year" },
          { value: "all", label: "All time" },
        ]}
      />

      {res.error && !p && (
        <Notice tone="danger" className="mb-5">
          {res.error}{" "}
          <button type="button" className="font-medium underline" onClick={() => res.reload()}>
            Retry
          </button>
        </Notice>
      )}

      {p && <StandingPanel p={p} />}

      <StatStrip className="mb-6 grid-cols-2 lg:grid-cols-4">
        <Stat label="Acceptance" value={pct(p?.acceptanceRate)} hint={p ? `${p.jobs.accepted} of ${p.jobs.offered} offered` : undefined} loading={loading} />
        <Stat label="Completion" value={pct(p?.completionRate)} hint={p ? `${p.jobs.completed} completed` : undefined} loading={loading} />
        <Stat label="Cancellation" value={pct(p?.cancellationRate)} hint={p ? `${p.jobs.cancelledByRider} cancelled by you` : undefined} loading={loading} />
        <Stat label="On time" value={pct(p?.onTimeRate)} hint={p ? `${p.onTime?.onTime ?? 0} of ${p.onTime?.measured ?? 0} measured` : undefined} loading={loading} />
      </StatStrip>

      {p && (
        <div className="mb-8 grid gap-4 lg:grid-cols-2">
          <RatingsPanel p={p} />
          <Panel title="All time">
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-[13px] text-brand-ink-muted">Rating</dt>
                <dd className="mt-0.5 font-semibold">
                  {p.overall.rating ? `${p.overall.rating.toFixed(1)} ★` : "–"}
                  <span className="ml-1 font-normal text-brand-ink-muted">({p.overall.ratingCount})</span>
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-brand-ink-muted">Jobs completed</dt>
                <dd className="mt-0.5 font-semibold tabular-nums">{p.overall.totalCompleted}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-brand-ink-muted">Deliveries</dt>
                <dd className="mt-0.5 tabular-nums">{p.overall.deliveriesCompleted}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-brand-ink-muted">Rides</dt>
                <dd className="mt-0.5 tabular-nums">{p.overall.ridesCompleted}</dd>
              </div>
              {p.overall.memberSince && (
                <div className="col-span-2">
                  <dt className="text-[13px] text-brand-ink-muted">Riding with Riderr since</dt>
                  <dd className="mt-0.5">{formatDate(p.overall.memberSince)}</dd>
                </div>
              )}
            </dl>
          </Panel>
        </div>
      )}

      {p && p.history.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-semibold">Last 8 weeks</h2>
          <div className="overflow-x-auto rounded-lg border border-brand-hairline">
            <table className="w-full min-w-[480px] text-sm">
              <thead className="bg-brand-canvas-soft/60 text-left text-[13px] text-brand-ink-muted">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Week of</th>
                  <th className="px-4 py-2.5 text-right font-medium">Completed</th>
                  <th className="px-4 py-2.5 text-right font-medium">Acceptance</th>
                  <th className="px-4 py-2.5 text-right font-medium">Completion</th>
                  <th className="px-4 py-2.5 text-right font-medium">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-hairline">
                {[...p.history].reverse().map((h) => (
                  <tr key={h.weekStarting}>
                    <td className="px-4 py-2.5">{formatDate(h.weekStarting)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{h.completed}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{pct(h.acceptanceRate)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{pct(h.completionRate)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{h.rating ? h.rating.toFixed(1) : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {p && p.recentReviews.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-semibold">Recent reviews</h2>
          <ul className="divide-y divide-brand-hairline overflow-hidden rounded-lg border border-brand-hairline">
            {p.recentReviews.map((r, idx) => (
              <li key={idx} className="px-4 py-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-0.5" aria-label={`${r.rating} out of 5`}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} aria-hidden className={s <= r.rating ? "size-3.5 fill-amber-400 text-amber-400" : "size-3.5 text-brand-hairline"} />
                    ))}
                  </span>
                  <span className="text-xs text-brand-ink-faint">
                    {humanize(r.type)} · {formatDate(r.date)}
                  </span>
                </div>
                {r.comment && <p className="mt-1 text-brand-ink-secondary">&ldquo;{r.comment}&rdquo;</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {p?.definitions && (
        <details className="text-[13px] text-brand-ink-muted">
          <summary className="cursor-pointer select-none">How these are worked out</summary>
          <dl className="mt-2 space-y-1.5">
            {Object.entries(p.definitions).map(([k, v]) => (
              <div key={k}>
                <dt className="inline font-medium text-brand-ink-secondary">{humanize(k.replace(/Rate$/, " rate"))}: </dt>
                <dd className="inline">{v}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </>
  );
}

function StandingPanel({ p }: { p: Performance }) {
  const s = STANDING[p.standing.level] ?? STANDING.good;
  return (
    <Panel className="mb-6">
      <div className="flex items-start gap-3">
        <Award aria-hidden className="mt-0.5 size-5 text-brand-primary" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={s.tone}>{s.label}</StatusBadge>
          </div>
          <p className="mt-1.5 text-sm text-brand-ink-secondary">{s.body}</p>
          {p.standing.tips.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {p.standing.tips.map((t) => (
                <li key={t} className="flex gap-2 text-[13px] text-brand-ink-muted">
                  <Lightbulb aria-hidden className="mt-0.5 size-3.5 shrink-0 text-amber-500" />
                  {t}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Panel>
  );
}

function RatingsPanel({ p }: { p: Performance }) {
  const total = Math.max(1, p.rating.count);
  return (
    <Panel title="Ratings this period">
      <div className="flex items-center gap-5">
        <div className="text-center">
          <p className="text-3xl font-semibold tabular-nums">{p.rating.average ? p.rating.average.toFixed(1) : "–"}</p>
          <p className="text-xs text-brand-ink-muted">
            {p.rating.count} rating{p.rating.count === 1 ? "" : "s"}
          </p>
        </div>
        <ul className="flex-1 space-y-1">
          {[5, 4, 3, 2, 1].map((n) => {
            const c = p.rating.distribution?.[String(n)] ?? 0;
            return (
              <li key={n} className="flex items-center gap-2 text-xs">
                <span className="w-3 text-brand-ink-muted tabular-nums">{n}</span>
                <ProgressBar percent={(c / total) * 100} label={`${n} star ratings`} />
                <span className="w-5 text-right text-brand-ink-muted tabular-nums">{c}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </Panel>
  );
}
