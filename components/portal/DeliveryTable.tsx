"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React from "react";
import { cn } from "@/lib/utils";
import { ListState } from "@/components/app/ListState";
import { StatusBadge } from "@/components/app/ui";
import { TableWrap, td, th } from "./kit";
import { deliveryStatus, formatDateTime, naira } from "@/lib/portal/format";
import type { Delivery } from "@/lib/portal/types";

export function DeliveryTable({
  deliveries,
  loading,
  error,
  onRetry,
  emptyTitle,
  emptyBody,
  compact = false,
}: {
  deliveries: Delivery[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  emptyTitle: string;
  emptyBody?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  return (
    <ListState loading={loading} error={error} onRetry={onRetry} empty={!deliveries.length} emptyTitle={emptyTitle} emptyBody={emptyBody}>
      <TableWrap>
        <table className="w-full min-w-[760px] border-collapse">
          <thead className="border-b border-brand-hairline bg-brand-canvas-soft/60">
            <tr>
              <th className={th}>Order</th>
              <th className={th}>Status</th>
              <th className={th}>Recipient</th>
              {!compact && <th className={th}>Drop-off</th>}
              <th className={cn(th, "text-right")}>Riderr fee</th>
              {!compact && <th className={th}>Rider</th>}
              <th className={th}>Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-hairline">
            {deliveries.map((d) => {
              const s = deliveryStatus(d.status);
              const href = `/developers/deliveries/${d.id}?mode=${d.livemode ? "live" : "test"}`;
              return (
                <tr
                  key={d.id}
                  className="cursor-pointer transition-colors hover:bg-brand-canvas-soft/60"
                  onClick={() => router.push(href)}
                >
                  <td className={td}>
                    <Link href={href} className="block font-medium hover:underline" onClick={(e) => e.stopPropagation()}>
                      {d.merchantOrderRef || "—"}
                    </Link>
                    <span className="font-mono text-xs text-brand-ink-muted">{d.referenceId}</span>
                  </td>
                  <td className={td}>
                    <StatusBadge tone={s.tone}>{s.label}</StatusBadge>
                  </td>
                  <td className={td}>
                    <span className="block">{d.recipient?.name || "—"}</span>
                    <span className="text-xs text-brand-ink-muted">{d.recipient?.phone}</span>
                  </td>
                  {!compact && (
                    <td className={cn(td, "max-w-[220px]")}>
                      <span className="line-clamp-2 text-brand-ink-secondary">{d.dropoff?.address || "—"}</span>
                    </td>
                  )}
                  <td className={cn(td, "text-right tabular-nums")}>
                    {d.fee?.amount != null ? naira(d.fee.amount) : "—"}
                    {!compact && (d.merchantCommission ?? 0) > 0 && (
                      <span className="block text-xs text-brand-ink-muted">+ {naira(d.merchantCommission)} yours</span>
                    )}
                  </td>
                  {!compact && <td className={td}>{d.rider?.name || <span className="text-brand-ink-faint">—</span>}</td>}
                  <td className={cn(td, "whitespace-nowrap text-brand-ink-muted")}>{formatDateTime(d.timeline?.createdAt ?? undefined)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </TableWrap>
    </ListState>
  );
}
