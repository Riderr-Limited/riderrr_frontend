/**
 * Deliveries with several drop-offs. The server sends `stops` (in order) only
 * when there's more than one; `dropoff` is always the stop the rider is heading
 * to now. These helpers let screens treat both kinds of delivery the same way
 * (same rules as the mobile app's utils/stops.ts).
 */
import type { DeliveryStop, Stop } from "./types";

export const MAX_STOPS = 5;
/** The server refuses a drop-off closer than this to the pickup (LOCATIONS_TOO_CLOSE). */
export const MIN_TRIP_KM = 0.1;

type WithStops = { dropoff?: Partial<Stop> | null; stops?: DeliveryStop[] } | null | undefined;

export const hasStops = (d: WithStops): boolean => (d?.stops?.length ?? 0) > 1;

/** Every drop-off in order (several stops only; empty for a normal delivery). */
export const stopsOf = (d: WithStops): DeliveryStop[] => (hasStops(d) ? [...d!.stops!].sort((a, b) => a.order - b.order) : []);

export const deliveredCount = (d: WithStops): number => stopsOf(d).filter((s) => s.status === "delivered").length;

/** The stop the rider is heading to (several stops only). */
export function currentStop(d: WithStops): DeliveryStop | null {
  const open = stopsOf(d).filter((s) => s.status !== "delivered");
  return open.find((s) => !!s._id && s._id === d?.dropoff?.stopId) ?? open[0] ?? null;
}

export const shortAddress = (a?: string) => (a ?? "").split(",")[0].trim();

/** One line for lists: the address, or "3 stops: Zoo Road, Sabon Gari, Nassarawa". */
export function dropoffSummary(d: WithStops): string | undefined {
  if (!hasStops(d)) return d?.dropoff?.address;
  const stops = stopsOf(d);
  return `${stops.length} stops: ${stops.map((s) => shortAddress(s.address)).join(", ")}`;
}
