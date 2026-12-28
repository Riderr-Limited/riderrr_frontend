"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { toast } from "sonner";
import { errorMessage, useServerUrl } from "./api";
import { naira } from "./format";
import { useInterval } from "./hooks";
import type { Coords } from "./maps";
import type { RiderNegotiation } from "./negotiation";
import { errands as errandsApi, pod as podApi } from "./services";
import {
  ACTIVE_JOB_STATUSES,
  RIDE_ACTIVE,
  activeJobFromError,
  apiCode,
  apiStatus,
  capacityFromError,
  type ActiveJobs,
  apiErrorBody,
  isWorkBlock,
  riderApi,
  type ActiveJob,
  type DeliveryOffer,
  type KycStatus,
  type Ride,
  type WorkBlockCode,
} from "./rider-api";
import { dropoffSummary } from "./stops";
import { getAccessToken } from "./storage";
import type { Delivery } from "./types";

const ONLINE_KEY = "riderr_app_rider_online";
/** DRIVER_API.md: send location every 1-2 minutes while online. */
const LOCATION_PUSH_MS = 60000;
/** Watch updates are throttled to this so a moving rider isn't sending every second. */
const LOCATION_MIN_GAP_MS = 20000;
/** Socket events bring offers instantly; polling is the fallback. */
const OFFER_POLL_MS = 15000;
const ACTIVE_POLL_MS = 30000;
/** How often to re-read online status from the server. */
const ONLINE_SYNC_MS = 60000;

/** How long after the customer's payment deadline to stop showing "waiting for payment". */
const PAYMENT_GRACE_MS = 60000;

/** `pinned`: opened by the rider from the hotspots list, so polling doesn't replace it. */
export type Offer = { kind: "delivery"; job: DeliveryOffer; pinned?: boolean } | { kind: "ride"; job: Ride; pinned?: boolean };

/** Negotiated request: the customer chose this rider and is paying. Not a job yet. */
export interface ChosenOffer {
  deliveryId: string;
  youReceive: number | null;
  paymentDueBy: string | null;
  pickupAddress?: string;
}

export interface WorkBlock {
  code: WorkBlockCode;
  message: string;
  owed?: number;
  limit?: number;
}

export class WorkBlockError extends Error {
  constructor(public block: WorkBlock) {
    super(block.message);
    this.name = "WorkBlockError";
  }
}

interface RiderRuntime {
  kyc: KycStatus | null;
  kycLoaded: boolean;
  refreshKyc: () => Promise<KycStatus | null>;
  isIndividual: boolean;
  canWork: boolean;
  block: WorkBlock | null;
  clearBlock: () => void;
  isOnline: boolean;
  /** At least one job in progress (delivery, ride, errand or pay-on-delivery). The rider stays online and tracked. */
  busy: boolean;
  /** The first active job (kept for screens that show one). */
  activeJob: ActiveJob | null;
  /** Every active job: up to 3 deliveries/errands with nearby pickups, or a single ride. */
  activeJobs: ActiveJob[];
  /** Room for another nearby delivery or errand (GET /driver/active-jobs). */
  canTakeMore: boolean;
  /** Rides can't be combined with anything else. */
  canTakeRides: boolean;
  maxJobs: number;
  stackRadiusKm: number;
  /** Record a job the server says the rider is busy with (409 ACTIVE_JOB). */
  noteActiveJob: (job: ActiveJob) => void;
  toggling: boolean;
  setOnline: (next: boolean) => Promise<void>;
  location: Coords | null;
  locationError: string | null;
  offer: Offer | null;
  dismissOffer: (id: string) => void;
  /** Show a request from a list as the current offer (to accept the customer's price or counter). */
  openOffer: (job: DeliveryOffer) => void;
  /** Update the open request's negotiation after sending or withdrawing an offer. */
  updateNegotiation: (id: string, change: Partial<RiderNegotiation>) => void;
  chosenOffer: ChosenOffer | null;
  activeDeliveries: Delivery[];
  allDeliveries: Delivery[];
  deliveriesLoaded: boolean;
  activeRide: Ride | null;
  refreshDeliveries: () => Promise<void>;
  refreshRide: () => Promise<void>;
  refreshJobs: () => Promise<void>;
}

