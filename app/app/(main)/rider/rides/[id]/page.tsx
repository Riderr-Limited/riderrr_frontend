"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Navigation, Phone, XCircle } from "lucide-react";
import { RouteStops } from "@/components/dashboard/primitives";
import { RouteMap } from "@/components/app/RouteMap";
import { OfflineDuringJobNotice } from "@/components/app/rider/kit";
import { Button, KeyValue, Modal, Notice, PageLoader, ReasonModal, StatusBadge } from "@/components/app/ui";
import { errorMessage } from "@/lib/app/api";
import { formatDateTime, humanize, naira, rideStatus, shortRef } from "@/lib/app/format";
import { useResource } from "@/lib/app/hooks";
import { directionsUrl } from "@/lib/app/maps";
import { apiCode, riderApi, rideStopCoords, type Ride, type RidePayout } from "@/lib/app/rider-api";
import { useRider } from "@/lib/app/rider-runtime";

type Step = "arrive" | "start" | "complete";

export default function RiderRidePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { location, refreshRide } = useRider();
  const { data: ride, setData, loading, error, reload } = useResource<Ride>(() => riderApi.ride(id), { pollMs: 10000 });
  const [confirm, setConfirm] = useState<Step | null>(null);
  const [busy, setBusy] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [payout, setPayout] = useState<RidePayout | null>(null);

  if (loading && !ride) return <PageLoader label="Loading ride" />;
  if (!ride) {
    return (
      <div className="mx-auto max-w-md py-10">
        <Notice tone="danger">{error ?? "We couldn't find this ride."}</Notice>
        <Link href="/app/rider/jobs?tab=rides" className="mt-4 inline-block text-sm text-brand-primary hover:underline">
          Back to jobs
        </Link>
      </div>
    );
  }

  const status = ride.status;
  const meta = rideStatus(status);
  const toPickup = status === "assigned" || status === "accepted";
  const atPickup = status === "arrived";
  const onTrip = ["started", "picked_up", "ongoing"].includes(status);
  const done = status === "completed" || status === "cancelled";
  const pickup = rideStopCoords(ride.pickup);
  const dropoff = rideStopCoords(ride.dropoff);
  const target = toPickup || atPickup ? pickup : dropoff;
  const customer = typeof ride.customerId === "object" && ride.customerId ? ride.customerId : null;
  const customerName = customer?.name ?? ride.customerName;
  const customerPhone = customer?.phone ?? ride.customerPhone;
  const fare = ride.actualFare ?? ride.estimatedFare;
  const cash = ride.payment?.method === "cash";

  const run = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      if (confirm === "arrive") {
        await riderApi.arrived(ride._id);
        toast.success("Customer told you've arrived.");
      } else if (confirm === "start") {
        await riderApi.startTrip(ride._id);
        toast.success("Trip started.");
      } else {
        const res = await riderApi.completeTrip(ride._id);
        setPayout(res.payout ?? null);
        toast.success("Trip completed.");
      }
      setConfirm(null);
      await Promise.all([reload(true), refreshRide()]);
    } catch (e) {
      toast.error(errorMessage(e, "We couldn't update this ride."));
    } finally {
      setBusy(false);
    }
  };

  const primary: { step: Step; label: string } | null = toPickup
    ? { step: "arrive", label: "I've arrived" }
    : atPickup
      ? { step: "start", label: "Start trip" }
      : onTrip
        ? { step: "complete", label: "Complete trip" }
        : null;

  return (
    <>
      <div className="mb-5 flex items-center gap-3">
        <button type="button" onClick={() => router.back()} className="dash-icon-btn -ml-1.5" aria-label="Back">
          <ArrowLeft className="size-4" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-semibold tracking-tight">Ride {ride.referenceId ?? `#${shortRef(ride._id)}`}</h1>
          <p className="text-[13px] text-brand-ink-muted">{formatDateTime(ride.requestedAt ?? ride.createdAt)}</p>
        </div>
        <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <RouteMap pickup={pickup} dropoff={dropoff} self={location} className="h-64 rounded-lg border border-brand-hairline sm:h-80 lg:h-[460px]" />

        <div className="space-y-5">
          {!done && <OfflineDuringJobNotice />}
          {!done && (
            <div className="rounded-lg border border-brand-hairline p-4">
              <p className="dash-eyebrow">{toPickup ? "Next: pick up the customer at" : atPickup ? "Waiting for the customer at" : "Next: drop off at"}</p>
              <p className="mt-1 text-sm font-medium">{toPickup || atPickup ? ride.pickup?.address : ride.dropoff?.address}</p>
              {(toPickup || atPickup ? ride.pickup?.landmark : ride.dropoff?.landmark) && (
                <p className="text-[13px] text-brand-ink-muted">Landmark: {toPickup || atPickup ? ride.pickup?.landmark : ride.dropoff?.landmark}</p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                {target && (
                  <a href={directionsUrl(target.lat, target.lng)} target="_blank" rel="noreferrer" className="dash-btn dash-btn-secondary dash-btn-sm">
                    <Navigation aria-hidden className="size-3.5" />
                    Directions
                  </a>
                )}
                {customerPhone && (
                  <a href={`tel:${customerPhone}`} className="dash-btn dash-btn-secondary dash-btn-sm">
                    <Phone aria-hidden className="size-3.5" />
                    Call customer
                  </a>
                )}
              </div>
              {primary && (
                <Button className="mt-4" size="lg" block onClick={() => setConfirm(primary.step)}>
                  {primary.label}
                </Button>
              )}
              {toPickup && (
                <button type="button" onClick={() => setConfirm("start")} className="mt-2 w-full text-center text-[13px] text-brand-ink-muted hover:text-brand-ink">
                  Customer already with you? Start the trip
                </button>
              )}
            </div>
          )}

          {payout && (
            <Notice tone="success">
              {payout.method === "cash" ? (
                <>
                  <p className="font-medium">Collect {naira(fare)} in cash.</p>
                  {payout.commissionOwed ? <p className="mt-0.5">Riderr&apos;s {naira(payout.commissionOwed)} commission is added to what you owe.</p> : null}
                </>
              ) : payout.status === "paid" ? (
                <>
                  <p className="font-medium">{naira(payout.amount)} sent to your bank.</p>
                  {payout.commissionDeducted ? <p className="mt-0.5">{naira(payout.commissionDeducted)} of cash commission was deducted.</p> : null}
                </>
              ) : (
                <p>{payout.error ?? "Your payout is being processed and will be retried if needed."}</p>
              )}
            </Notice>
          )}

          {done && !payout && <Notice tone={status === "completed" ? "success" : "info"}>{status === "completed" ? "Trip completed." : "This ride was cancelled."}</Notice>}

          <div className="rounded-lg border border-brand-hairline p-4">
            <RouteStops pickup={ride.pickup?.address} dropoff={ride.dropoff?.address} />
            <div className="mt-3 divide-y divide-brand-hairline border-t border-brand-hairline">
              <KeyValue label="Customer">
                {customerName || "—"}
                {customerPhone && (
                  <>
                    {" · "}
                    <a href={`tel:${customerPhone}`} className="text-brand-primary hover:underline">
                      {customerPhone}
                    </a>
                  </>
                )}
              </KeyValue>
              <KeyValue label="Payment">{cash ? "Cash — collect at drop-off" : "Paid in app"}</KeyValue>
              <KeyValue label="Fare" strong>
                {naira(fare)}
              </KeyValue>
              {ride.estimatedDistance ? <KeyValue label="Distance">{(ride.estimatedDistance / 1000).toFixed(1)} km</KeyValue> : null}
              {ride.estimatedDuration ? <KeyValue label="Duration">{Math.round(ride.estimatedDuration / 60)} min</KeyValue> : null}
              {ride.vehicleType && <KeyValue label="Vehicle">{humanize(ride.vehicleType)}</KeyValue>}
            </div>
          </div>

          {(toPickup || atPickup) && (
            <Button variant="danger-outline" block onClick={() => setCancelOpen(true)}>
              <XCircle aria-hidden className="size-4" />
              Can&apos;t do this ride
            </Button>
          )}
        </div>
      </div>

      <Modal
        open={!!confirm}
        onClose={() => !busy && setConfirm(null)}
        title={confirm === "arrive" ? "At the pickup?" : confirm === "start" ? "Start the trip?" : "Complete the trip?"}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)} disabled={busy}>
              Not yet
            </Button>
            <Button onClick={run} loading={busy}>
              {confirm === "arrive" ? "I've arrived" : confirm === "start" ? "Start trip" : "Complete trip"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-brand-ink-secondary">
          {confirm === "arrive"
            ? "We'll let the customer know you're waiting."
            : confirm === "start"
              ? "Only start once the customer is with you. After this the ride can't be cancelled."
              : "Only complete once you've reached the drop-off."}
        </p>
        {confirm === "complete" && cash && (
          <Notice tone="warning" className="mt-3">
            Collect {naira(fare)} in cash.
          </Notice>
        )}
      </Modal>

      <ReasonModal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel this ride?"
        description="It goes to another rider. Cancelling lowers your reliability, so you'll be offered jobs later."
        placeholder="e.g. Vehicle broke down"
        required
        confirmLabel="Cancel ride"
        cancelLabel="Keep the ride"
        onConfirm={async (reason) => {
          try {
            const res = await riderApi.cancelRide(ride._id, reason);
            toast.success(res.data?.redispatched === false ? "Ride cancelled." : "Cancelled. The ride has gone to another rider.");
            setCancelOpen(false);
            setData({ ...ride, status: "cancelled" });
            await refreshRide();
            router.replace("/app/rider");
          } catch (e) {
            if (apiCode(e) === "TRIP_IN_PROGRESS") throw new Error("The trip has started, so it can't be cancelled. Finish the trip.");
            throw new Error(errorMessage(e, "We couldn't cancel this ride."));
          }
        }}
      />
    </>
  );
}
