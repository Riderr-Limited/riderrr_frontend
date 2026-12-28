"use client";

import Link from "next/link";
import { forwardRef } from "react";
import { Package, Star } from "lucide-react";
import { RouteStops } from "@/components/dashboard/primitives";
import { cn } from "@/lib/utils";
import { humanize, naira } from "@/lib/app/format";
import { REQUEST_BLOCK, requestBlockLabel, type OpenRequest } from "@/lib/app/rider-api";
import { dropoffSummary } from "@/lib/app/stops";
import { Button, StatusBadge } from "../ui";

/**
 * A delivery request from the hotspots map. `showReason` is false when the whole list is
 * blocked for the same reason (shown once above the list instead of on every card).
 */
export const OpenRequestCard = forwardRef<
  HTMLLIElement,
  {
    request: OpenRequest;
    selected?: boolean;
    accepting?: boolean;
    disabled?: boolean;
    showReason?: boolean;
    onSelect?: () => void;
    onAccept: () => void;
  }
>(function OpenRequestCard({ request: r, selected, accepting, disabled, showReason = true, onSelect, onAccept }, ref) {
  const reason = r.canAccept ? null : requestBlockLabel(r.cannotAcceptReason);
  const fix = r.cannotAcceptReason ? REQUEST_BLOCK[r.cannotAcceptReason]?.href : undefined;
  const trip = [r.tripDistanceKm != null && `${r.tripDistanceKm.toFixed(1)} km trip`, r.tripMinutes != null && `${r.tripMinutes} min`].filter(Boolean).join(" · ");

  return (
    <li
      ref={ref}
      className={cn(
        "rounded-lg border p-4 transition-colors",
        selected ? "border-brand-primary ring-1 ring-brand-primary" : "border-brand-hairline",
        !r.canAccept && "bg-brand-canvas-soft/50",
      )}
    >
      <button type="button" onClick={onSelect} className="block w-full text-left" aria-label={`Show ${r.referenceId ?? "this request"} on the map`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold">
              {r.distanceFromYouKm.toFixed(1)} km from you
              {r.pickupMinutes ? <span className="font-normal text-brand-ink-muted"> · ~{r.pickupMinutes} min to pickup</span> : null}
            </p>
            <p className="mt-0.5 text-[13px] text-brand-ink-muted">{[r.referenceId, trip].filter(Boolean).join(" · ")}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <p className={cn("text-base font-semibold tabular-nums", !r.canAccept && "text-brand-ink-muted")}>{naira(r.fare)}</p>
            {r.negotiable && <StatusBadge tone="info">Taking offers</StatusBadge>}
          </div>
        </div>
        <RouteStops pickup={r.pickup.address} dropoff={dropoffSummary(r)} className="mt-3" />
        {(r.item?.type || r.item?.description || r.customer?.name) && (
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-brand-ink-muted">
            {(r.item?.type || r.item?.description) && (
              <span className="inline-flex items-center gap-1.5">
                <Package aria-hidden className="size-3.5" />
                {[r.item?.type && humanize(r.item.type), r.item?.description].filter(Boolean).join(" · ")}
              </span>
            )}
            {r.customer?.name && (
              <span className="inline-flex items-center gap-1">
                {r.customer.name}
                {r.customer.rating ? (
                  <>
                    <Star aria-hidden className="size-3 fill-current text-amber-500" />
                    {r.customer.rating.toFixed(1)}
                  </>
                ) : null}
              </span>
            )}
          </p>
        )}
      </button>
      <div className="mt-3 flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
        {reason && showReason && (
          <p className="mr-auto text-[13px] text-brand-ink-muted">
            {reason}
            {fix && (
              <>
                {" · "}
                <Link href={fix} className="font-medium text-brand-primary hover:underline">
                  Fix
                </Link>
              </>
            )}
          </p>
        )}
        <Button size="sm" onClick={onAccept} loading={accepting} disabled={!r.canAccept || disabled}>
          {r.negotiable ? "Make an offer" : "Accept"}
        </Button>
      </div>
    </li>
  );
});
