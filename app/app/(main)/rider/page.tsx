"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowRight, BarChart3, CalendarCheck, CalendarClock, ChevronRight, Flame, Gift, LocateFixed, Radio, ShieldCheck, type LucideIcon } from "lucide-react";
import { EmptyState, RouteStops } from "@/components/dashboard/primitives";
import { RiderDeliveryRow } from "@/components/app/rider/RiderDeliveryRow";
import { BreakControl } from "@/components/app/rider/BreakControl";
import { Panel, ProgressBar, WorkBlockNotice } from "@/components/app/rider/kit";
import { Notice, Section, Spinner, StatusBadge } from "@/components/app/ui";
import { cn } from "@/lib/utils";
import { formatDateTime, formatTime, greeting, /* humanize, */ naira, rideStatus } from "@/lib/app/format";
import { useResource } from "@/lib/app/hooks";
import { /* ACTIVE_JOB_LABEL, activeJobHref, */ riderApi, type KycStatus } from "@/lib/app/rider-api";
import { WorkBlockError, blockRoute, useRider } from "@/lib/app/rider-runtime";
import { useSession } from "@/lib/app/session";
import { shortAddress } from "@/lib/app/stops";

const NEXT_STEP_COPY: Record<string, { title: string; body: string; cta: string; href: string }> = {
  submit_nin: { title: "Verify your identity to start riding", body: "Three quick checks: your NIN, a live selfie and your vehicle documents.", cta: "Start verification", href: "/app/rider/onboarding" },
  submit_selfie: { title: "Next: take a live selfie", body: "We match it to your NIN photo.", cta: "Continue", href: "/app/rider/onboarding" },
  submit_vehicle: { title: "Next: upload your vehicle documents", body: "A photo of your vehicle and its registration papers.", cta: "Continue", href: "/app/rider/onboarding" },
  add_guarantors: { title: "Add your guarantors", body: "Then we'll review your application.", cta: "Continue", href: "/app/rider/onboarding" },
  await_review: { title: "We're reviewing your application", body: "You'll get a notification once you're approved. Add your bank account while you wait.", cta: "Add bank account", href: "/app/rider/bank" },
  add_bank_account: { title: "You're approved — add your bank account", body: "Your earnings are paid straight into it. Then you can go online.", cta: "Add bank account", href: "/app/rider/bank" },
  contact_support: { title: "Your application needs attention", body: "Contact support and we'll help sort it out.", cta: "See details", href: "/app/rider/onboarding" },
};

