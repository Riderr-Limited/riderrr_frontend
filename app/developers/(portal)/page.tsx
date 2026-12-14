"use client";

import Link from "next/link";
import React from "react";
import { ArrowRight, BookOpen, Check, Clock, KeyRound, MapPin, Wallet, Webhook } from "lucide-react";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/app/ui";
import { Card, PageHeader } from "@/components/portal/kit";
import { DeliveryTable } from "@/components/portal/DeliveryTable";
import { useLoad } from "@/lib/portal/hooks";
import { usePortalAccount } from "@/lib/portal/account";
import { ONBOARDING, billingModeOf, lagosDate, maskedKey, naira, prepaidAvailable } from "@/lib/portal/format";
import { getBilling, listDeliveries } from "@/lib/portal/services";
import type { Billing } from "@/lib/portal/types";

export default function PortalHomePage() {
  const { account, mode } = usePortalAccount();
  const recent = useLoad(() => listDeliveries(mode, { limit: 5 }), [mode]);
  const billing = useLoad(() => getBilling(), [account?.id], { enabled: !!account?.liveEnabled });

  if (!account) return null;
  const steps = account.onboarding?.steps ?? [];
  const next = steps.find((s) => !s.done)?.step ?? null;
  const doneCount = steps.filter((s) => s.done).length;

  return (
    <>
      <PageHeader
        title={`Welcome, ${account.contactName?.split(" ")[0] || account.businessName}`}
        description="Everything you need to add Riderr delivery to your website."
      />

      {steps.length > 0 && next && (
        <Card className="mb-8 p-0">
          <div className="flex items-center justify-between gap-3 border-b border-brand-hairline px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold">Get set up</h2>
              <p className="text-sm text-brand-ink-muted">
                {doneCount} of {steps.length} done
              </p>
            </div>
            <div className="h-1.5 w-32 overflow-hidden rounded-full bg-brand-canvas-soft" aria-hidden>
              <div className="h-full rounded-full bg-brand-primary" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
            </div>
          </div>
          <ol className="divide-y divide-brand-hairline">
            {steps.map(({ step, done }) => {
              const info = ONBOARDING[step];
              const current = step === next;
              const waiting = step === "riderr_approval" && !done;
              return (
                <li
                  key={step}
                  className={cn("flex items-start gap-3 px-5 py-3.5", current && "bg-brand-primary/[0.04]")}
                  aria-current={current ? "step" : undefined}
                >
                  <span
                    className={cn(
                      "mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full border",
                      done ? "border-emerald-500 bg-emerald-500 text-white" : current ? "border-brand-primary" : "border-brand-hairline",
                    )}
                  >
                    {done ? <Check aria-hidden className="size-3" strokeWidth={3} /> : waiting ? <Clock aria-hidden className="size-3 text-brand-ink-faint" /> : null}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={cn("text-sm font-medium", done && "text-brand-ink-muted line-through decoration-brand-ink-faint")}>{info.title}</p>
                    {(current || waiting) && <p className="mt-0.5 text-sm text-brand-ink-muted">{info.body}</p>}
                  </div>
                  {!done && info.href && (
                    <Link
                      href={info.href}
                      className={cn("dash-btn dash-btn-sm", current ? "dash-btn-primary" : "dash-btn-ghost")}
                    >
                      {info.cta}
                      {current && <ArrowRight aria-hidden className="size-3.5" />}
                    </Link>
                  )}
                  {waiting && <StatusBadge tone="warning">Waiting</StatusBadge>}
                </li>
              );
            })}
          </ol>
        </Card>
      )}

      <div className="mb-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          icon={KeyRound}
          title="API keys"
          href="/developers/keys"
          lines={[
            ["Test", account.keys.test ? maskedKey(account.keys.test) : "Not created"],
            ["Live", account.keys.live ? maskedKey(account.keys.live) : account.liveEnabled ? "Not created" : "After approval"],
          ]}
        />
        <SummaryCard
          icon={Webhook}
          title="Webhooks"
          href="/developers/webhooks"
          lines={[
            ["Test", account.webhooks.test.url ?? "Not set"],
            ["Live", account.webhooks.live.url ?? (account.liveEnabled ? "Not set" : "After approval")],
          ]}
        />
        <SummaryCard
          icon={MapPin}
          title="Pickup locations"
          href="/developers/pickup-locations"
          lines={[
            ["Locations", String(account.pickupLocations.length)],
            ["Default", account.pickupLocations.find((l) => l.isDefault)?.name ?? "None yet"],
          ]}
        />
        <SummaryCard icon={Wallet} title="Billing" href="/developers/billing" lines={billingLines(account.liveEnabled, account.billingMode, billing.data)} />
      </div>

      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">Recent {mode} deliveries</h2>
        <Link href="/developers/deliveries" className="text-sm font-medium text-brand-primary hover:underline">
          View all
        </Link>
      </div>
      <DeliveryTable
        loading={recent.loading && !recent.data}
        error={recent.error}
        onRetry={() => recent.reload()}
        deliveries={recent.data?.items ?? []}
        emptyTitle={`No ${mode} deliveries yet`}
        emptyBody="Deliveries are created by your website through the Merchant API. They'll show up here."
        compact
      />

      <Card className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3">
          <BookOpen aria-hidden className="mt-0.5 size-5 shrink-0 text-brand-primary" />
          <div>
            <h2 className="text-sm font-semibold">Integrate with the Merchant API</h2>
            <p className="mt-0.5 text-sm text-brand-ink-muted">
              Quote the fee at checkout, send the paid order, and follow it with webhooks. Your developers can start with your test key.
            </p>
          </div>
        </div>
        <Link href="/developers/docs" target="_blank" className="dash-btn dash-btn-secondary">
          Read the docs
        </Link>
      </Card>
    </>
  );
}

