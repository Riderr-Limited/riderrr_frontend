"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useRef, useState } from "react";
import { MapPinOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { loadGoogleMaps, mapsAuthFailed, onMapsAuthFailure } from "@/lib/app/maps";

type LatLng = { lat: number; lng: number };

const LAGOS: LatLng = { lat: 6.5244, lng: 3.3792 };

function valid(p?: LatLng | null): p is LatLng {
  return !!p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && !(p.lat === 0 && p.lng === 0);
}

/**
 * A map with one draggable pin. Riders navigate to these exact coordinates, so
 * the merchant can drag the pin onto the entrance, or click the map to move it.
 */
export function MapPicker({
  value,
  onChange,
  className,
}: {
  value: LatLng | null;
  onChange: (p: LatLng) => void;
  className?: string;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const marker = useRef<any>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [state, setState] = useState<"loading" | "ready" | "unavailable">("loading");

  useEffect(() => {
    if (mapsAuthFailed()) setState("unavailable");
    return onMapsAuthFailure(() => setState("unavailable"));
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadGoogleMaps().then((google) => {
      if (cancelled) return;
      if (!google || !el.current) {
        setState("unavailable");
        return;
      }
      const start = valid(value) ? value : LAGOS;
      map.current = new google.maps.Map(el.current, {
        center: start,
        zoom: valid(value) ? 17 : 11,
        disableDefaultUI: true,
        zoomControl: true,
        clickableIcons: false,
        gestureHandling: "cooperative",
      });
      marker.current = new google.maps.Marker({
        position: start,
        map: valid(value) ? map.current : null,
        draggable: true,
        title: "Drag to the exact pickup point",
      });
      marker.current.addListener("dragend", () => {
        const p = marker.current.getPosition();
        if (p) onChangeRef.current({ lat: round(p.lat()), lng: round(p.lng()) });
      });
      map.current.addListener("click", (e: any) => {
        if (!e.latLng) return;
        const p = { lat: round(e.latLng.lat()), lng: round(e.latLng.lng()) };
        marker.current.setPosition(p);
        marker.current.setMap(map.current);
        onChangeRef.current(p);
      });
      setState("ready");
    });
    return () => {
      cancelled = true;
    };
    // Created once; position updates are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Follow the value when it changes from outside (address search, typed coordinates).
  const lat = value?.lat;
  const lng = value?.lng;
  useEffect(() => {
    if (state !== "ready" || !marker.current || !map.current) return;
    const p = { lat: lat as number, lng: lng as number };
    if (!valid(p)) return;
    const current = marker.current.getPosition();
    const moved = !current || Math.abs(current.lat() - p.lat) > 1e-6 || Math.abs(current.lng() - p.lng) > 1e-6;
    marker.current.setMap(map.current);
    if (moved) {
      marker.current.setPosition(p);
      map.current.panTo(p);
      if (map.current.getZoom() < 15) map.current.setZoom(17);
    }
  }, [lat, lng, state]);

  return (
    <div className={cn("relative overflow-hidden rounded-lg border border-brand-hairline bg-brand-canvas-soft", className)}>
      <div ref={el} className={cn("size-full", state === "unavailable" && "invisible")} />
      {state === "loading" && <div className="dash-skeleton absolute inset-0 rounded-none" />}
      {state === "unavailable" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-sm text-brand-ink-muted">
          <MapPinOff aria-hidden className="size-5" />
          The map couldn&apos;t load. Enter the coordinates below instead.
        </div>
      )}
      {state === "ready" && (
        <p className="pointer-events-none absolute inset-x-2 bottom-2 rounded-md bg-white/90 px-2 py-1 text-center text-xs text-brand-ink-secondary shadow-soft">
          Drag the pin, or click the map, to mark the exact entrance.
        </p>
      )}
    </div>
  );
}

function round(n: number) {
  return Math.round(n * 1e6) / 1e6;
}
