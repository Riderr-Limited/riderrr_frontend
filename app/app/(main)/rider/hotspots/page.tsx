"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { LocateFixed, MapPin, Navigation, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/dashboard/primitives";
import { Button, Notice, StatusBadge } from "@/components/app/ui";
import { DEMAND_COLORS, DEMAND_LABELS, HotspotMap } from "@/components/app/rider/HotspotMap";
import { OpenRequestCard } from "@/components/app/rider/OpenRequestCard";
import { errorMessage } from "@/lib/app/api";
import { formatTime } from "@/lib/app/format";
import { useInterval } from "@/lib/app/hooks";
import { directionsUrl, getCurrentPosition } from "@/lib/app/maps";
import {
  REQUEST_BLOCK,
  activeJobFromError,
  activeJobHref,
  apiCode,
  capacityFromError,
  requestBlockLabel,
  riderApi,
  type DemandLevel,
  type Hotspots,
  type OpenRequest,
  type PreferredZone,
} from "@/lib/app/rider-api";
import { toWorkBlock, useRider } from "@/lib/app/rider-runtime";

const RADII = [5, 10, 15, 25];
const TONE: Record<DemandLevel, "neutral" | "warning" | "danger"> = { low: "neutral", medium: "warning", high: "danger", very_high: "danger" };

