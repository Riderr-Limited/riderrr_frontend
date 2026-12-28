"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { RouteStops } from "@/components/dashboard/primitives";
import { errorMessage } from "@/lib/app/api";
import { customerDeliveryStatus, formatDateTime, isPaymentSettled, naira } from "@/lib/app/format";
import { isTakingOffers } from "@/lib/app/negotiation";
import { deliveries } from "@/lib/app/services";
import { deliveredCount, dropoffSummary, hasStops } from "@/lib/app/stops";
import { AlreadyPaidError, startCheckout } from "@/lib/app/checkout";
import type { Delivery } from "@/lib/app/types";
import { Button, ReasonModal, StatusBadge } from "../ui";
import { ConfirmReceiptModal } from "./ConfirmReceiptModal";

/** A customer's deliveries with the same per-status actions as the mobile app. */
export function DeliveryList({ items, onChanged }: { items: Delivery[]; onChanged: () => void }) {
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);

  const pay = async (d: Delivery) => {
    setPayingId(d._id);
    try {
      await startCheckout({ deliveryId: d._id }, { returnTo: `/app/deliveries/${d._id}` });
    } catch (e) {
      if (e instanceof AlreadyPaidError) {
        toast.success("This delivery is already paid.");
        onChanged();
      } else {
        toast.error(e instanceof Error ? e.message : "We couldn't open the payment page.");
      }
      setPayingId(null);
    }
  };

  return (
    <>
      <ul className="divide-y divide-brand-hairline overflow-hidden rounded-lg border border-brand-hairline">
        {items.map((d) => {
          const meta = customerDeliveryStatus(d);
          const takingOffers = isTakingOffers(d);
          const unpaid = !isPaymentSettled(d);
          const canPay = d.status === "created" && unpaid && !takingOffers;
          // Once a stop is delivered the server refuses to cancel (STOPS_ALREADY_DELIVERED).
          const canCancel = d.status === "created" || (d.status === "rescue_requested" && deliveredCount(d) === 0);
          const canConfirm = d.status === "delivered";
          const hasActions = canPay || canCancel || canConfirm;

          return (
            <li key={d._id} className="bg-white">
              <Link
                href={`/app/deliveries/${d._id}`}
                className="flex items-start gap-4 px-4 py-4 transition-colors hover:bg-brand-canvas-soft/60 sm:px-5"
              >
                <RouteStops pickup={d.pickup?.address} dropoff={dropoffSummary(d)} className="flex-1" />
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                  <span className="text-xs text-brand-ink-faint">{formatDateTime(d.createdAt)}</span>
                  {d.fare?.totalFare ? <span className="text-sm font-medium tabular-nums">{naira(d.fare.totalFare)}</span> : null}
                </div>
                <ChevronRight aria-hidden className="mt-0.5 hidden size-4 shrink-0 text-brand-ink-faint sm:block" />
              </Link>
              {hasActions && (
                <div className="flex flex-wrap gap-2 px-4 pb-4 sm:px-5">
                  {canConfirm && (
                    <Button size="sm" onClick={() => setConfirmId(d._id)}>
                      Confirm receipt
                    </Button>
                  )}
                  {takingOffers && (
                    <Link href={`/app/deliveries/${d._id}`} className="dash-btn dash-btn-primary dash-btn-sm">
                      See offers
                    </Link>
                  )}
                  {canPay && (
                    <Button size="sm" loading={payingId === d._id} onClick={() => pay(d)}>
                      Pay now
                    </Button>
                  )}
                  {canCancel && (
                    <Button size="sm" variant="danger-outline" onClick={() => setCancelId(d._id)}>
                      Cancel
                    </Button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <ReasonModal
        open={!!cancelId}
        onClose={() => setCancelId(null)}
        title="Cancel delivery?"
        description="This can't be undone."
        confirmLabel="Cancel delivery"
        cancelLabel="Keep delivery"
        placeholder="Why are you cancelling?"
        onConfirm={async (reason) => {
          if (!cancelId) return;
          try {
            const res = await deliveries.cancel(cancelId, reason || "Cancelled by customer");
            if (!res.success) throw new Error(res.message || "We couldn't cancel this delivery.");
          } catch (e) {
            throw new Error(errorMessage(e, "We couldn't cancel this delivery."));
          }
          setCancelId(null);
          toast.success("Delivery cancelled.");
          onChanged();
        }}
      />

      <ConfirmReceiptModal
        deliveryId={confirmId}
        open={!!confirmId}
        several={hasStops(items.find((d) => d._id === confirmId))}
        onClose={() => setConfirmId(null)}
        onDone={() => {
          setConfirmId(null);
          onChanged();
        }}
      />
    </>
  );
}
