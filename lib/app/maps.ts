"use client";

// Google Maps is loaded once per page. The root layout already includes the
// script tag; this waits for it, or injects one if a page is reached without it.

/* eslint-disable @typescript-eslint/no-explicit-any */
import { GOOGLE_MAPS_API_KEY } from "./maps-key";

type Google = any;

let loader: Promise<Google | null> | null = null;
let authFailed = false;
const authListeners = new Set<() => void>();

/** True once Google has rejected the API key (wrong key, API not enabled, or domain not allowed). */
export function mapsAuthFailed() {
  return authFailed;
}

/** Called when Google rejects the key, so maps can swap Google's error box for our own message. */
export function onMapsAuthFailure(fn: () => void): () => void {
  authListeners.add(fn);
  return () => authListeners.delete(fn);
}

if (typeof window !== "undefined") {
  // Google calls this global when the key is invalid or not allowed for this site.
  (window as any).gm_authFailure = () => {
    authFailed = true;
    console.warn("Google Maps rejected the API key. Check NEXT_PUBLIC_GOOGLE_MAPS_API_KEY, that the Maps JavaScript and Places APIs are enabled, and that this domain is allowed.");
    authListeners.forEach((fn) => fn());
  };
}

export function loadGoogleMaps(): Promise<Google | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  const w = window as any;
  if (authFailed) return Promise.resolve(null);
  if (w.google?.maps?.places && w.google?.maps?.Map) return Promise.resolve(w.google);
  if (loader) return loader;
  loader = new Promise((resolve) => {
    const key = GOOGLE_MAPS_API_KEY;
    let script = document.querySelector<HTMLScriptElement>('script[src*="maps.googleapis.com/maps/api/js"]');
    if (!script && key) {
      script = document.createElement("script");
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&libraries=places`;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    if (!script) return resolve(null);

    // On slow mobile data the script can take close to a minute, so wait for it to arrive
    // rather than for a fixed time. Give up if it fails, if Maps isn't ready some time after
    // it arrived, or after MAX_WAIT_MS in any case.
    const MAX_WAIT_MS = 90_000;
    const AFTER_LOAD_MS = 15_000;
    const ready = () => (w.google?.maps?.places && w.google?.maps?.Map ? w.google : null);
    let done = false;
    let afterLoad: number | undefined;
    const finish = (google: Google | null) => {
      if (done) return;
      done = true;
      window.clearInterval(poll);
      window.clearTimeout(cap);
      window.clearTimeout(afterLoad);
      if (!google) loader = null; // let a later call try again
      resolve(google);
    };
    const poll = window.setInterval(() => {
      const google = ready();
      if (google) finish(google);
    }, 120);
    const cap = window.setTimeout(() => finish(ready()), MAX_WAIT_MS);
    const arrived = () => {
      if (afterLoad === undefined) afterLoad = window.setTimeout(() => finish(ready()), AFTER_LOAD_MS);
    };
    script.addEventListener("error", () => finish(null));
    script.addEventListener("load", arrived);
    // The layout's script tag may have finished (or failed) before we started listening.
    const entry = performance.getEntriesByName(script.src)[0] as PerformanceResourceTiming | undefined;
    if (entry && entry.responseEnd > 0) arrived();
    const google = ready();
    if (google) finish(google);
  });
  return loader;
}

export interface Coords {
  lat: number;
  lng: number;
  accuracy?: number | null;
  heading?: number | null;
  speed?: number | null;
}

export class LocationError extends Error {}

export function getCurrentPosition(timeout = 15000): Promise<Coords> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new LocationError("This browser can't share your location."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          heading: pos.coords.heading,
          speed: pos.coords.speed,
        }),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new LocationError("Location access is blocked. Allow it in your browser settings and try again."));
        } else if (err.code === err.TIMEOUT) {
          reject(new LocationError("Finding your location took too long. Try again."));
        } else {
          reject(new LocationError("We couldn't find your location."));
        }
      },
      { enableHighAccuracy: true, timeout, maximumAge: 30000 },
    );
  });
}

export async function reverseGeocode(lat: number, lng: number): Promise<{ address: string; area: string } | null> {
  const google = await loadGoogleMaps();
  if (!google || authFailed) return null;
  return new Promise((resolve) => {
    // Google may never call back (e.g. the key or project is refused): fall back to coordinates.
    const giveUp = window.setTimeout(() => resolve(null), 6000);
    new google.maps.Geocoder().geocode({ location: { lat, lng } }, (results: any[], status: string) => {
      window.clearTimeout(giveUp);
      if (status !== "OK" || !results?.length) return resolve(null);
      const first = results[0];
      const component = (type: string) =>
        first.address_components?.find((c: any) => c.types.includes(type))?.long_name;
      const area =
        component("sublocality") ||
        component("neighborhood") ||
        component("locality") ||
        component("administrative_area_level_2") ||
        first.formatted_address;
      resolve({ address: first.formatted_address, area });
    });
  });
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function directionsUrl(lat: number, lng: number) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
}
