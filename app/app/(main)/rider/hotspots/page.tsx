"use client";

import { useCallback, useEffect, useState } from "react";
import { LocateFixed, Navigation, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/dashboard/primitives";
import { Button, Notice, StatusBadge } from "@/components/app/ui";
import { DEMAND_COLORS, DEMAND_LABELS, HotspotMap } from "@/components/app/rider/HotspotMap";
import { errorMessage } from "@/lib/app/api";
import { formatTime } from "@/lib/app/format";
import { useInterval } from "@/lib/app/hooks";
import { directionsUrl, getCurrentPosition } from "@/lib/app/maps";
import { apiCode, riderApi, type DemandLevel, type Hotspots, type PreferredZone } from "@/lib/app/rider-api";
import { useRider } from "@/lib/app/rider-runtime";

const RADII = [5, 10, 15, 25];
const TONE: Record<DemandLevel, "neutral" | "warning" | "danger"> = { low: "neutral", medium: "warning", high: "danger", very_high: "danger" };

export default function HotspotsPage() {
  const { location } = useRider();
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(location ? { lat: location.lat, lng: location.lng } : null);
  const [radiusKm, setRadiusKm] = useState(10);
  const [data, setData] = useState<Hotspots | null>(null);
  const [preferred, setPreferred] = useState<PreferredZone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ message: string; needsLocation: boolean } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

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

  // Results refresh server-side every minute.
  useInterval(() => {
    if (document.visibilityState === "visible") load(true);
  }, 60000);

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

  return (
    <>
      <PageHeader title="Hotspots" description="Where orders are likely right now, from the last 4 weeks at this time of day.">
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
          className="mb-6 h-72 rounded-lg border border-brand-hairline sm:h-96"
        />
      ) : (
        <div className="mb-6 flex h-72 items-center justify-center rounded-lg border border-brand-hairline text-sm text-brand-ink-muted sm:h-96">
          {loading ? <div className="dash-skeleton size-full" /> : "Share your location to see the map."}
        </div>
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
            {data.basedOn ? ` · based on ${data.basedOn.historyDays} days of ${data.basedOn.dayType}, ${data.basedOn.timeWindow}` : ""}. Only counts are shown, never customer
            addresses.
          </p>
        </>
      )}
    </>
  );
}
