"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import React, { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Bike, CheckCircle2, Circle, KeyRound, Phone, Webhook, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { RouteMap } from "@/components/app/RouteMap";
import { Button, Modal, Notice, PageLoader, StatusBadge } from "@/components/app/ui";
import { Card, CopyText, QrImage } from "@/components/portal/kit";
import { useQueryParam } from "@/lib/app/hooks";
import { usePortalAccount } from "@/lib/portal/account";
import { toPortalError } from "@/lib/portal/api";
import { ACTIVE_STATUSES, cancellationFee, deliveryStatus, formatDateTime, naira, timeAgo } from "@/lib/portal/format";
import { useLoad } from "@/lib/portal/hooks";
import { cancelDelivery, getDelivery, getDeliveryCodes } from "@/lib/portal/services";
import type { Delivery, DeliveryCodes, Mode } from "@/lib/portal/types";

export default function DeliveryDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const { mode: headerMode } = usePortalAccount();
  const queryMode = useQueryParam("mode");
  const mode: Mode = queryMode === "live" || queryMode === "test" ? queryMode : headerMode;

  const [showCodes, setShowCodes] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Refresh every 30 s while the delivery is moving (the rider's location changes); stop once it's final.
  const delivery = useLoad(() => getDelivery(mode, id), [mode, id], {
    pollMs: (current) => (!current || ACTIVE_STATUSES.includes(current.status) ? 30000 : null),
  });
  const d = delivery.data;
  const active = !!d && ACTIVE_STATUSES.includes(d.status);

  if (delivery.loading && !d) return <PageLoader label="Loading delivery" />;

  if (!d) {
    return (
      <>
        <BackLink />
        <Notice tone="danger">
          {delivery.errorCode === "DELIVERY_NOT_FOUND"
            ? `We couldn't find this delivery in ${mode} mode. Test and live deliveries are kept apart: check the mode switch.`
            : delivery.error}{" "}
          <button type="button" className="font-medium underline" onClick={() => delivery.reload()}>
            Retry
          </button>
        </Notice>
      </>
    );
  }

  const s = deliveryStatus(d.status);
  const fee = cancellationFee(d.status, d.fee.amount);
  const rider = d.rider?.location ? { lat: d.rider.location.lat, lng: d.rider.location.lng } : null;
  const pickup = d.pickup?.lat != null && d.pickup?.lng != null ? { lat: d.pickup.lat, lng: d.pickup.lng } : null;
  const dropoff = d.dropoff?.lat != null && d.dropoff?.lng != null ? { lat: d.dropoff.lat, lng: d.dropoff.lng } : null;

  return (
    <>
      <BackLink />
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight">{d.merchantOrderRef || d.referenceId}</h1>
            <StatusBadge tone={s.tone}>{s.label}</StatusBadge>
            <StatusBadge tone={d.livemode ? "success" : "warning"} className="before:hidden">
              {d.livemode ? "Live" : "Test"}
            </StatusBadge>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-brand-ink-muted">
            <span className="flex items-center gap-1">
              Reference <CopyText value={d.referenceId} />
            </span>
            <span className="flex items-center gap-1">
              ID <CopyText value={d.id} />
            </span>
            {active && <span>Updates every 30 seconds</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setShowCodes(true)}>
            <KeyRound aria-hidden className="size-4" />
            Delivery code
          </Button>
          <Link href={`/developers/webhooks?deliveryId=${d.id}`} className="dash-btn dash-btn-secondary">
            <Webhook aria-hidden className="size-4" />
            Webhooks
          </Link>
          {fee !== null && (
            <Button variant="danger-outline" onClick={() => setCancelling(true)}>
              Cancel delivery
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <RouteMap pickup={pickup} dropoff={dropoff} rider={rider} className="h-72 rounded-lg border border-brand-hairline" />

          <Card>
            <h2 className="mb-4 text-sm font-semibold">Route</h2>
            <ol className="space-y-4">
              <Stop label="Pickup" place={d.pickup} dotClass="bg-brand-primary" />
              <Stop label="Drop-off" place={d.dropoff} dotClass="bg-emerald-500" />
            </ol>
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-brand-hairline pt-4 text-sm sm:grid-cols-3">
              <Info label="Distance">{d.estimatedDistanceKm != null ? `${d.estimatedDistanceKm} km` : "—"}</Info>
              <Info label="Estimated time">{d.estimatedDurationMin != null ? `${d.estimatedDurationMin} min` : "—"}</Info>
              <Info label="Riderr fee">{d.fee.amount != null ? naira(d.fee.amount) : "—"}</Info>
              {d.merchantCommission != null && (
                <>
                  <Info label="Your commission">{naira(d.merchantCommission)}</Info>
                  <Info label="Shopper paid">{d.fee.amount != null ? naira(d.fee.amount + d.merchantCommission) : "—"}</Info>
                </>
              )}
            </dl>
          </Card>

          <Card>
            <h2 className="mb-4 text-sm font-semibold">Parcel</h2>
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <Info label="Type">
                <span className="capitalize">{d.item.type}</span>
              </Info>
              <Info label="Weight">{d.item.weight != null ? `${d.item.weight} kg` : "—"}</Info>
              <Info label="Value">{d.item.value ? naira(d.item.value) : "—"}</Info>
              <Info label="Quote">{d.quoteId ? <CopyText value={d.quoteId} display={`…${d.quoteId.slice(-8)}`} /> : "—"}</Info>
            </dl>
            {d.item.description && <p className="mt-3 text-sm text-brand-ink-secondary">{d.item.description}</p>}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="mb-3 text-sm font-semibold">Recipient</h2>
            <p className="text-sm font-medium">{d.recipient.name || "—"}</p>
            {d.recipient.phone && (
              <a href={`tel:${d.recipient.phone}`} className="mt-1 flex items-center gap-1.5 text-sm text-brand-primary hover:underline">
                <Phone aria-hidden className="size-3.5" />
                {d.recipient.phone}
              </a>
            )}
          </Card>

          <Card>
            <h2 className="mb-3 text-sm font-semibold">Rider</h2>
            {d.rider ? (
              <div className="space-y-2 text-sm">
                <p className="flex items-center gap-2 font-medium">
                  <Bike aria-hidden className="size-4 text-brand-ink-muted" />
                  {d.rider.name}
                </p>
                {d.rider.phone && (
                  <a href={`tel:${d.rider.phone}`} className="flex items-center gap-1.5 text-brand-primary hover:underline">
                    <Phone aria-hidden className="size-3.5" />
                    {d.rider.phone}
                  </a>
                )}
                <p className="text-brand-ink-muted">
                  {[d.rider.vehicle.type, d.rider.vehicle.make, d.rider.vehicle.model].filter(Boolean).join(" · ") || "Vehicle not given"}
                  {d.rider.vehicle.plateNumber && <span className="ml-2 font-mono text-xs text-brand-ink">{d.rider.vehicle.plateNumber}</span>}
                </p>
                {d.rider.location?.updatedAt && (
                  <p className="text-xs text-brand-ink-muted">Location updated {timeAgo(d.rider.location.updatedAt)}</p>
                )}
              </div>
            ) : (
              <p className="text-sm text-brand-ink-muted">
                {d.status === "searching" ? "Riderr is finding a rider near your pickup." : "No rider on this delivery."}
              </p>
            )}
          </Card>

          {d.cancellation && (
            <Card>
              <h2 className="mb-3 text-sm font-semibold">Cancellation</h2>
              <dl className="space-y-2 text-sm">
                <Row label="Cancelled by">{d.cancellation.by === "merchant" ? "You" : "Riderr"}</Row>
                <Row label="Reason">{d.cancellation.reason || "—"}</Row>
                <Row label="Fee">{naira(d.cancellation.fee)}</Row>
              </dl>
            </Card>
          )}

          <Card>
            <h2 className="mb-3 text-sm font-semibold">Timeline</h2>
            <Timeline d={d} />
          </Card>
        </div>
      </div>

      {showCodes && <CodesModal mode={mode} id={d.id} onClose={() => setShowCodes(false)} />}

      {cancelling && fee !== null && (
        <CancelModal
          delivery={d}
          mode={mode}
          fee={fee}
          onClose={() => setCancelling(false)}
          onDone={(updated) => {
            delivery.setData(updated);
            setCancelling(false);
          }}
          onStale={() => {
            setCancelling(false);
            delivery.reload(true);
          }}
        />
      )}
    </>
  );
}

function BackLink() {
  return (
    <Link href="/developers/deliveries" className="mb-4 inline-flex items-center gap-1.5 text-sm text-brand-ink-muted hover:text-brand-ink">
      <ArrowLeft aria-hidden className="size-4" />
      Deliveries
    </Link>
  );
}

function Stop({ label, place, dotClass }: { label: string; place: Delivery["pickup"]; dotClass: string }) {
  return (
    <li className="flex gap-3">
      <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", dotClass)} aria-hidden />
      <div className="min-w-0 text-sm">
        <p className="text-xs text-brand-ink-muted">{label}</p>
        <p className="font-medium">{place?.name || "—"}</p>
        <p className="text-brand-ink-secondary">{place?.address || "—"}</p>
        {place?.phone && <p className="text-brand-ink-muted">{place.phone}</p>}
        {place?.instructions && <p className="mt-0.5 text-brand-ink-muted italic">&ldquo;{place.instructions}&rdquo;</p>}
      </div>
    </li>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-brand-ink-muted">{label}</dt>
      <dd className="mt-0.5 truncate font-medium">{children}</dd>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-brand-ink-muted">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

function Timeline({ d }: { d: Delivery }) {
  const t = d.timeline;
  const steps: { label: string; at: string | null; bad?: boolean }[] = [
    { label: "Created", at: t.createdAt },
    { label: "Rider assigned", at: t.assignedAt },
    { label: "Picked up", at: t.pickedUpAt },
    { label: "Delivered", at: t.deliveredAt },
  ];
  if (t.cancelledAt) steps.push({ label: "Cancelled", at: t.cancelledAt, bad: true });
  return (
    <ol className="space-y-3">
      {steps.map((st) => (
        <li key={st.label} className="flex items-start gap-3 text-sm">
          {st.at ? (
            st.bad ? (
              <XCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-red-500" />
            ) : (
              <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-500" />
            )
          ) : (
            <Circle aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-ink-faint" />
          )}
          <div className="flex flex-1 justify-between gap-3">
            <span className={st.at ? "font-medium" : "text-brand-ink-muted"}>{st.label}</span>
            <span className="text-brand-ink-muted">{st.at ? formatDateTime(st.at) : ""}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}

function CodesModal({ mode, id, onClose }: { mode: Mode; id: string; onClose: () => void }) {
  const codes = useLoad<DeliveryCodes>(() => getDeliveryCodes(mode, id), [mode, id]);
  // Merchant deliveries have a drop-off code only; show a pickup code if an older delivery has one.
  const kinds = codes.data ? (["pickup", "dropoff"] as const).filter((k) => !!codes.data![k]) : [];
  return (
    <Modal
      open
      onClose={onClose}
      title={kinds.length > 1 ? "Handover codes" : "Delivery code"}
      size={kinds.length > 1 ? "lg" : "sm"}
      description="The recipient gives this code to the rider on arrival (we text it to them). The rider types it or scans the QR code. No code is needed at pickup."
    >
      {codes.loading && !codes.data ? (
        <PageLoader label="Loading codes" />
      ) : codes.error ? (
        <Notice tone="danger">
          {codes.errorCode === "NO_CODES" ? "This delivery has no delivery code. Contact Riderr." : codes.error}
        </Notice>
      ) : codes.data ? (
        <div className={cn("grid gap-4", kinds.length > 1 && "sm:grid-cols-2")}>
          {kinds.map((k) => {
            const c = codes.data![k]!;
            const used = mode === "live" ? (k === "pickup" ? codes.data!.pickupVerified : codes.data!.dropoffVerified) : undefined;
            return (
              <div key={k} className="rounded-lg border border-brand-hairline p-4 text-center">
                <p className="text-xs font-medium tracking-wide text-brand-ink-muted uppercase">{k === "pickup" ? "Pickup code" : "Drop-off code"}</p>
                <p className="my-2 font-mono text-3xl font-semibold tracking-[0.2em]" data-testid={`code-${k}`}>
                  {c.code}
                </p>
                <div className="flex justify-center">
                  <QrImage value={c.qr} size={140} label={`${k === "pickup" ? "Pickup" : "Drop-off"} code QR`} />
                </div>
                <p className="mt-3 text-xs text-brand-ink-muted">{c.who}</p>
                {used !== undefined && (
                  <p className={cn("mt-2 inline-flex items-center gap-1 text-xs font-medium", used ? "text-emerald-700" : "text-brand-ink-muted")}>
                    {used ? <CheckCircle2 aria-hidden className="size-3.5" /> : <Circle aria-hidden className="size-3.5" />}
                    {used ? "Used by the rider" : "Not used yet"}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      ) : null}
    </Modal>
  );
}

function CancelModal({
  delivery,
  mode,
  fee,
  onClose,
  onDone,
  onStale,
}: {
  delivery: Delivery;
  mode: Mode;
  fee: number;
  onClose: () => void;
  onDone: (d: Delivery) => void;
  onStale: () => void;
}) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const updated = await cancelDelivery(mode, delivery.id, reason.trim());
      const charged = updated.cancellation?.fee ?? fee;
      toast.success(charged > 0 ? `Delivery cancelled. A ${naira(charged)} cancellation fee was added to your balance.` : "Delivery cancelled. No fee.");
      onDone(updated);
    } catch (err) {
      const pe = toPortalError(err);
      if (pe.code === "STATUS_CHANGED" || pe.code === "CANNOT_CANCEL") {
        toast.error(pe.message, { description: "We've refreshed the delivery." });
        onStale();
        return;
      }
      setError(pe.message);
      setBusy(false);
    }
  };

  const percent = delivery.status === "assigned" ? "10%" : delivery.status === "picked_up" ? "20%" : null;

  return (
    <Modal
      open
      onClose={busy ? () => {} : onClose}
      title="Cancel this delivery?"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Keep delivery
          </Button>
          <Button variant="danger" onClick={submit} loading={busy}>
            Cancel delivery
          </Button>
        </>
      }
    >
      <div className="mb-4 rounded-md border border-brand-hairline bg-brand-canvas-soft px-4 py-3">
        <p className="text-xs text-brand-ink-muted">Cancellation fee</p>
        <p className="text-2xl font-semibold tabular-nums" data-testid="cancel-fee">
          {fee > 0 ? naira(fee) : "Free"}
        </p>
        <p className="mt-0.5 text-xs text-brand-ink-muted">
          {percent
            ? `${percent} of the ${naira(delivery.fee.amount)} delivery fee, because ${delivery.status === "assigned" ? "a rider is already on the way" : "the rider has the parcel"}.`
            : "Riderr hasn't assigned a rider yet."}
          {!delivery.livemode && " Test mode: nothing is charged."}
        </p>
      </div>
      {delivery.status === "picked_up" && (
        <Notice tone="warning" className="mb-4">
          The rider already has the parcel. Contact Riderr to arrange its return.
        </Notice>
      )}
      <label htmlFor="cancel-reason" className="dash-label">
        Reason <span className="font-normal text-brand-ink-faint">(optional)</span>
      </label>
      <textarea
        id="cancel-reason"
        className="dash-input min-h-20 resize-y"
        placeholder="Shopper cancelled the order"
        value={reason}
        maxLength={300}
        onChange={(e) => setReason(e.target.value)}
      />
      <p className="mt-2 text-xs text-brand-ink-muted">You refund your shopper yourself, as you collected their payment.</p>
      {error && (
        <Notice tone="danger" className="mt-3">
          {error}
        </Notice>
      )}
    </Modal>
  );
}
