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
import { CONNECT_GATEWAY_STEP, ONBOARDING, gatewayName, maskedKey } from "@/lib/portal/format";
import { listDeliveries } from "@/lib/portal/services";
import type { MerchantAccount, OnboardingStep } from "@/lib/portal/types";

export default function PortalHomePage() {
  const { account, mode } = usePortalAccount();
  const recent = useLoad(() => listDeliveries(mode, { limit: 5 }), [mode]);

  if (!account) return null;
  const steps = checklist(account);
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
              const info = step === "connect_gateway" ? CONNECT_GATEWAY_STEP : ONBOARDING[step];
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
        <SummaryCard
          icon={Wallet}
          title="Settlement"
          href="/developers/settlement"
          lines={[
            [
              "Gateway",
              account.settlement?.connected
                ? `${gatewayName(account.settlement.gateway)} ••••${account.settlement.keyLast4 ?? ""}`
                : "Not connected",
            ],
            ["Fees", account.settlement?.connected ? "Split at checkout" : account.allowBilled ? "Billed by Riderr" : "Connect to go live"],
          ]}
        />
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

type Step = { step: OnboardingStep | "connect_gateway"; done: boolean };

/**
 * The backend's checklist, plus "Connect your payment gateway" (before the live key)
 * for merchants who pay Riderr by split, i.e. not billed by Riderr.
 */
function checklist(account: MerchantAccount): Step[] {
  const steps: Step[] = [...(account.onboarding?.steps ?? [])];
  if (!steps.length || !account.settlement || account.allowBilled) return steps;
  const gateway: Step = { step: "connect_gateway", done: account.settlement.connected };
  const at = steps.findIndex((s) => s.step === "create_live_key");
  steps.splice(at === -1 ? steps.length : at, 0, gateway);
  return steps;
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