export default function RiderHome() {
  const router = useRouter();
  const user = useSession((s) => s.user);
  const { kyc, kycLoaded, canWork, block, isIndividual, isOnline, busy, activeJob, activeJobs, canTakeMore, maxJobs, stackRadiusKm, toggling, setOnline, chosenOffer, location, locationError, activeDeliveries, activeRide, deliveriesLoaded } = useRider();
  const [confirmOffline, setConfirmOffline] = useState(false);
  const dash = useResource(riderApi.dashboard, { enabled: !!kyc?.canWork, pollMs: 120000 });
  const schedule = useResource(riderApi.schedule, { enabled: !!kyc?.canWork });

  // Keep break status in step with online status.
  const { reload: reloadSchedule } = schedule;
  useEffect(() => {
    if (kyc?.canWork) reloadSchedule(true);
  }, [isOnline, kyc?.canWork, reloadSchedule]);

  const toggle = async () => {
    try {
      await setOnline(!isOnline);
      setConfirmOffline(false);
      toast.success(
        isOnline
          ? busy
            ? "You're offline. Your location is still shared until this job is done."
            : "You're offline."
          : busy
            ? "You're online. New offers start once you finish this job."
            : "You're online. Job offers will pop up here.",
      );
    } catch (e) {
      if (e instanceof WorkBlockError) {
        const route = blockRoute(e.block.code);
        toast.error(e.message, route ? { action: { label: route.label, onClick: () => router.push(route.href) } } : undefined);
      } else {
        toast.error(e instanceof Error ? e.message : "We couldn't update your status.");
      }
    }
  };

  const firstName = user?.name?.split(" ")[0];
  const notReady = kycLoaded && kyc && !kyc.canWork;
  const paused = !!schedule.data?.status.paused;
  const today = dash.data?.today;
  const dailyGoal = dash.data?.goals?.daily;

  return (
    <>
      <div className="mb-6">
        <p className="text-sm text-brand-ink-muted">
          {greeting()}
          {firstName ? `, ${firstName}` : ""}
        </p>
        <h1 className="mt-0.5 text-2xl font-semibold tracking-tight">{notReady ? "Let's get you riding" : isOnline && busy ? "You're on a job" : paused ? "You're on a break" : isOnline ? "You're online" : "You're offline"}</h1>
      </div>

      {notReady && kyc && <OnboardingBanner kyc={kyc} />}
      {block && !notReady && <WorkBlockNotice block={block} className="mb-6" />}
      {busy && !isOnline && !notReady && (
        <Notice tone="warning" className="mb-6">
          <p>You have a job in progress and you&apos;re offline. Your location is still shared for this job — go online so you&apos;re ready for offers when it&apos;s done.</p>
          <button type="button" className="mt-1.5 font-medium underline" onClick={toggle} disabled={toggling}>
            Go online now
          </button>
        </Notice>
      )}

      {chosenOffer && (
        <Notice tone="success" className="mb-6">
          <p className="font-medium">
            The customer chose you{chosenOffer.youReceive ? `. You'll receive ${naira(chosenOffer.youReceive)}` : ""}.
          </p>
          <p className="mt-0.5">
            Waiting for their payment{chosenOffer.paymentDueBy ? ` (by ${formatTime(chosenOffer.paymentDueBy)})` : ""}. We&apos;ll tell you when to go to the pickup
            {chosenOffer.pickupAddress ? ` at ${shortAddress(chosenOffer.pickupAddress)}` : ""}.
          </p>
        </Notice>
      )}

      <div className={cn("mb-8 rounded-lg border border-brand-hairline p-5", notReady && "opacity-60")}>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className={cn("size-2.5 rounded-full", isOnline ? (busy ? "bg-brand-primary" : paused ? "bg-amber-500" : "bg-emerald-500") : "bg-brand-ink-faint")} />
            <div>
              <p className="text-sm font-medium">{isOnline
                  ? busy
                    ? `Online · ${activeJobs.length} job${activeJobs.length === 1 ? "" : "s"} in progress`
                    : paused
                      ? "Online, no new offers"
                      : "Accepting jobs"
                  : "Not accepting jobs"}</p>
              <p className="text-[13px] text-brand-ink-muted">
                {notReady
                  ? "Finish the steps above to go online."
                  : busy
                    ? isOnline
                      ? canTakeMore
                        ? `You can take up to ${Math.max(0, maxJobs - activeJobs.length)} more deliver${maxJobs - activeJobs.length === 1 ? "y" : "ies"} with pickups within ${stackRadiusKm} km.`
                        : activeJob?.type === "ride"
                          ? "Rides can't be combined with other jobs. New offers start when this ride ends."
                          : `You're carrying the most jobs at once (${maxJobs}). New offers start when you finish one.`
                      : "Your location is still shared for this job. Go online to get offers when it's done."
                    : isOnline
                      ? "Keep this tab open — offers pop up here."
                      : "Go online to start getting delivery and ride offers."}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isOnline}
            aria-label={isOnline ? "Go offline" : "Go online"}
            disabled={toggling || (!!notReady && !isOnline)}
            onClick={() => (isOnline ? setConfirmOffline(true) : toggle())}
            className={cn(
              "relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary disabled:opacity-60",
              isOnline ? "bg-emerald-500" : "bg-brand-hairline",
            )}
          >
            <span className={cn("absolute top-1 size-5 rounded-full bg-white shadow transition-[left]", isOnline ? "left-6" : "left-1")} />
          </button>
        </div>

        {confirmOffline && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-brand-canvas-soft px-3 py-2.5 text-sm">
            <span>{busy ? "Go offline? Your location is still shared until this job is done." : "Stop getting job offers?"}</span>
            <span className="flex gap-2">
              <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={() => setConfirmOffline(false)}>
                Stay online
              </button>
              <button type="button" className="dash-btn dash-btn-primary dash-btn-sm" onClick={toggle} disabled={toggling}>
                Go offline
              </button>
            </span>
          </div>
        )}

        {isOnline && (
          <div className="mt-4 flex items-center gap-2 border-t border-brand-hairline pt-4 text-[13px] text-brand-ink-muted">
            {locationError ? null : location ? (
              <>
                <LocateFixed aria-hidden className="size-4 text-emerald-600" />
                Sharing your location{location.accuracy ? ` (±${Math.round(location.accuracy)} m)` : ""}
              </>
            ) : (
              <>
                <Spinner /> Finding your location
              </>
            )}
            {canTakeMore && !paused && canWork && location && !locationError && (
              <span className="ml-auto inline-flex items-center gap-1.5">
                <Radio aria-hidden className="size-4 text-brand-primary" />
                Looking for jobs
              </span>
            )}
          </div>
        )}
        {isOnline && locationError && (
          <Notice tone="warning" className="mt-4">
            {locationError}
          </Notice>
        )}
        {isOnline && schedule.data && (
          <div className="mt-4 border-t border-brand-hairline pt-4">
            <BreakControl compact status={schedule.data.status} onChange={() => schedule.reload(true)} />
          </div>
        )}
      </div>

      {(busy || !notReady) && (
        <Section
          title="Current jobs"
          action={
            <Link href="/app/rider/jobs" className="text-[13px] font-medium text-brand-primary hover:underline">
              All jobs
            </Link>
          }
        >
          {!deliveriesLoaded ? (
            <div className="dash-skeleton h-20 rounded-lg" />
          ) : !busy ? (
            <div className="rounded-lg border border-brand-hairline">
              <EmptyState
                title={isOnline ? "No active jobs" : "You're offline"}
                description={isOnline ? "Accepted deliveries and rides show up here." : "Go online above to start getting offers."}
              />
            </div>
          ) : (
            <ul className="divide-y divide-brand-hairline overflow-hidden rounded-lg border border-brand-hairline">
              {activeRide && (
                <li className="bg-white">
                  <Link href={`/app/rider/rides/${activeRide._id}`} className="flex items-start gap-4 px-4 py-4 hover:bg-brand-canvas-soft/60 sm:px-5">
                    <RouteStops pickup={activeRide.pickup?.address} dropoff={activeRide.dropoff?.address} className="flex-1" />
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <StatusBadge tone={rideStatus(activeRide.status).tone}>Ride · {rideStatus(activeRide.status).label}</StatusBadge>
                      <span className="text-xs text-brand-ink-faint">{formatDateTime(activeRide.requestedAt ?? activeRide.createdAt)}</span>
                      <span className="text-sm font-medium tabular-nums">{naira(activeRide.estimatedFare)}</span>
                    </div>
                    <ChevronRight aria-hidden className="mt-0.5 hidden size-4 shrink-0 text-brand-ink-faint sm:block" />
                  </Link>
                </li>
              )}
              {activeDeliveries.map((d) => (
                <RiderDeliveryRow key={d._id} d={d} />
              ))}
              {/* Errand and pay-on-delivery are disabled for now.
              {activeJob && (activeJob.type === "errand" || activeJob.type === "pod") && (
                <li className="bg-white">
                  <Link href={activeJobHref(activeJob)} className="flex items-center gap-4 px-4 py-4 hover:bg-brand-canvas-soft/60 sm:px-5">
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="font-medium first-letter:uppercase">{ACTIVE_JOB_LABEL[activeJob.type]} in progress</p>
                      <p className="mt-0.5 text-[13px] text-brand-ink-muted">{activeJob.referenceId ?? "Open it to continue"}</p>
                    </div>
                    <StatusBadge tone="info">{humanize(activeJob.status)}</StatusBadge>
                    <ChevronRight aria-hidden className="size-4 shrink-0 text-brand-ink-faint" />
                  </Link>
                </li>
              )}
              */}
            </ul>
          )}
        </Section>
      )}

      {kyc?.canWork && (
        <Section
          title="Today"
          action={
            <Link href="/app/rider/earnings" className="text-[13px] font-medium text-brand-primary hover:underline">
              Earnings
            </Link>
          }
        >
          <div className="grid gap-px overflow-hidden rounded-lg border border-brand-hairline bg-brand-hairline grid-cols-3">
            <TodayStat label="Earned" value={today ? naira(today.totalEarnings) : null} />
            <TodayStat label="Jobs" value={today ? String(today.jobs) : null} />
            <TodayStat label="Active hours" value={today ? today.activeHours.toFixed(1) : null} />
          </div>
          {dailyGoal && (
            <div className="mt-3 rounded-lg border border-brand-hairline px-4 py-3">
              <div className="mb-1.5 flex justify-between text-[13px]">
                <span>Daily goal</span>
                <span className="tabular-nums text-brand-ink-muted">
                  {naira(dailyGoal.earned)} / {naira(dailyGoal.target)}
                </span>
              </div>
              <ProgressBar percent={dailyGoal.percent} tone={dailyGoal.reached ? "success" : "primary"} label="Daily goal" />
            </div>
          )}
          {dash.data && dash.data.commissionOwedNow > 0 && (
            <Link href="/app/rider/commission" className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <span>You owe {naira(dash.data.commissionOwedNow)} in cash-job commission.</span>
              <ArrowRight aria-hidden className="size-4 shrink-0" />
            </Link>
          )}
        </Section>
      )}

      <Section title="Tools">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Shortcut href="/app/rider/scheduled" icon={CalendarCheck} title="Scheduled" body="Book deliveries for later" />
          <Shortcut href="/app/rider/hotspots" icon={Flame} title="Hotspots" body="Where orders are now" />
          <Shortcut href="/app/rider/schedule" icon={CalendarClock} title="Schedule" body="Shifts, zones, breaks" />
          {isIndividual && <Shortcut href="/app/rider/rewards" icon={Gift} title="Bonuses" body="Challenges and referrals" />}
          <Shortcut href="/app/rider/performance" icon={BarChart3} title="Performance" body="Ratings and rates" />
        </div>
      </Section>

      <p className="text-xs text-brand-ink-faint">
        Browsers slow down background tabs. For the most reliable offers while riding, install Riderr on your phone or keep this tab in front.
      </p>
    </>
  );
}

