"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Banknote, CreditCard } from "lucide-react";
import { RouteStops } from "@/components/dashboard/primitives";
import { errorMessage } from "@/lib/app/api";
import { humanize, naira } from "@/lib/app/format";
import { activeJobFromError, activeJobHref, apiCode, capacityFromError, riderApi, rideStopCoords } from "@/lib/app/rider-api";
import { toWorkBlock, useRider } from "@/lib/app/rider-runtime";
import { Button, Modal, Notice, StatusBadge } from "../ui";
import { RouteMap } from "../RouteMap";

/** Incoming delivery or ride offer, shown over any rider page while online. */
export function RequestModal() {
  const { offer, dismissOffer, refreshJobs, noteActiveJob, activeJobs } = useRider();
  const router = useRouter();
  const [busy, setBusy] = useState<"accept" | "decline" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [waiting, setWaiting] = useState(false);

  const id = offer?.job._id;
  useEffect(() => {
    setError(null);
    setWaiting(false);
  }, [id]);

  if (!offer) return null;

  const isRide = offer.kind === "ride";
  const job = offer.job;

  const accept = async () => {
    setBusy("accept");
    setError(null);
    setWaiting(false);
    try {
      if (isRide) await riderApi.acceptRide(job._id);
      else await riderApi.acceptDelivery(job._id);
      dismissOffer(job._id);
      await refreshJobs();
      router.push(isRide ? `/app/rider/rides/${job._id}` : `/app/rider/deliveries/${job._id}`);
    } catch (e) {
      const code = apiCode(e);
      const busyWith = activeJobFromError(e);
      if (busyWith) {
        // One job at a time: close the offer and point the rider back to what they're on.
        toast.error(errorMessage(e), { action: { label: "Open job", onClick: () => router.push(activeJobHref(busyWith)) } });
        noteActiveJob(busyWith);
        return;
      }
      const capacity = capacityFromError(e);
      if (capacity) {
        // Too far from current jobs, or full: this offer isn't for this rider right now.
        toast.error(capacity.message);
        dismissOffer(job._id);
        refreshJobs();
        return;
      }
      if (code === "SCHEDULED_USE_CLAIM") {
        toast.error(errorMessage(e), { action: { label: "Scheduled jobs", onClick: () => router.push("/app/rider/scheduled") } });
        dismissOffer(job._id);
        return;
      }
      if (code === "NOT_OFFERED_YET") {
        // Not this rider's wave yet; keep the card and let them try again shortly.
        setWaiting(true);
      } else if (code === "RIDE_TAKEN") {
        setError("Another rider accepted this one first.");
        window.setTimeout(() => dismissOffer(job._id), 1800);
      } else if (toWorkBlock(e)) {
        setError(errorMessage(e));
      } else {
        setError(errorMessage(e, "We couldn't accept this job. It may have been taken."));
      }
    } finally {
      setBusy(null);
    }
  };

  const decline = async () => {
    setBusy("decline");
    try {
      if (isRide) await riderApi.declineRide(job._id);
      else await riderApi.declineDelivery(job._id);
    } catch {
      // Hiding it locally is enough if the server call fails (NOT_OPEN etc.).
    } finally {
      dismissOffer(job._id);
      setBusy(null);
    }
  };

  // Normalise the two shapes for display.
  const pickup = isRide ? rideStopCoords(offer.job.pickup) : offer.job.pickup;
  const dropoff = isRide ? rideStopCoords(offer.job.dropoff) : offer.job.dropoff;
  const fare = isRide ? offer.job.estimatedFare : offer.job.fare?.totalFare;
  const tripKm = isRide ? (offer.job.estimatedDistance ?? 0) / 1000 : offer.job.estimatedDistanceKm ?? 0;
  const tripMin = isRide ? Math.round((offer.job.estimatedDuration ?? 0) / 60) : offer.job.estimatedDurationMin ?? 0;
  const toPickupKm = isRide ? offer.job.distanceToPickupKm : offer.job.distanceFromDriver;
  const method = offer.job.payment?.method;
  const cash = method === "cash";

  return (
    <Modal
      open
      onClose={() => dismissOffer(job._id)}
      title={isRide ? "New ride request" : "New delivery request"}
      description={
        activeJobs.length
          ? `Near your current job${activeJobs.length === 1 ? "" : "s"}${toPickupKm != null ? ` · ${toPickupKm.toFixed(1)} km to pickup` : ""}`
          : toPickupKm != null
            ? `${toPickupKm.toFixed(1)} km to pickup`
            : "Accept to head to the pickup."
      }
      footer={
        <>
          <Button variant="secondary" onClick={decline} loading={busy === "decline"} disabled={!!busy}>
            Decline
          </Button>
          <Button onClick={accept} loading={busy === "accept"} disabled={!!busy}>
            {waiting ? "Try again" : "Accept"}
          </Button>
        </>
      }
    >
      <RouteMap pickup={pickup} dropoff={dropoff} className="mb-4 h-44 rounded-md border border-brand-hairline" />
      <div className="mb-3 flex flex-wrap gap-1.5">
        <StatusBadge tone={cash ? "warning" : "success"}>
          {cash ? <Banknote aria-hidden className="size-3.5" /> : <CreditCard aria-hidden className="size-3.5" />}
          {cash ? "Cash — collect at drop-off" : "Paid in app"}
        </StatusBadge>
        {isRide && offer.job.vehicleType && <StatusBadge>{humanize(offer.job.vehicleType)}</StatusBadge>}
        {!isRide && offer.job.itemDetails?.type && <StatusBadge>{humanize(offer.job.itemDetails.type)}</StatusBadge>}
      </div>
      <RouteStops pickup={offer.job.pickup?.address} dropoff={offer.job.dropoff?.address} />
      <dl className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-md border border-brand-hairline bg-brand-hairline text-center">
        <div className="bg-white px-2 py-3">
          <dt className="text-xs text-brand-ink-muted">Trip</dt>
          <dd className="mt-0.5 font-semibold tabular-nums">{tripKm ? `${tripKm.toFixed(1)} km` : "–"}</dd>
        </div>
        <div className="bg-white px-2 py-3">
          <dt className="text-xs text-brand-ink-muted">Time</dt>
          <dd className="mt-0.5 font-semibold tabular-nums">{tripMin ? `${tripMin} min` : "–"}</dd>
        </div>
        <div className="bg-white px-2 py-3">
          <dt className="text-xs text-brand-ink-muted">Fare</dt>
          <dd className="mt-0.5 font-semibold tabular-nums">{naira(fare)}</dd>
        </div>
      </dl>
      {waiting && (
        <Notice tone="info" className="mt-4">
          This was offered to riders closer by first. It opens to you in a few seconds if they don&apos;t accept.
        </Notice>
      )}
      {error && (
        <Notice tone="danger" className="mt-4">
          {error}
        </Notice>
      )}
    </Modal>
  );
}
