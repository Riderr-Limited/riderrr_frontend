"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Copy, Flame, Share2, Trophy, Users, Zap } from "lucide-react";
import { PageHeader, Stat, StatStrip } from "@/components/dashboard/primitives";
import { Button, Modal, Notice, PageLoader, StatusBadge } from "@/components/app/ui";
import { DAY_SHORT, Panel, ProgressBar } from "@/components/app/rider/kit";
import { errorMessage } from "@/lib/app/api";
import { formatDate, formatDateTime, humanize, naira } from "@/lib/app/format";
import { useCopy, useResource } from "@/lib/app/hooks";
import { apiCode, riderApi, type Incentive } from "@/lib/app/rider-api";

export default function RewardsPage() {
  const incentives = useResource(riderApi.incentives);
  const eligible = incentives.data?.eligible !== false;
  const rewards = useResource(() => riderApi.rewards(1), { enabled: !!incentives.data && eligible });
  const referral = useResource(riderApi.referral, { enabled: !!incentives.data && eligible });
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (incentives.loading && !incentives.data) return <PageLoader label="Loading bonuses" />;

  if (incentives.error && !incentives.data) {
    return (
      <>
        <PageHeader title="Bonuses" />
        <Notice tone="danger">
          {incentives.error}{" "}
          <button type="button" className="font-medium underline" onClick={() => incentives.reload()}>
            Retry
          </button>
        </Notice>
      </>
    );
  }

  const list = incentives.data?.incentives ?? [];
  const w = rewards.data?.withdrawable;

  const withdraw = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await riderApi.withdrawRewards();
      toast.success(`${naira(r.amountSent)} sent to ${r.bank ? `${r.bank.bankName} ••${r.bank.accountLast4}` : "your bank"}.`);
      setConfirm(false);
      rewards.reload(true);
    } catch (e) {
      const code = apiCode(e);
      if (code === "BANK_ACCOUNT_REQUIRED") setError("Add a bank account first, then withdraw.");
      else if (code === "WITHDRAWAL_IN_PROGRESS") {
        setError("A withdrawal is already running. Refresh in a moment.");
        rewards.reload(true);
      } else if (code === "WITHDRAWAL_FAILED") setError("The transfer failed. Your bonus is still in your balance — try again later.");
      else setError(errorMessage(e, "We couldn't withdraw your bonuses."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Bonuses" description="Challenges, peak pay and referral rewards. Bonuses are added automatically within 5 minutes." />

      {!eligible && (
        <Notice tone="info" className="mb-6">
          Bonuses are for individual riders. As a company rider, your company pays you — ask them about their own incentives.
        </Notice>
      )}

      {eligible && (
        <Panel className="mb-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[13px] text-brand-ink-muted">Bonus balance</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{rewards.data ? naira(rewards.data.balance.available) : "…"}</p>
              {w && w.commissionToDeduct > 0 && (
                <p className="mt-1 text-[13px] text-brand-ink-muted">
                  {naira(w.commissionToDeduct)} commission owed is deducted first · you&apos;d receive {naira(w.amount)}
                </p>
              )}
            </div>
            <Button onClick={() => setConfirm(true)} disabled={!w?.canWithdraw || busy}>
              Withdraw to bank
            </Button>
          </div>
          {w && !w.canWithdraw && <p className="mt-3 text-xs text-brand-ink-faint">You can withdraw once you have at least {naira(w.minimum)} after commission.</p>}
          {rewards.data && (
            <StatStrip className="mt-5 grid-cols-3">
              <Stat compact label="Being sent" value={naira(rewards.data.balance.withdrawing)} />
              <Stat compact label="Paid out" value={naira(rewards.data.balance.paid)} />
              <Stat compact label="Earned in total" value={naira(rewards.data.balance.totalEarned)} />
            </StatStrip>
          )}
        </Panel>
      )}

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold">Programmes</h2>
        {list.length === 0 ? (
          <p className="rounded-lg border border-brand-hairline px-4 py-10 text-center text-sm text-brand-ink-muted">No bonus programmes are running right now. Check back soon.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {list.map((i) => (
              <IncentiveCard key={i.id} i={i} />
            ))}
          </div>
        )}
      </section>

      {eligible && referral.data && <ReferralPanel r={referral.data} />}

      {eligible && rewards.data && rewards.data.items.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-semibold">Bonuses earned</h2>
          <ul className="divide-y divide-brand-hairline overflow-hidden rounded-lg border border-brand-hairline">
            {rewards.data.items.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <span className="min-w-0">
                  <span className="block truncate">{r.title}</span>
                  <span className="block truncate text-[13px] text-brand-ink-muted">
                    {r.description ?? humanize(r.type)} · {formatDateTime(r.earnedAt)}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className="font-medium tabular-nums">{naira(r.amount)}</span>
                  <StatusBadge tone={r.status === "available" ? "success" : r.status === "cancelled" ? "neutral" : "info"}>{humanize(r.status)}</StatusBadge>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {eligible && rewards.data && rewards.data.recentWithdrawals.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-semibold">Withdrawals</h2>
          <ul className="divide-y divide-brand-hairline overflow-hidden rounded-lg border border-brand-hairline">
            {rewards.data.recentWithdrawals.map((wd) => (
              <li key={wd.id} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <span className="min-w-0">
                  <span className="block">{formatDateTime(wd.createdAt)}</span>
                  <span className="block text-[13px] text-brand-ink-muted">
                    {naira(wd.amount)} bonuses{wd.commissionDeducted ? ` − ${naira(wd.commissionDeducted)} commission` : ""}
                    {wd.bank ? ` · ${wd.bank.bankName} ••${wd.bank.accountLast4}` : ""}
                  </span>
                  {wd.error && <span className="block text-xs text-red-700">{wd.error}</span>}
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className="font-medium tabular-nums">{naira(wd.amountSent)}</span>
                  <StatusBadge tone={wd.status === "paid" ? "success" : wd.status === "failed" ? "danger" : "info"}>{humanize(wd.status)}</StatusBadge>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Modal
        open={confirm}
        onClose={() => !busy && setConfirm(false)}
        title="Withdraw bonuses?"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={withdraw} loading={busy}>
              Withdraw {w ? naira(w.amount) : ""}
            </Button>
          </>
        }
      >
        <p className="text-sm text-brand-ink-secondary">
          Your whole bonus balance is sent to your bank account
          {w && w.commissionToDeduct > 0 ? `, after ${naira(w.commissionToDeduct)} of commission you owe is deducted` : ""}.
        </p>
        {error && (
          <Notice tone="danger" className="mt-3">
            {error}
            {error.startsWith("Add a bank") && (
              <Link href="/app/rider/bank" className="ml-1 font-medium underline">
                Add bank account
              </Link>
            )}
          </Notice>
        )}
      </Modal>
    </>
  );
}

function IncentiveCard({ i }: { i: Incentive }) {
  const Icon = i.type === "peak_pay" ? Zap : i.type === "referral" ? Users : Trophy;
  const pr = i.progress;
  return (
    <div className="rounded-lg border border-brand-hairline p-4">
      <div className="flex items-start gap-3">
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-canvas-soft text-brand-primary">
          <Icon aria-hidden className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium">{i.title}</p>
            {i.upcoming && <StatusBadge tone="info">Starts {formatDate(i.startsAt)}</StatusBadge>}
            {i.type === "peak_pay" && pr?.activeNow && (
              <StatusBadge tone="success">
                <Flame aria-hidden className="size-3" /> On now
              </StatusBadge>
            )}
          </div>
          {i.description && <p className="mt-0.5 text-[13px] text-brand-ink-muted">{i.description}</p>}
        </div>
        <span className="shrink-0 text-sm font-semibold tabular-nums">
          {i.type === "peak_pay" ? `+${naira(i.perJobBonus)}/job` : naira(i.reward)}
        </span>
      </div>

      {i.type === "challenge" && pr && typeof pr.target === "number" && (
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between text-[13px]">
            <span className="text-brand-ink-muted">
              {pr.completed ?? 0} of {pr.target} jobs{i.period ? ` · ${humanize(i.period)}` : ""}
            </span>
            {pr.earned ? <span className="font-medium text-emerald-700">Earned</span> : <span className="text-brand-ink-muted">{pr.remaining} to go</span>}
          </div>
          <ProgressBar percent={pr.percent ?? 0} tone={pr.earned ? "success" : "primary"} label={i.title} />
          {pr.periodEndsAt && !pr.earned && <p className="mt-1 text-xs text-brand-ink-faint">Ends {formatDateTime(pr.periodEndsAt)}</p>}
        </div>
      )}

      {i.type === "peak_pay" && (
        <div className="mt-3 text-[13px] text-brand-ink-muted">
          {i.windows?.map((win, idx) => (
            <p key={idx}>
              {win.days.map((d) => DAY_SHORT[d]).join(", ")} · {win.start}–{win.end}
            </p>
          ))}
          {pr && (
            <p className="mt-1">
              Today: {pr.jobsToday ?? 0} job{pr.jobsToday === 1 ? "" : "s"} · {naira(pr.earnedToday)} earned
              {!pr.activeNow && pr.nextWindow ? ` · next ${formatDateTime(pr.nextWindow.startsAt)}` : ""}
            </p>
          )}
        </div>
      )}

      {i.type === "referral" && pr?.referred && pr.referred.length > 0 && (
        <ul className="mt-3 space-y-2">
          {pr.referred.map((r, idx) => (
            <li key={idx} className="text-[13px]">
              <div className="mb-1 flex justify-between">
                <span>{r.name}</span>
                <span className="text-brand-ink-muted">{r.rewarded ? "Rewarded" : `${r.jobsCompleted}/${r.jobsRequired} jobs`}</span>
              </div>
              <ProgressBar percent={(r.jobsCompleted / Math.max(1, r.jobsRequired)) * 100} tone={r.rewarded ? "success" : "primary"} label={`${r.name} progress`} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ReferralPanel({ r }: { r: { code: string; shareMessage: string; ridersReferred: number; rewardsEarned: number; currentProgramme?: { reward: number; jobsRequired: number } | null } }) {
  const { copied, copy } = useCopy();
  const link = typeof window !== "undefined" ? `${window.location.origin}/app/signup/rider?ref=${encodeURIComponent(r.code)}` : "";
  const message = link ? `${r.shareMessage} ${link}` : r.shareMessage;
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "Ride with Riderr", text: message });
        return;
      } catch {
        // cancelled: fall back to copying
      }
    }
    copy(message, "message");
  };
  return (
    <Panel className="mb-8" title="Invite riders">
      <p className="text-sm text-brand-ink-muted">
        {r.currentProgramme
          ? `Earn ${naira(r.currentProgramme.reward)} when a rider you invite completes ${r.currentProgramme.jobsRequired} jobs.`
          : "Share your code with riders who'd like to join Riderr."}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => copy(r.code, "code")}
          className="inline-flex h-10 items-center gap-2 rounded-md border border-dashed border-brand-primary/50 bg-brand-canvas-soft px-4 font-mono text-base font-semibold tracking-widest"
          aria-label={`Copy referral code ${r.code}`}
        >
          {r.code}
          <Copy aria-hidden className="size-4 text-brand-ink-faint" />
        </button>
        <Button variant="secondary" onClick={share}>
          <Share2 aria-hidden className="size-4" /> Share
        </Button>
        {copied && <span className="text-[13px] text-emerald-700">{copied === "code" ? "Code copied" : "Message copied"}</span>}
      </div>
      <p className="mt-3 text-[13px] text-brand-ink-muted">
        {r.ridersReferred} rider{r.ridersReferred === 1 ? "" : "s"} referred · {naira(r.rewardsEarned)} earned
      </p>
    </Panel>
  );
}