/** Two lines for the Billing card: the wallet (prepaid) or what's owed and the next invoice (postpaid). */
function billingLines(liveEnabled: boolean, accountMode: string | undefined, b: Billing | null): [string, string][] {
  const mode = b ? billingModeOf(b) : accountMode === "postpaid" ? "postpaid" : "prepaid";
  const plan: [string, string] = ["Plan", mode === "postpaid" ? "Postpaid" : "Prepaid"];
  if (!liveEnabled) return [plan, ["Starts", "After approval"]];
  if (!b) return [plan, ["Balance", "…"]];
  if (mode === "postpaid") {
    const p = b.postpaid;
    if (p && p.overdue > 0) return [["Overdue (postpaid)", naira(p.overdue)], ["Pay", "Now, to keep sending"]];
    return [
      ["Unpaid (postpaid)", naira(Math.max(0, b.owed))],
      ["Next invoice", p?.currentPeriod.invoiceOn ? lagosDate(p.currentPeriod.invoiceOn, false) : "—"],
    ];
  }
  return [
    ["Wallet (prepaid)", naira(b.balance ?? -b.owed)],
    ["Available", naira(Math.max(0, prepaidAvailable(b)))],
  ];
}

function SummaryCard({
  icon: Icon,
  title,
  href,
  lines,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  title: string;
  href: string;
  lines: [string, string][];
}) {
  return (
    <Link href={href} className="dash-card group block p-5 transition-colors hover:border-brand-ink-faint">
      <div className="mb-3 flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <Icon aria-hidden className="size-4 text-brand-ink-muted" />
          {title}
        </span>
        <ArrowRight aria-hidden className="size-4 text-brand-ink-faint transition-transform group-hover:translate-x-0.5" />
      </div>
      <dl className="space-y-1.5 text-sm">
        {lines.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-3">
            <dt className="shrink-0 text-brand-ink-muted">{k}</dt>
            <dd className="truncate font-mono text-xs text-brand-ink-secondary">{v}</dd>
          </div>
        ))}
      </dl>
    </Link>
  );
}