export default function HotspotsPage() {
  const { location, refreshJobs, noteActiveJob, openOffer, setOnline, toggling } = useRider();
  const router = useRouter();
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(location ? { lat: location.lat, lng: location.lng } : null);
  // Riders see requests up to 25 km away, so start there.
  const [radiusKm, setRadiusKm] = useState(25);
  const [data, setData] = useState<Hotspots | null>(null);
  const [preferred, setPreferred] = useState<PreferredZone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; needsLocation: boolean } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<string | null>(null);
  const [accepting, setAccepting] = useState<string | null>(null);
  const cardRefs = useRef(new Map<string, HTMLLIElement>());

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const res = await riderApi.hotspots({ ...(here ?? {}), radiusKm });
        setData(res);
        setError(null);
      } catch (e) {
        if (!silent) setError({ message: errorMessage(e, "We couldn't load the demand map."), needsLocation: apiCode(e) === "LOCATION_REQUIRED" });
      } finally {
        setLoading(false);
      }
    },
    [here, radiusKm],
  );

  useEffect(() => {
    load();
  }, [load]);

  // Demand refreshes server-side every minute; live requests come and go faster.
  useInterval(() => {
    if (document.visibilityState === "visible" && !accepting) load(true);
  }, 30000);

  // Use the live GPS fix when the rider is online, otherwise ask once.
  useEffect(() => {
    if (location) setHere((h) => h ?? { lat: location.lat, lng: location.lng });
  }, [location]);

  useEffect(() => {
    riderApi
      .schedule()
      .then((s) => setPreferred(s.preferredZones ?? []))
      .catch(() => {});
  }, []);

  const locate = async () => {
    try {
      const pos = await getCurrentPosition();
      setHere({ lat: pos.lat, lng: pos.lng });
    } catch (e) {
      setError({ message: e instanceof Error ? e.message : "We couldn't find your location.", needsLocation: true });
    }
  };

  const center = data?.center ?? here;
  const requests = data?.requests;

  // A pin tap highlights its card and brings it into view.
  const pickRequest = useCallback((id: string) => {
    setSelectedRequest(id);
    cardRefs.current.get(id)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);

  const goOnline = async () => {
    try {
      await setOnline(true);
      toast.success("You're online.");
      load(true);
    } catch (e) {
      toast.error(errorMessage(e, "We couldn't put you online."));
    }
  };

  /** Same endpoint and errors as an offer pop-up: POST /deliveries/:id/accept. */
  const acceptRequest = async (r: OpenRequest) => {
    if (r.negotiable) {
      // The customer is taking offers: accept their price or counter in the request pop-up.
      openOffer({
        _id: r.deliveryId,
        status: "created",
        createdAt: "",
        referenceId: r.referenceId,
        pickup: { address: r.pickup.address ?? "", lat: r.pickup.lat, lng: r.pickup.lng },
        dropoff: { address: r.dropoff.address ?? "", lat: r.dropoff.lat ?? 0, lng: r.dropoff.lng ?? 0 },
        stops: r.stops,
        itemDetails: r.item,
        fare: { totalFare: r.fare },
        estimatedDistanceKm: r.tripDistanceKm ?? undefined,
        estimatedDurationMin: r.tripMinutes ?? undefined,
        distanceFromDriver: r.distanceFromYouKm,
        negotiable: true,
        negotiation: r.negotiation,
      });
      return;
    }
    setAccepting(r.deliveryId);
    try {
      await riderApi.acceptDelivery(r.deliveryId);
      toast.success("Job accepted. Head to the pickup.");
      await refreshJobs();
      router.push(`/app/rider/deliveries/${r.deliveryId}`);
      return;
    } catch (e) {
      const code = apiCode(e);
      const busyWith = activeJobFromError(e);
      const capacity = capacityFromError(e);
      if (busyWith) {
        noteActiveJob(busyWith);
        toast.error(errorMessage(e), { action: { label: "Open job", onClick: () => router.push(activeJobHref(busyWith)) } });
      } else if (capacity) {
        toast.error(capacity.message);
        refreshJobs();
      } else if (code === "NOT_OFFERED_YET") {
        toast.info("This was offered to riders closer by first. It opens to you within a minute if they don't take it.");
      } else if (code === "SCHEDULED_USE_CLAIM") {
        toast.error(errorMessage(e), { action: { label: "Scheduled jobs", onClick: () => router.push("/app/rider/scheduled") } });
      } else if (toWorkBlock(e)) {
        toast.error(errorMessage(e));
      } else {
        toast.error(errorMessage(e, "We couldn't accept this job. It may have been taken."));
      }
      setSelectedRequest(null);
      load(true); // the request may be gone or its status changed
    } finally {
      setAccepting(null);
    }
  };

  return (
    <>
      <PageHeader title="Hotspots" description="Requests waiting near you, and where orders are likely right now based on the last 4 weeks.">
        <Button variant="secondary" size="sm" onClick={locate}>
          <LocateFixed aria-hidden className="size-3.5" /> My location
        </Button>
        <Button variant="secondary" size="sm" onClick={() => load()} loading={loading} aria-label="Refresh">
          {!loading && <RefreshCw aria-hidden className="size-3.5" />}
        </Button>
      </PageHeader>

      {error && (
        <Notice tone={error.needsLocation ? "info" : "danger"} className="mb-5">
          {error.needsLocation ? "We need your location to show demand near you." : error.message}{" "}
          {error.needsLocation ? (
            <button type="button" className="font-medium underline" onClick={locate}>
              Share my location
            </button>
          ) : (
            <button type="button" className="font-medium underline" onClick={() => load()}>
              Retry
            </button>
          )}
        </Notice>
      )}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs text-brand-ink-muted">
          {(Object.keys(DEMAND_COLORS) as DemandLevel[]).map((lvl) => (
            <span key={lvl} className="inline-flex items-center gap-1.5">
              <span aria-hidden className="size-2.5 rounded-sm" style={{ background: DEMAND_COLORS[lvl] }} />
              {DEMAND_LABELS[lvl]}
            </span>
          ))}
          {requests && (
            <span className="inline-flex items-center gap-1">
              <MapPin aria-hidden className="size-3.5 fill-brand-primary text-white" /> Request
            </span>
          )}
          {preferred.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="size-2.5 rounded-full border-[1.5px] border-brand-primary" /> Your zones
            </span>
          )}
        </div>
        <label className="flex items-center gap-2 text-[13px] text-brand-ink-muted">
          Radius
          <select className="dash-input h-8 w-auto py-0 text-[13px]" value={radiusKm} onChange={(e) => setRadiusKm(Number(e.target.value))}>
            {RADII.map((r) => (
              <option key={r} value={r}>
                {r} km
              </option>
            ))}
          </select>
        </label>
      </div>

      {center ? (
        <HotspotMap
          center={center}
          zones={data?.zones ?? []}
          preferred={preferred}
          self={here}
          selected={selected}
          onSelect={setSelected}
          requests={requests?.items}
          selectedRequest={selectedRequest}
          onSelectRequest={pickRequest}
          className="mb-6 h-72 rounded-lg border border-brand-hairline sm:h-96"
        />
      ) : (
        <div className="mb-6 flex h-72 items-center justify-center rounded-lg border border-brand-hairline text-sm text-brand-ink-muted sm:h-96">
          {loading ? <div className="dash-skeleton size-full" /> : "Share your location to see the map."}
        </div>
      )}

      {requests && (
        <section className="mb-8" aria-labelledby="requests-heading">
          <h2 id="requests-heading" className="mb-3 text-sm font-semibold">
            Requests near you
            {requests.count > 0 && <span className="ml-1.5 font-normal text-brand-ink-muted">{requests.count}</span>}
          </h2>
          {requests.blocked && requests.items.length > 0 && (
            <Notice tone="info" className="mb-3">
              {requestBlockLabel(requests.blocked.code)}.{" "}
              {requests.blocked.code === "NOT_ONLINE" ? (
                <button type="button" className="font-medium underline" onClick={goOnline} disabled={toggling}>
                  {toggling ? "Going online…" : "Go online"}
                </button>
              ) : REQUEST_BLOCK[requests.blocked.code]?.href ? (
                <Link href={REQUEST_BLOCK[requests.blocked.code].href!} className="font-medium underline">
                  Fix this
                </Link>
              ) : null}
            </Notice>
          )}
          {requests.items.length === 0 ? (
            <p className="rounded-lg border border-brand-hairline px-4 py-8 text-center text-sm text-brand-ink-muted">
              No requests waiting within {requests.radiusKm} km right now. New ones also pop up as offers while you&apos;re online.
            </p>
          ) : (
            <ul className="space-y-3">
              {requests.items.map((r) => (
                <OpenRequestCard
                  key={r.deliveryId}
                  ref={(node) => {
                    if (node) cardRefs.current.set(r.deliveryId, node);
                    else cardRefs.current.delete(r.deliveryId);
                  }}
                  request={r}
                  selected={selectedRequest === r.deliveryId}
                  accepting={accepting === r.deliveryId}
                  disabled={!!accepting}
                  showReason={!requests.blocked}
                  onSelect={() => setSelectedRequest(r.deliveryId)}
                  onAccept={() => acceptRequest(r)}
                />
              ))}
            </ul>
          )}
        </section>
      )}

      {data && (
        <>
          <section className="mb-8">
            <h2 className="mb-3 text-sm font-semibold">Best places to wait now</h2>
            {data.suggestions.length === 0 ? (
              <p className="rounded-lg border border-brand-hairline px-4 py-8 text-center text-sm text-brand-ink-muted">
                Demand is spread out right now. Stay where you are, or try a bigger radius.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-3">
                {data.suggestions.map((s, idx) => (
                  <div key={s.zoneId} className="rounded-lg border border-brand-hairline p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-brand-ink-muted">#{idx + 1}</span>
                      <StatusBadge tone={TONE[s.demandLevel]}>{DEMAND_LABELS[s.demandLevel]}</StatusBadge>
                    </div>
                    <p className="mt-2 text-sm font-medium">
                      {s.distanceKm.toFixed(1)} km away{s.estimatedWaitMinutes != null ? ` · ~${s.estimatedWaitMinutes} min wait` : ""}
                    </p>
                    <p className="mt-0.5 text-[13px] text-brand-ink-muted">{s.reason}</p>
                    <div className="mt-3 flex gap-2">
                      <button type="button" className="dash-btn dash-btn-secondary dash-btn-sm" onClick={() => setSelected(s.zoneId)}>
                        Show on map
                      </button>
                      <a href={directionsUrl(s.center.lat, s.center.lng)} target="_blank" rel="noreferrer" className="dash-btn dash-btn-secondary dash-btn-sm">
                        <Navigation aria-hidden className="size-3.5" /> Go
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {data.zones.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold">All zones, best first</h2>
              <ul className="divide-y divide-brand-hairline overflow-hidden rounded-lg border border-brand-hairline">
                {data.zones.slice(0, 15).map((z) => (
                  <li key={z.id}>
                    <button
                      type="button"
                      onClick={() => setSelected(z.id)}
                      aria-pressed={selected === z.id}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-brand-canvas-soft/60 aria-pressed:bg-brand-canvas-soft"
                    >
                      <span aria-hidden className="size-2.5 shrink-0 rounded-sm" style={{ background: DEMAND_COLORS[z.demandLevel] }} />
                      <span className="min-w-0 flex-1">
                        <span className="block">
                          {z.distanceKm.toFixed(1)} km away{z.inPreferredZone ? " · in your zone" : ""}
                        </span>
                        <span className="block text-[13px] text-brand-ink-muted">
                          {z.openRequestsNow} waiting now · ~{z.expectedOrdersPerHour}/hr usually · {z.ridersNearby} rider{z.ridersNearby === 1 ? "" : "s"} nearby
                        </span>
                      </span>
                      <span className="shrink-0 text-[13px] text-brand-ink-muted">{z.estimatedWaitMinutes != null ? `~${z.estimatedWaitMinutes} min` : "–"}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="mt-4 text-xs text-brand-ink-faint">
            Updated {formatTime(data.generatedAt)}
            {data.basedOn ? ` · based on ${data.basedOn.historyDays} days of ${data.basedOn.dayType}, ${data.basedOn.timeWindow}` : ""}. Demand zones show counts only.
          </p>
        </>
      )}
    </>
  );
}
