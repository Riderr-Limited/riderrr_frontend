"use client";

import React, { useState } from "react";
import { RefreshCw, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/app/ui";
import { DeliveryTable } from "@/components/portal/DeliveryTable";
import { PageHeader, Pager } from "@/components/portal/kit";
import { usePortalAccount } from "@/lib/portal/account";
import { DELIVERY_STATUS, DELIVERY_STATUSES } from "@/lib/portal/format";
import { useLoad } from "@/lib/portal/hooks";
import { listDeliveries } from "@/lib/portal/services";
import type { DeliveryStatus } from "@/lib/portal/types";

export default function DeliveriesPage() {
  const { mode } = usePortalAccount();
  const [statuses, setStatuses] = useState<DeliveryStatus[]>([]);
  const [refInput, setRefInput] = useState("");
  const [orderRef, setOrderRef] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  // Each mode has its own data: switching mode starts from page 1.
  const [paging, setPaging] = useState({ mode, page: 1 });
  const page = paging.mode === mode ? paging.page : 1;
  const setPage = (p: number) => setPaging({ mode, page: p });


  const list = useLoad(
    () => listDeliveries(mode, { status: statuses, merchantOrderRef: orderRef, from, to, page, limit: 20 }),
    [mode, statuses.join(","), orderRef, from, to, page],
    { pollMs: 30000 },
  );

  const toggle = (s: DeliveryStatus) => {
    setStatuses((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
    setPage(1);
  };

  const filtered = statuses.length > 0 || !!orderRef || !!from || !!to;
  const clear = () => {
    setStatuses([]);
    setRefInput("");
    setOrderRef("");
    setFrom("");
    setTo("");
    setPage(1);
  };

  return (
    <>
      <PageHeader
        title="Deliveries"
        description={`Your ${mode} deliveries, newest first. Your website creates them through the Merchant API.`}
        action={
          <Button variant="secondary" onClick={() => list.reload()} aria-label="Refresh">
            <RefreshCw aria-hidden className={cn("size-4", list.loading && "animate-spin")} />
            Refresh
          </Button>
        }
      />

      <div className="mb-4 space-y-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-end">
          <form
            className="flex flex-1 gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              setOrderRef(refInput.trim());
              setPage(1);
            }}
          >
            <div className="relative flex-1">
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-brand-ink-faint" />
              <input
                className="dash-input pl-9"
                placeholder="Search by your order number (merchantOrderRef)"
                aria-label="Order number"
                value={refInput}
                onChange={(e) => setRefInput(e.target.value)}
              />
            </div>
            <Button type="submit" variant="secondary">
              Search
            </Button>
          </form>
          <div className="flex gap-2">
            <label className="flex-1">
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
            <label className="flex-1">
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
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by status">
          {DELIVERY_STATUSES.map((s) => {
            const on = statuses.includes(s);
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(s)}
                className={cn(
                  "h-8 rounded-full border px-3 text-[13px] transition-colors",
                  on
                    ? "border-brand-primary bg-brand-primary/10 font-medium text-brand-primary-active"
                    : "border-brand-hairline text-brand-ink-muted hover:bg-brand-canvas-soft",
                )}
              >
                {DELIVERY_STATUS[s].label}
              </button>
            );
          })}
          {filtered && (
            <button type="button" onClick={clear} className="ml-1 inline-flex h-8 items-center gap-1 px-2 text-[13px] font-medium text-brand-primary hover:underline">
              <X aria-hidden className="size-3.5" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      <DeliveryTable
        loading={list.loading && !list.data}
        error={list.error}
        onRetry={() => list.reload()}
        deliveries={list.data?.items ?? []}
        emptyTitle={filtered ? "No deliveries match these filters" : `No ${mode} deliveries yet`}
        emptyBody={
          filtered
            ? "Try other filters, or clear them."
            : mode === "test"
              ? "Create one with your test key (POST /deliveries), then move it along with the simulate endpoint."
              : "Live deliveries appear here once your website sends paid orders."
        }
      />
      <Pager pagination={list.data?.pagination} onPage={setPage} />
    </>
  );
}