function OnboardingBanner({ kyc }: { kyc: KycStatus }) {
  const copy = kyc.nextStep ? NEXT_STEP_COPY[kyc.nextStep] : null;
  if (!copy) return null;
  return (
    <Panel className="mb-6 border-brand-primary/30 bg-brand-primary/[0.03]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-brand-primary" />
          <div>
            <p className="text-sm font-medium">{copy.title}</p>
            <p className="mt-0.5 text-[13px] text-brand-ink-muted">{kyc.nextStep === "contact_support" && kyc.rejectionReason ? kyc.rejectionReason : copy.body}</p>
          </div>
        </div>
        <Link href={copy.href} className="dash-btn dash-btn-primary shrink-0">
          {copy.cta}
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
    </Panel>
  );
}

function TodayStat({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="bg-white px-4 py-3">
      <p className="text-[13px] text-brand-ink-muted">{label}</p>
      {value === null ? <div className="dash-skeleton mt-1.5 h-6 w-16" /> : <p className="mt-0.5 text-lg font-semibold tabular-nums">{value}</p>}
    </div>
  );
}

function Shortcut({ href, icon: Icon, title, body }: { href: string; icon: LucideIcon; title: string; body: string }) {
  return (
    <Link href={href} className="rounded-lg border border-brand-hairline p-4 transition-colors hover:bg-brand-canvas-soft/60">
      <Icon aria-hidden className="size-5 text-brand-primary" />
      <p className="mt-3 text-sm font-medium">{title}</p>
      <p className="mt-0.5 text-[13px] text-brand-ink-muted">{body}</p>
    </Link>
  );
}
