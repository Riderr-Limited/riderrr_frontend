"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, LifeBuoy, MessageSquare, Navigation, Phone, XCircle } from "lucide-react";
import { toast } from "sonner";
import { RouteStops } from "@/components/dashboard/primitives";
import { RouteMap } from "@/components/app/RouteMap";
import { StopList } from "@/components/app/StopList";
import { OfflineDuringJobNotice } from "@/components/app/rider/kit";
import { HandoverCodeModal } from "@/components/app/rider/HandoverCodeModal";
import { Button, KeyValue, Modal, Notice, PageLoader, ReasonModal, StatusBadge } from "@/components/app/ui";
import { errorMessage } from "@/lib/app/api";
import { formatDateTime, humanize, naira, riderDeliveryStatus, shortRef } from "@/lib/app/format";
import { directionsUrl } from "@/lib/app/maps";
import { useRider } from "@/lib/app/rider-runtime";
import { apiCode, riderApi } from "@/lib/app/rider-api";
import { currentStop, hasStops, shortAddress, stopsOf } from "@/lib/app/stops";

export default function RiderDeliveryPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { allDeliveries, deliveriesLoaded, refreshDeliveries, refreshJobs, location } = useRider();
  const delivery = allDeliveries.find((d) => d._id === id) ?? null;
  const [acting, setActing] = useState(false);
  const [confirmStep, setConfirmStep] = useState<"pickup" | "deliver" | null>(null);
  const [codeStep, setCodeStep] = useState<"pickup" | "deliver" | null>(null);
  const [codeRequired, setCodeRequired] = useState(false);
  const [rescueOpen, setRescueOpen] = useState(false);
  const [rescueReason, setRescueReason] = useState("");
  const [rescueDetails, setRescueDetails] = useState("");
  const [rescueBusy, setRescueBusy] = useState(false);
  const [rescueError, setRescueError] = useState<string | null>(null);
  const [rescueSent, setRescueSent] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [switching, setSwitching] = useState<string | null>(null);

  // Keep this delivery fresh while the page is open.
  useEffect(() => {
    refreshDeliveries();
    const t = window.setInterval(() => {
      if (document.visibilityState === "visible") refreshDeliveries();
    }, 10000);
    return () => window.clearInterval(t);
  }, [refreshDeliveries]);

  if (!delivery) {
    if (!deliveriesLoaded) return <PageLoader label="Loading delivery" />;
    return (
      <div className="mx-auto max-w-md py-10">
        <Notice tone="info">This delivery isn&apos;t assigned to you, or it has been closed.</Notice>
        <Link href="/app/rider/jobs" className="mt-4 inline-block text-sm text-brand-primary hover:underline">
          Back to jobs
        </Link>
      </div>
    );
  }

  const status = delivery.status;
  const meta = riderDeliveryStatus(status);
  const toPickup = status === "assigned" || status === "created";
  const inTransit = status === "picked_up";
  const done = ["delivered", "completed", "cancelled"].includes(status);
  const target = toPickup ? delivery.pickup : delivery.dropoff;
  const customerPhone = delivery.customerPhone || delivery.pickup?.phone;
  const dropoffPhone = delivery.dropoff?.phone || delivery.recipientPhone;

  // Several drop-offs: `dropoff` is the one to do now; it moves on after each delivery.
  const multi = hasStops(delivery);
  const stops = stopsOf(delivery);
  const stop = currentStop(delivery);

  const afterStep = async (pickedUp: boolean, result?: Awaited<ReturnType<typeof riderApi.delivered>>["data"]) => {
    if (!pickedUp && result?.allDelivered === false) {
      const left = result.stopsRemaining ?? 0;
      const next = result.delivery?.recipientName || shortAddress(result.delivery?.dropoff?.address);
      toast.success(`Delivered. ${left} ${left === 1 ? "stop" : "stops"} left.${next ? ` Next: ${next}.` : ""}`);
    } else if (pickedUp) toast.success(multi ? "Marked as picked up. Head to the first stop." : "Marked as picked up. Head to the drop-off.");
    else
      toast.success(
        delivery.payment?.method === "cash"
          ? "Delivery completed. Riderr's commission on this cash job is added to what you owe."
          : "Delivery completed. You're paid once the customer confirms receipt.",
      );
    setConfirmStep(null);
    setCodeStep(null);
    // Finishing a job frees a slot, so refresh what the rider can take next as well.
    await refreshJobs();
  };

  /** Plain confirm, for deliveries booked before handover codes. Switches to code entry if the server asks for one. */
  const advance = async () => {
    setActing(true);
    try {
      const res = toPickup ? null : await riderApi.delivered(delivery._id);
      if (toPickup) await riderApi.pickedUp(delivery._id);
      await afterStep(toPickup, res?.data);
    } catch (e) {
      if (apiCode(e) === "CODE_REQUIRED") {
        setCodeRequired(true);
        setCodeStep(confirmStep);
        setConfirmStep(null);
      } else {
        toast.error(errorMessage(e, "We couldn't update this delivery."));
      }
    } finally {
      setActing(false);
    }
  };

  /** With the customer's code (or scanned QR). Errors go back to the code screen. */
  const advanceWithCode = async (code: string) => {
    if (codeStep === "pickup") {
      await riderApi.pickedUp(delivery._id, code);
      await afterStep(true);
    } else {
      const res = await riderApi.delivered(delivery._id, code);
      await afterStep(false, res.data);
    }
  };

  const goToStop = async (stopId: string) => {
    setSwitching(stopId);
    try {
      await riderApi.setNextStop(delivery._id, stopId);
      await refreshDeliveries();
      toast.success("Next stop changed.");
    } catch (e) {
      toast.error(errorMessage(e, "We couldn't change the next stop."));
      refreshDeliveries();
    } finally {
      setSwitching(null);
    }
  };

  // Deliveries with handover codes need the pickup and delivery codes.
  const needsCode = codeRequired || !!delivery.handover;
  const beginStep = (step: "pickup" | "deliver") => (needsCode ? setCodeStep(step) : setConfirmStep(step));


  const sendRescue = async () => {
    if (!rescueReason.trim()) return setRescueError("Tell us what happened.");
    setRescueBusy(true);
    setRescueError(null);
    try {
      const res = await riderApi.requestHelp(delivery._id, {
        reason: rescueReason.trim(),
        details: rescueDetails.trim() || undefined,
        currentLat: location?.lat,
        currentLng: location?.lng,
      });
      if (!res.success) throw new Error(res.message);
      setRescueSent(true);
      setRescueOpen(false);
      toast.success("Help requested. We're sending another rider to take over.");
      refreshDeliveries();
    } catch (e) {
      setRescueError(errorMessage(e, "We couldn't send your request."));
    } finally {
      setRescueBusy(false);
    }
  };

  return (
    <>
      <div className="mb-5 flex items-center gap-3">
        <button type="button" onClick={() => router.back()} className="dash-icon-btn -ml-1.5" aria-label="Back">
          <ArrowLeft className="size-4" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-semibold tracking-tight">Delivery #{shortRef(delivery._id)}</h1>
          <p className="text-[13px] text-brand-ink-muted">{formatDateTime(delivery.createdAt)}</p>
        </div>
        <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <RouteMap
          pickup={delivery.pickup}
          dropoff={delivery.dropoff}
          stops={stops}
          self={location}
          className="h-64 rounded-lg border border-brand-hairline sm:h-80 lg:h-[460px]"
        />

        <div className="space-y-5">
          {(toPickup || inTransit) && <OfflineDuringJobNotice />}
          {!done && target && (
            <div className="rounded-lg border border-brand-hairline p-4">
              <p className="dash-eyebrow">{toPickup ? "Next: pick up from" : multi && stop ? `Stop ${stop.order} of ${stops.length}: deliver to` : "Next: deliver to"}</p>
              <p className="mt-1 text-sm font-medium">{target.address}</p>
              {target.name && <p className="text-[13px] text-brand-ink-muted">{target.name}</p>}
              {target.instructions && <p className="mt-1 text-[13px] text-brand-ink-muted">{target.instructions}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={directionsUrl(target.lat, target.lng)} target="_blank" rel="noreferrer" className="dash-btn dash-btn-secondary dash-btn-sm">
                  <Navigation aria-hidden className="size-3.5" />
                  Directions
                </a>
                {(toPickup ? customerPhone : dropoffPhone) && (
                  <a href={`tel:${toPickup ? customerPhone : dropoffPhone}`} className="dash-btn dash-btn-secondary dash-btn-sm">
                    <Phone aria-hidden className="size-3.5" />
                    Call
                  </a>
                )}
                <Link href={`/app/chat/${delivery._id}?name=Customer`} className="dash-btn dash-btn-secondary dash-btn-sm">
                  <MessageSquare aria-hidden className="size-3.5" />
                  Message customer
                </Link>
              </div>
              <Button className="mt-4" size="lg" block onClick={() => beginStep(toPickup ? "pickup" : "deliver")}>
                {toPickup ? "I've picked it up" : multi && stop ? `Mark stop ${stop.order} as delivered` : "Mark as delivered"}
              </Button>
            </div>
          )}

          {done && (
            <Notice tone="success">
              <p className="font-medium">{status === "cancelled" ? "This delivery was cancelled." : "Delivered."}</p>
              {status === "delivered" && <p className="mt-0.5">Waiting for the customer to confirm receipt.</p>}
            </Notice>
          )}

          {status === "rescue_requested" && <Notice tone="warning">Help requested. Another rider is being sent to take over this delivery.</Notice>}

          <div className="rounded-lg border border-brand-hairline p-4">
            {multi ? (
              <StopList
                pickup={delivery.pickup?.address}
                stops={stops}
                currentId={done ? undefined : stop?._id}
                extra={(s) =>
                  done || s.status === "delivered" ? null : (
                    <div className="mt-1 flex flex-wrap gap-x-4 text-[13px] font-medium text-brand-primary">
                      {s.phone && (
                        <a href={`tel:${s.phone}`} className="hover:underline">
                          Call {s.phone}
                        </a>
                      )}
                      {inTransit && s._id && s._id !== stop?._id && (
                        <button type="button" className="hover:underline disabled:opacity-60" disabled={!!switching} onClick={() => goToStop(s._id!)}>
                          {switching === s._id ? "Changing…" : "Go here next"}
                        </button>
                      )}
                    </div>
                  )
                }
              />
            ) : (
              <RouteStops pickup={delivery.pickup?.address} dropoff={delivery.dropoff?.address} />
            )}
            <div className="mt-3 divide-y divide-brand-hairline border-t border-brand-hairline">
              <KeyValue label="Customer">
                {delivery.customerName || delivery.pickup?.name || "—"}
                {customerPhone && (
                  <>
                    {" · "}
                    <a href={`tel:${customerPhone}`} className="text-brand-primary hover:underline">
                      {customerPhone}
                    </a>
                  </>
                )}
              </KeyValue>
              {!multi && dropoffPhone && (
                <KeyValue label="Recipient">
                  <a href={`tel:${dropoffPhone}`} className="text-brand-primary hover:underline">
                    {dropoffPhone}
                  </a>
                </KeyValue>
              )}
              {(delivery.itemType || delivery.itemDetails?.type) && <KeyValue label="Item">{delivery.itemType ?? delivery.itemDetails?.type}</KeyValue>}
              <KeyValue label="Payment">{delivery.payment?.method ? humanize(delivery.payment.method) : "—"}</KeyValue>
              <KeyValue label="You receive" strong>
                {naira(delivery.fare?.totalFare)}
              </KeyValue>
              {delivery.estimatedDistanceKm ? <KeyValue label="Distance">{delivery.estimatedDistanceKm.toFixed(1)} km</KeyValue> : null}
              {delivery.estimatedDurationMin ? <KeyValue label="Duration">{delivery.estimatedDurationMin} min</KeyValue> : null}
            </div>
          </div>

          {toPickup && (
            <Button variant="danger-outline" block onClick={() => setCancelOpen(true)}>
              <XCircle aria-hidden className="size-4" />
              Can&apos;t do this job
            </Button>
          )}

          {inTransit && (
            <Button
              variant="secondary"
              block
              disabled={rescueSent}
              onClick={() => {
                setRescueReason("");
                setRescueDetails("");
                setRescueError(null);
                setRescueOpen(true);
              }}
            >
              {rescueSent ? <CheckCircle2 aria-hidden className="size-4 text-emerald-600" /> : <LifeBuoy aria-hidden className="size-4" />}
              {rescueSent ? "Help requested" : "Need help"}
            </Button>
          )}
        </div>
      </div>

      <Modal
        open={!!confirmStep}
        onClose={() => !acting && setConfirmStep(null)}
        title={confirmStep === "pickup" ? "Confirm pickup" : "Confirm delivery"}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmStep(null)} disabled={acting}>
              Not yet
            </Button>
            <Button onClick={advance} loading={acting}>
              {confirmStep === "pickup" ? "Picked up" : "Delivered"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-brand-ink-secondary">
          {confirmStep === "pickup"
            ? "Only confirm once you have the package with you."
            : multi
              ? `Only confirm once ${stop?.name || "this recipient"} has their package.`
              : "Only confirm once the package is with the recipient. The customer will be asked to confirm receipt."}
        </p>
        {confirmStep === "deliver" && delivery.payment?.method === "cash" && (
          <Notice tone="warning" className="mt-3">
            Collect {naira(delivery.fare?.totalFare)} in cash before confirming.
          </Notice>
        )}
      </Modal>

      <HandoverCodeModal
        open={!!codeStep}
        stage={codeStep === "pickup" ? "pickup" : "dropoff"}
        deliveryId={delivery._id}
        recipient={multi ? stop?.name : undefined}
        cashToCollect={delivery.payment?.method === "cash" ? delivery.fare?.totalFare : undefined}
        onClose={() => setCodeStep(null)}
        submit={advanceWithCode}
      />

      <ReasonModal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel this delivery?"
        description="It goes to another rider. Cancelling lowers your reliability, so you'll be offered jobs later."
        placeholder="e.g. Bike broke down"
        required
        confirmLabel="Cancel delivery"
        cancelLabel="Keep the job"
        onConfirm={async (reason) => {
          try {
            const res = await riderApi.cancelDelivery(delivery._id, reason);
            toast.success(res.data?.redispatched === false ? "Delivery cancelled." : "Cancelled. The delivery has gone to another rider.");
            setCancelOpen(false);
            await refreshDeliveries();
            router.replace("/app/rider");
          } catch (e) {
            if (apiCode(e) === "ITEM_PICKED_UP") {
              throw new Error("You've already picked this up, so it can't be cancelled. Finish it, or use Need help if something's wrong.");
            }
            throw new Error(errorMessage(e, "We couldn't cancel this delivery."));
          }
        }}
      />

      <Modal
        open={rescueOpen}
        onClose={() => !rescueBusy && setRescueOpen(false)}
        title="Request help"
        description="For a breakdown or accident after pickup. Another rider will be sent to take over."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRescueOpen(false)} disabled={rescueBusy}>
              Cancel
            </Button>
            <Button variant="danger" onClick={sendRescue} loading={rescueBusy}>
              Send request
            </Button>
          </>
        }
      >
        <label htmlFor="rescue-reason" className="dash-label">
          What happened?
        </label>
        <input
          id="rescue-reason"
          className="dash-input"
          maxLength={100}
          placeholder="e.g. Flat tyre, accident, breakdown"
          value={rescueReason}
          onChange={(e) => setRescueReason(e.target.value)}
        />
        <label htmlFor="rescue-details" className="dash-label mt-4">
          Details <span className="font-normal text-brand-ink-faint">(optional)</span>
        </label>
        <textarea
          id="rescue-details"
          className="dash-input min-h-20 resize-y"
          maxLength={200}
          placeholder="A landmark near you, what you need"
          value={rescueDetails}
          onChange={(e) => setRescueDetails(e.target.value)}
        />
        {!location && <p className="mt-2 text-xs text-brand-ink-faint">Your location isn&apos;t available, so it won&apos;t be included.</p>}
        {rescueError && (
          <Notice tone="danger" className="mt-3">
            {rescueError}
          </Notice>
        )}
      </Modal>
    </>
  );
}