const Ctx = createContext<RiderRuntime | null>(null);

export function useRider() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useRider must be used inside RiderRuntimeProvider");
  return ctx;
}

export const DELIVERY_ACTIVE_FOR_RIDER = ["assigned", "picked_up", "rescue_requested"];

/** Turn any 403 "can't work" response into a WorkBlock, or null. */
export function toWorkBlock(error: unknown): WorkBlock | null {
  const code = apiCode(error);
  if (!isWorkBlock(code)) return null;
  const body = apiErrorBody<{ commission?: { owed?: number; limit?: number }; owed?: number; limit?: number }>(error);
  return {
    code,
    message: errorMessage(error),
    owed: body?.commission?.owed ?? body?.owed,
    limit: body?.commission?.limit ?? body?.limit,
  };
}

function rememberOnline(v: boolean) {
  try {
    window.localStorage.setItem(ONLINE_KEY, v ? "1" : "0");
  } catch {}
}

export function RiderRuntimeProvider({ children }: { children: React.ReactNode }) {
  const [kyc, setKyc] = useState<KycStatus | null>(null);
  const [kycLoaded, setKycLoaded] = useState(false);
  const [block, setBlock] = useState<WorkBlock | null>(null);
  const [isOnline, setIsOnline] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [location, setLocation] = useState<Coords | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [offer, setOffer] = useState<Offer | null>(null);
  const [chosenOffer, setChosenOffer] = useState<ChosenOffer | null>(null);
  const [allDeliveries, setAllDeliveries] = useState<Delivery[]>([]);
  const [deliveriesLoaded, setDeliveriesLoaded] = useState(false);
  const [activeRide, setActiveRide] = useState<Ride | null>(null);
  const [otherJob, setOtherJob] = useState<ActiveJob | null>(null);
  // GET /driver/active-jobs; null until loaded, or when the backend doesn't have it yet (falls back to the job lists).
  const [capacity, setCapacity] = useState<ActiveJobs | null>(null);
  // What the server last said the rider is busy with; covers the gap until the job lists catch up.
  const [serverJob, setServerJob] = useState<ActiveJob | null>(null);
  // Until the job lists have loaded once we don't know if the rider is busy, so don't ask for offers yet.
  const [jobsLoaded, setJobsLoaded] = useState(false);
  const dismissed = useRef<Set<string>>(new Set());
  const lastPush = useRef(0);
  const latest = useRef<Coords | null>(null);

  const activeDeliveries = allDeliveries.filter((d) => DELIVERY_ACTIVE_FOR_RIDER.includes(d.status));
  const derivedJobs: ActiveJob[] = [
    ...activeDeliveries.map((d) => ({ type: "delivery" as const, id: d._id, referenceId: d.referenceId, status: d.status })),
    ...(activeRide ? [{ type: "ride" as const, id: activeRide._id, referenceId: activeRide.referenceId, status: activeRide.status }] : []),
    ...(otherJob ? [otherJob] : []),
  ];
  const activeJobs: ActiveJob[] = capacity ? capacity.jobs : derivedJobs.length ? derivedJobs : serverJob ? [serverJob] : [];
  const activeJob: ActiveJob | null = activeJobs[0] ?? null;
  const busy = activeJobs.length > 0;
  const canTakeMore = capacity ? capacity.canTakeMore : !busy;
  const canTakeRides = capacity ? capacity.canTakeRides : !busy;
  const canTakeRidesRef = useRef(canTakeRides);
  useEffect(() => {
    canTakeRidesRef.current = canTakeRides;
  }, [canTakeRides]);
  const busyRef = useRef(busy);
  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);
  const isIndividual = kyc?.onboardingType === "individual";
  const canWork = !!kyc?.canWork && !block;

  /* ------------------------------ Loaders ----------------------------- */

  const refreshKyc = useCallback(async () => {
    try {
      const status = await riderApi.kycStatus();
      setKyc(status);
      return status;
    } catch {
      return null;
    } finally {
      setKycLoaded(true);
    }
  }, []);

  const refreshDeliveries = useCallback(async () => {
    try {
      setAllDeliveries(await riderApi.myDeliveries());
    } catch {
      // keep last list
    } finally {
      setDeliveriesLoaded(true);
    }
  }, []);

  const refreshRide = useCallback(async () => {
    try {
      const ride = await riderApi.activeRide();
      setActiveRide(ride && RIDE_ACTIVE.includes(ride.status) ? ride : null);
    } catch {
      // keep last
    }
  }, []);

  // Errands and pay-on-delivery jobs count as busy too (the backend blocks new jobs during them).
  const refreshOtherJobs = useCallback(async () => {
    const [e, p] = await Promise.allSettled([errandsApi.list(), podApi.list()]);
    if (e.status === "rejected" && p.status === "rejected") return false;
    const errand = e.status === "fulfilled" ? e.value.find((x) => ACTIVE_JOB_STATUSES.errand.includes(x.status)) : undefined;
    const order = p.status === "fulfilled" ? p.value.find((x) => ACTIVE_JOB_STATUSES.pod.includes(x.status)) : undefined;
    setOtherJob(
      errand
        ? { type: "errand", id: errand._id, referenceId: errand.referenceId, status: errand.status }
        : order
          ? { type: "pod", id: order._id, referenceId: order.referenceId, status: order.status }
          : null,
    );
    return true;
  }, []);

  /** GET /driver/active-jobs is the source of truth; older backends without it fall back to the job lists. */
  const capacitySupported = useRef(true);
  const refreshCapacity = useCallback(async () => {
    if (capacitySupported.current) {
      try {
        setCapacity(await riderApi.activeJobs());
        return true;
      } catch (e) {
        if (apiStatus(e) === 404) capacitySupported.current = false;
        else return false;
      }
    }
    return refreshOtherJobs();
  }, [refreshOtherJobs]);

  const refreshJobs = useCallback(async () => {
    const [, , known] = await Promise.all([refreshDeliveries(), refreshRide(), refreshCapacity()]);
    // The lists are now authoritative; drop the server's hint once they've loaded.
    if (known) setServerJob(null);
    setJobsLoaded(true);
  }, [refreshDeliveries, refreshRide, refreshCapacity]);

  const noteActiveJob = useCallback(
    (job: ActiveJob) => {
      setServerJob(job);
      setOffer(null);
      refreshJobs();
    },
    [refreshJobs],
  );

  /* ------------------------------ Startup ----------------------------- */

  const togglingRef = useRef(false);

  /**
   * The server is the source of truth for online status (another device, auto-offline at shift end,
   * or the commission limit can change it). Returns the server's value, or null if unknown.
   */
  const syncOnline = useCallback(async (): Promise<boolean | null> => {
    try {
      const sched = await riderApi.schedule();
      const serverOnline = !!sched?.status?.isOnline;
      if (!togglingRef.current) {
        setIsOnline(serverOnline);
        rememberOnline(serverOnline);
      }
      return serverOnline;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let stored = false;
    try {
      stored = window.localStorage.getItem(ONLINE_KEY) === "1";
    } catch {
      stored = false;
    }
    refreshJobs();
    Promise.all([refreshKyc(), syncOnline()]).then(([status, serverOnline]) => {
      if (serverOnline === true) return; // already online on the server: just reflect it
      if (serverOnline === null && stored) setIsOnline(true); // couldn't ask; trust this device
      // Re-announce this device's last choice only when the rider is allowed to work.
      if (!stored || !status?.canWork) return;
      riderApi
        .setOnline(true)
        .then((res) => {
          setIsOnline(true);
          rememberOnline(true);
          if (res.data?.activeJob) setServerJob(res.data.activeJob);
        })
        .catch((e) => {
          const b = toWorkBlock(e);
          if (b) setBlock(b);
          setIsOnline(false);
          rememberOnline(false);
        });
    });
  }, [refreshJobs, refreshKyc, syncOnline]);

  useInterval(() => {
    if (document.visibilityState === "visible") syncOnline();
  }, ONLINE_SYNC_MS);

  useInterval(refreshJobs, ACTIVE_POLL_MS);

  /* --------------------------- Online / offline --------------------------- */

  const setOnline = useCallback(async (next: boolean) => {
    setToggling(true);
    togglingRef.current = true;
    try {
      const res = await riderApi.setOnline(next);
      const job = next ? res.data?.activeJob ?? null : null;
      if (job) setServerJob(job);
      // Mid-job the rider is online only so the customer can track them; don't mark them free for new jobs.
      if (next && !job && !busyRef.current) {
        await riderApi.setAvailable(true).catch((e) => {
          const busyWith = activeJobFromError(e);
          if (busyWith) setServerJob(busyWith);
        });
      }
      setIsOnline(next);
      setBlock(null);
      rememberOnline(next);
      if (!next) setOffer(null);
      if (next && typeof Notification !== "undefined" && Notification.permission === "default") {
        Notification.requestPermission().catch(() => {});
      }
    } catch (e) {
      const b = toWorkBlock(e);
      if (b) {
        setBlock(b);
        setIsOnline(false);
        rememberOnline(false);
        throw new WorkBlockError(b);
      }
      throw new Error(errorMessage(e, "We couldn't update your status. Please try again."));
    } finally {
      togglingRef.current = false;
      setToggling(false);
    }
  }, []);

  /* ------------------------------ Location ----------------------------- */

  // Shared while online, and during a job even when offline (the backend accepts it), so the customer can always track the rider.
  const shareLocation = isOnline || busy;
  useEffect(() => {
    if (!shareLocation) return;
    if (!navigator.geolocation) {
      setLocationError("This browser can't share your location, so you won't be offered jobs.");
      return;
    }
    const push = (c: Coords, force = false) => {
      const now = Date.now();
      if (!force && now - lastPush.current < LOCATION_MIN_GAP_MS) return;
      lastPush.current = now;
      riderApi.sendLocation(c).catch(() => {});
    };
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const c: Coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          heading: pos.coords.heading,
          speed: pos.coords.speed,
        };
        const first = !latest.current;
        latest.current = c;
        setLocation(c);
        setLocationError(null);
        push(c, first);
      },
      (err) => {
        setLocationError(
          err.code === err.PERMISSION_DENIED
            ? "Location access is blocked. Allow it in your browser settings to be offered jobs."
            : "We can't get a GPS fix right now. Offers resume once your location is found.",
        );
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 30000 },
    );
    // watchPosition only fires on movement; re-send the last fix so the server keeps counting active hours.
    const keepAlive = window.setInterval(() => {
      if (latest.current) push(latest.current, true);
    }, LOCATION_PUSH_MS);
    return () => {
      navigator.geolocation.clearWatch(watchId);
      window.clearInterval(keepAlive);
    };
  }, [shareLocation]);

  /* ------------------------------- Offers ------------------------------ */

  // The socket handlers below read these without reconnecting on every change.
  const offerRef = useRef(offer);
  const chosenRef = useRef(chosenOffer);
  useEffect(() => {
    offerRef.current = offer;
    chosenRef.current = chosenOffer;
  }, [offer, chosenOffer]);

  const dismissOffer = useCallback((id: string) => {
    dismissed.current.add(id);
    setOffer((o) => (o?.job._id === id ? null : o));
  }, []);

  const openOffer = useCallback((job: DeliveryOffer) => setOffer({ kind: "delivery", job, pinned: true }), []);

  const updateNegotiation = useCallback((id: string, change: Partial<RiderNegotiation>) => {
    setOffer((o) => (o?.kind === "delivery" && o.job._id === id && o.job.negotiation ? { ...o, job: { ...o.job, negotiation: { ...o.job.negotiation, ...change } } } : o));
  }, []);

  // Free riders, and busy riders with room for another nearby delivery/errand, still get offers.
  const shouldLookForOffers = isOnline && canWork && jobsLoaded && canTakeMore;

  const pollOffers = useCallback(async () => {
    const loc = latest.current;
    if (!loc) return;
    const [deliveriesRes, ridesRes] = await Promise.allSettled([
      riderApi.deliveryOffers(loc.lat, loc.lng),
      // Rides can't be combined with other jobs, so a busy rider only looks for deliveries.
      canTakeRidesRef.current ? riderApi.rideOffers(loc.lat, loc.lng) : Promise.resolve({ rides: [] as Ride[], count: 0 }),
    ]);

    for (const res of [deliveriesRes, ridesRes]) {
      if (res.status === "rejected") {
        const busyWith = activeJobFromError(res.reason);
        if (busyWith) {
          // 409 ACTIVE_JOB: the server knows about a job we haven't picked up yet.
          noteActiveJob(busyWith);
          return;
        }
        if (capacityFromError(res.reason)) {
          // 409 JOB_LIMIT_REACHED (or similar): full up; refresh what we hold and stop showing offers.
          setOffer(null);
          refreshJobs();
          return;
        }
        const b = toWorkBlock(res.reason);
        if (b) {
          setBlock(b);
          setOffer(null);
          return;
        }
      }
    }

    const deliveries = deliveriesRes.status === "fulfilled" ? deliveriesRes.value?.deliveries ?? [] : [];
    const rides = ridesRes.status === "fulfilled" ? ridesRes.value?.rides ?? [] : [];
    const candidates: Offer[] = [
      ...deliveries.filter((d) => d?._id && d.pickup?.lat && !dismissed.current.has(d._id)).map((job) => ({ kind: "delivery" as const, job })),
      ...rides.filter((r) => r?._id && !dismissed.current.has(r._id)).map((job) => ({ kind: "ride" as const, job })),
    ];
    // Both lists come back nearest first; keep whichever is closer.
    const distance = (o: Offer) => (o.kind === "delivery" ? o.job.distanceFromDriver ?? 99 : o.job.distanceToPickupKm ?? 99);
    candidates.sort((a, b) => distance(a) - distance(b));

    const failedBoth = deliveriesRes.status === "rejected" && ridesRes.status === "rejected";
    if (failedBoth) return; // network blip: keep the current card

    const next = candidates[0] ?? null;
    setOffer((current) => {
      // Keep showing the current offer while it's still open.
      const fresh = current && candidates.find((c) => c.job._id === current.job._id);
      if (current && fresh) return withLatestPrice(current, fresh);
      if (current?.pinned) return current;
      if (next) notify(next);
      return next;
    });
  }, [noteActiveJob, refreshJobs]);

  useInterval(pollOffers, shouldLookForOffers ? OFFER_POLL_MS : null);

  useEffect(() => {
    if (shouldLookForOffers && location) pollOffers();
    // Run once when we start looking (and on the first GPS fix), not on every location change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldLookForOffers, !!location]);

  useEffect(() => {
    if (!shouldLookForOffers) setOffer(null);
  }, [shouldLookForOffers]);

  // Live offers over Socket.IO: an event means "check now" (the server decides who sees what).
  // Reconnects to the new server after a failover.
  const serverUrl = useServerUrl();
  useEffect(() => {
    if (!isOnline || !canWork) return;
    const token = getAccessToken();
    if (!token) return;
    const socket = io(serverUrl, { auth: { token }, transports: ["websocket"], reconnectionDelayMax: 15000 });
    const check = () => {
      pollOffers();
    };
    socket.on("delivery:new_request", check);
    socket.on("ride:new_request", check);

    // Negotiated requests. All amounts arrive as what the rider receives.
    type Event = { deliveryId?: string; youReceive?: number; customerOffer?: number; amount?: number; paymentDueBy?: string } | undefined;
    const mine = (p: Event) => {
      const o = offerRef.current;
      return o?.kind === "delivery" && !!p?.deliveryId && o.job._id === String(p.deliveryId) ? o.job : null;
    };
    socket.on("delivery:price_updated", (p: Event) => {
      const amount = Number(p?.youReceive ?? p?.customerOffer);
      if (mine(p) && amount) updateNegotiation(String(p!.deliveryId), { customerOffer: amount });
    });
    socket.on("delivery:offer_selected", (p: Event) => {
      if (!p?.deliveryId) return;
      const job = mine(p);
      const youReceive = Number(p.youReceive ?? p.amount) || null;
      setChosenOffer({ deliveryId: String(p.deliveryId), youReceive, paymentDueBy: p.paymentDueBy ?? null, pickupAddress: job?.pickup?.address });
      dismissOffer(String(p.deliveryId));
      toast.success("The customer chose you. Wait for their payment before you go to the pickup.");
      systemNotify("Your offer was chosen", `${youReceive ? `You'll receive ${naira(youReceive)}. ` : ""}Wait for the customer's payment.`, `offer-${p.deliveryId}`);
    });
    socket.on("delivery:offer_declined", (p: Event) => {
      if (!p?.deliveryId) return;
      if (mine(p)) toast.info("The customer chose another rider. New requests will keep coming.");
      dismissOffer(String(p.deliveryId));
    });
    // Paid: the job is now assigned to this rider.
    socket.on("delivery:assigned", (p: Event) => {
      refreshJobs();
      if (!p?.deliveryId || chosenRef.current?.deliveryId !== String(p.deliveryId)) return;
      setChosenOffer(null);
      toast.success("Payment received. Head to the pickup.");
      systemNotify("Payment received", "Head to the pickup.", `offer-${p.deliveryId}`);
    });
    return () => {
      socket.disconnect();
    };
  }, [isOnline, canWork, pollOffers, serverUrl, dismissOffer, updateNegotiation, refreshJobs]);

  // Stop showing "waiting for payment" once the job is assigned (if the event was missed),
  // or when the customer didn't pay in time (the server cancels it and notifies the rider).
  const chosenAssigned = !!chosenOffer && allDeliveries.some((d) => d._id === chosenOffer.deliveryId);
  useEffect(() => {
    if (!chosenOffer) return;
    const due = chosenOffer.paymentDueBy ? new Date(chosenOffer.paymentDueBy).getTime() + PAYMENT_GRACE_MS : null;
    if (!chosenAssigned && !due) return;
    const t = window.setTimeout(() => setChosenOffer(null), chosenAssigned ? 0 : Math.max(0, due! - Date.now()));
    return () => window.clearTimeout(t);
  }, [chosenOffer, chosenAssigned]);

  const clearBlock = useCallback(() => setBlock(null), []);

  return (
    <Ctx.Provider
      value={{
        kyc,
        kycLoaded,
        refreshKyc,
        isIndividual,
        canWork,
        block,
        clearBlock,
        isOnline,
        busy,
        activeJob,
        activeJobs,
        canTakeMore,
        canTakeRides,
        maxJobs: capacity?.max ?? 1,
        stackRadiusKm: capacity?.stackRadiusKm ?? 3,
        noteActiveJob,
        toggling,
        setOnline,
        location,
        locationError,
        offer,
        dismissOffer,
        openOffer,
        updateNegotiation,
        chosenOffer,
        activeDeliveries,
        allDeliveries,
        deliveriesLoaded,
        activeRide,
        refreshDeliveries,
        refreshRide,
        refreshJobs,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

/** The customer may have changed their price since the last poll. The list doesn't include the rider's own offer, so keep it. */
function withLatestPrice(current: Offer, fresh: Offer): Offer {
  if (current.kind !== "delivery" || fresh.kind !== "delivery") return current;
  const was = current.job.negotiation;
  const now = fresh.job.negotiation;
  if (!was || !now || (was.customerOffer === now.customerOffer && was.expiresAt === now.expiresAt)) return current;
  return { ...current, job: { ...current.job, negotiation: { ...was, ...now, myOffer: now.myOffer ?? was.myOffer } } };
}

function notify(offer: Offer) {
  const to = offer.kind === "delivery" ? dropoffSummary(offer.job) : offer.job.dropoff?.address;
  systemNotify(offer.kind === "ride" ? "New ride request" : "New delivery request", `${offer.job.pickup?.address ?? "Pickup"} → ${to ?? "Drop-off"}`, `offer-${offer.job._id}`);
}

/** A browser notification, only while the tab is in the background. */
function systemNotify(title: string, body: string, tag: string) {
  if (typeof document === "undefined" || document.visibilityState === "visible") return;
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  try {
    const n = new Notification(title, { body, icon: "/icons/icon-192.png", tag });
    n.onclick = () => {
      window.focus();
      n.close();
    };
  } catch {
    // Some browsers only allow notifications from a service worker.
  }
}

/** Where to send the rider for each "can't work" code. */
export function blockRoute(code: WorkBlockCode): { href: string; label: string } | null {
  switch (code) {
    case "KYC_REQUIRED":
      return { href: "/app/rider/onboarding", label: "Finish verification" };
    case "BANK_ACCOUNT_REQUIRED":
      return { href: "/app/rider/bank", label: "Add bank account" };
    case "COMMISSION_LIMIT_REACHED":
      return { href: "/app/rider/commission", label: "Pay commission" };
    default:
      return null;
  }
}
