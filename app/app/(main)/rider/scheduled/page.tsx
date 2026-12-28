"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { CalendarClock, LocateFixed, Package } from "lucide-react";
import { PageHeader, RouteStops } from "@/components/dashboard/primitives";
import { Button, Notice, ReasonModal, Segmented, StatusBadge } from "@/components/app/ui";
import { errorMessage } from "@/lib/app/api";
import { formatDateTime, formatTime, humanize, naira } from "@/lib/app/format";
import { getCurrentPosition } from "@/lib/app/maps";
import { apiCode, riderApi, type ScheduledItem } from "@/lib/app/rider-api";
import { dropoffSummary } from "@/lib/app/stops";
import { useRider } from "@/lib/app/rider-runtime";

type Tab = "available" | "booked";
const RADII = [5, 10, 15, 25];

/**
 * Scheduled deliveries: paid bookings for later that riders can book ahead.
 * 30 minutes before the pickup time a booked delivery is handed to the rider who booked it.
 */
export default function ScheduledPage() {
  const { location, canWork } = useRider();
  const [tab, setTab] = useState<Tab>("available");
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(location ? { lat: location.lat, lng: location.lng } : null);
  const [radiusKm, setRadiusKm] = useState(15);
  const [available, setAvailable] = useState<ScheduledItem[] | null>(null);
  const [booked, setBooked] = useState<ScheduledItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState<string | null>(null);
  const [dropping, setDropping] = useState<ScheduledItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [a, b] = await Promise.allSettled([riderApi.marketplace({ ...(here ?? {}), radiusKm }), riderApi.myScheduled()]);
    if (a.status === "fulfilled") setAvailable(a.value.items ?? []);
    if (b.status === "fulfilled") setBooked(b.value.items ?? []);
    if (a.status === "rejected" && b.status === "rejected") setError(errorMessage(a.reason, "We couldn't load scheduled deliveries."));
    else if (a.status === "rejected") setError(errorMessage(a.reason, "We couldn't load available deliveries."));
    setLoading(false);
  }, [here, radiusKm]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (location) setHere((h) => h ?? { lat: location.lat, lng: location.lng });
  }, [location]);

  const locate = async () => {
    try {
      const p = await getCurrentPosition();
      setHere({ lat: p.lat, lng: p.lng });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "We couldn't find your location.");
    }
  };

  const claim = async (item: ScheduledItem) => {
    setClaiming(item.deliveryId);
    try {
      const res = await riderApi.claim(item.deliveryId);
      toast.success("Booked.", { description: `It's assigned to you at ${formatDateTime(res.releaseAt)}, 30 minutes before pickup.` });
      setAvailable((list) => list?.filter((x) => x.deliveryId !== item.deliveryId) ?? null);
      setBooked((list) => [...(list ?? []), { ...item, releaseAt: res.releaseAt, claimed: true }]);
    } catch (e) {
      const code = apiCode(e);
      if (code === "ALREADY_CLAIMED" || code === "NOT_CLAIMABLE") {
        toast.error(code === "ALREADY_CLAIMED" ? "Another rider booked this one first." : "This delivery can no longer be booked.");
        setAvailable((list) => list?.filter((x) => x.deliveryId !== item.deliveryId) ?? null);
      } else if (code === "CLAIM_LIMIT_REACHED") {
        toast.error(errorMessage(e, "You've booked the most scheduled deliveries you can. Drop one to book another."));
      } else {
        toast.error(errorMessage(e, "We couldn't book this delivery."));
      }
    } finally {
      setClaiming(null);
    }
  };

  const list = tab === "available" ? available : booked;

  return (
    <>
      <PageHeader title="Scheduled deliveries" description="Paid deliveries booked for later. Book one ahead; it's assigned to you 30 minutes before pickup.">
        {tab === "available" && (
          <Button variant="secondary" size="sm" onClick={locate}>
            <LocateFixed aria-hidden className="size-3.5" /> My location
          </Button>
        )}
      </PageHeader>

      {!canWork && (
        <Notice tone="info" className="mb-5">
          Finish getting set up to book scheduled deliveries.
        </Notice>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Scheduled deliveries"
          value={tab}
          onChange={setTab}
          options={[
            { value: "available", label: "Available", count: available?.length },
            { value: "booked", label: "My bookings", count: booked?.length },
          ]}
        />
        {tab === "available" && (
          <label className="flex items-center gap-2 text-[13px] text-brand-ink-muted">
            Within
            <select className="dash-input h-8 w-auto py-0 text-[13px]" value={radiusKm} onChange={(e) => setRadiusKm(Number(e.target.value))}>
              {RADII.map((r) => (
                <option key={r} value={r}>
                  {r} km
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {error && (
        <Notice tone="danger" className="mb-4">
          {error}{" "}
          <button type="button" className="font-medium underline" onClick={load}>
            Retry
          </button>
        </Notice>
      )}

      {loading && !list ? (
        <div className="space-y-2">
          {[0, 1].map((i) => (
            <div key={i} className="dash-skeleton h-28 rounded-lg" />
          ))}
        </div>
      ) : !list || list.length === 0 ? (
        <div className="rounded-lg border border-brand-hairline px-6 py-12 text-center">
          <CalendarClock aria-hidden className="mx-auto size-6 text-brand-ink-faint" />
          <p className="mt-2 text-sm font-medium text-brand-ink-secondary">{tab === "available" ? "No scheduled deliveries nearby" : "You haven't booked any"}</p>
          <p className="mt-1 text-sm text-brand-ink-muted">{tab === "available" ? "Try a bigger distance, or check back later." : "Book one from Available."}</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {list.map((item) => (
            <li key={item.deliveryId} className="rounded-lg border border-brand-hairline p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">
                    {formatDateTime(item.scheduledFor)}
                    <span className="ml-2 font-normal text-brand-ink-muted">pickup</span>
                  </p>
                  <p className="mt-0.5 text-[13px] text-brand-ink-muted">
                    {item.referenceId ? `${item.referenceId} · ` : ""}
                    {item.distanceFromYouKm != null ? `${item.distanceFromYouKm} km from you` : ""}
                    {item.estimatedDistanceKm ? ` · ${item.estimatedDistanceKm.toFixed(1)} km trip` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1 text-right">
                  <p className="text-base font-semibold tabular-nums">{naira(item.fare)}</p>
                  {tab === "booked" && item.releaseAt && <StatusBadge tone="info">Yours at {formatTime(item.releaseAt)}</StatusBadge>}
                </div>
              </div>
              <RouteStops pickup={item.pickup?.address} dropoff={dropoffSummary(item)} className="mt-3" />
              {(item.item?.type || item.item?.description) && (
                <p className="mt-2 flex items-center gap-1.5 text-[13px] text-brand-ink-muted">
                  <Package aria-hidden className="size-3.5" />
                  {[item.item?.type && humanize(item.item.type), item.item?.description].filter(Boolean).join(" · ")}
                </p>
              )}
              <div className="mt-3 flex justify-end gap-2">
                {tab === "available" ? (
                  <Button size="sm" onClick={() => claim(item)} loading={claiming === item.deliveryId} disabled={!canWork}>
                    Book it
                  </Button>
                ) : (
                  <Button size="sm" variant="danger-outline" onClick={() => setDropping(item)}>
                    Drop booking
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-6 text-xs text-brand-ink-faint">
        A booking doesn&apos;t use one of your job slots until it&apos;s assigned to you. Dropping bookings often makes you less likely to get them.
      </p>

      <ReasonModal
        open={!!dropping}
        onClose={() => setDropping(null)}
        title="Drop this booking?"
        description="It goes back to the marketplace for other riders."
        placeholder="e.g. Changed plans"
        confirmLabel="Drop booking"
        cancelLabel="Keep it"
        onConfirm={async (reason) => {
          if (!dropping) return;
          try {
            await riderApi.unclaim(dropping.deliveryId, reason || undefined);
          } catch (e) {
            if (apiCode(e) === "NOT_CLAIMED") {
              setBooked((l) => l?.filter((x) => x.deliveryId !== dropping.deliveryId) ?? null);
              setDropping(null);
              throw new Error("This booking isn't yours anymore.");
            }
            throw new Error(errorMessage(e, "We couldn't drop this booking."));
          }
          toast.success("Booking dropped.");
          setBooked((l) => l?.filter((x) => x.deliveryId !== dropping.deliveryId) ?? null);
          setDropping(null);
          load();
        }}
      />
    </>
  );
}
