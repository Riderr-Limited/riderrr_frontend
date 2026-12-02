"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import { MapPinOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { loadGoogleMaps, mapsAuthFailed, onMapsAuthFailure } from "@/lib/app/maps";
import type { DemandLevel, HotspotZone, PreferredZone } from "@/lib/app/rider-api";

/** One ramp from calm to busy, readable on the light map style. */
export const DEMAND_COLORS: Record<DemandLevel, string> = {
  low: "#94a3b8",
  medium: "#f59e0b",
  high: "#ea580c",
  very_high: "#dc2626",
};

export const DEMAND_LABELS: Record<DemandLevel, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  very_high: "Very high",
};

const MAP_STYLES = [
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
];

export function HotspotMap({
  center,
  zones,
  preferred = [],
  self,
  selected,
  onSelect,
  className,
}: {
  center: { lat: number; lng: number };
  zones: HotspotZone[];
  preferred?: PreferredZone[];
  self?: { lat: number; lng: number } | null;
  selected?: string | null;
  onSelect?: (id: string) => void;
  className?: string;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const shapes = useRef<any[]>([]);
  const me = useRef<any>(null);
  const [state, setState] = useState<"loading" | "ready" | "unavailable">("loading");

  // A rejected key makes Google paint its own error box; show ours instead.
  useEffect(() => {
    if (mapsAuthFailed()) setState("unavailable");
    return onMapsAuthFailure(() => setState("unavailable"));
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadGoogleMaps().then((google) => {
      if (cancelled || !el.current) return;
      if (!google) return setState("unavailable");
      map.current = new google.maps.Map(el.current, {
        center,
        zoom: 13,
        disableDefaultUI: true,
        zoomControl: true,
        gestureHandling: "cooperative",
        clickableIcons: false,
        styles: MAP_STYLES,
      });
      setState("ready");
    });
    return () => {
      cancelled = true;
    };
    // The map is created once; later centre changes are applied below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (state !== "ready") return;
    const google = (window as any).google;
    shapes.current.forEach((s) => s.setMap(null));
    shapes.current = [];

    for (const z of preferred) {
      shapes.current.push(
        new google.maps.Circle({
          map: map.current,
          center: { lat: z.lat, lng: z.lng },
          radius: z.radiusKm * 1000,
          strokeColor: "#1e5fd8",
          strokeOpacity: 0.6,
          strokeWeight: 1.5,
          fillOpacity: 0,
          clickable: false,
        }),
      );
    }

    for (const z of zones) {
      const color = DEMAND_COLORS[z.demandLevel] ?? DEMAND_COLORS.low;
      const active = selected === z.id;
      const rect = new google.maps.Rectangle({
        map: map.current,
        bounds: z.bounds,
        strokeColor: color,
        strokeOpacity: active ? 1 : 0.5,
        strokeWeight: active ? 2.5 : 1,
        fillColor: color,
        fillOpacity: z.demandLevel === "low" ? 0.12 : active ? 0.45 : 0.3,
        clickable: !!onSelect,
      });
      if (onSelect) rect.addListener("click", () => onSelect(z.id));
      shapes.current.push(rect);
    }
  }, [state, zones, preferred, selected, onSelect]);

  useEffect(() => {
    if (state !== "ready") return;
    map.current.panTo(center);
  }, [state, center.lat, center.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (state !== "ready") return;
    const google = (window as any).google;
    if (!self) {
      me.current?.setMap(null);
      me.current = null;
      return;
    }
    if (!me.current) {
      me.current = new google.maps.Marker({
        map: map.current,
        title: "You",
        zIndex: 5,
        icon: { path: google.maps.SymbolPath.CIRCLE, scale: 8, fillColor: "#0f2454", fillOpacity: 1, strokeColor: "#ffffff", strokeWeight: 3 },
      });
    }
    me.current.setPosition(self);
  }, [state, self?.lat, self?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  // Zoom to a chosen zone.
  useEffect(() => {
    if (state !== "ready" || !selected) return;
    const z = zones.find((x) => x.id === selected);
    if (z) {
      map.current.panTo(z.center);
      if (map.current.getZoom() < 14) map.current.setZoom(14);
    }
  }, [state, selected, zones]);

  return (
    <div className={cn("relative overflow-hidden bg-brand-canvas-soft", className)}>
      <div ref={el} className="absolute inset-0" role="region" aria-label="Demand map" />
      {state === "loading" && <div className="dash-skeleton absolute inset-0 rounded-none" />}
      {state === "unavailable" && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-brand-canvas-soft px-4 text-center text-sm text-brand-ink-muted">
          <MapPinOff aria-hidden className="size-5" />
          Map unavailable — the list below still works.
        </div>
      )}
    </div>
  );
}
