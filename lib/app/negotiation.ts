/**
 * Negotiated delivery prices (backend: NEGOTIATION_API.md).
 * The customer books with their own price; nearby riders accept it or counter;
 * the customer chooses one offer and pays that price. Riders only ever see and
 * send what they receive (their share).
 */
import { api, errorMessage } from "./api";
import { apiCode } from "./rider-api";
import type { Delivery, DeliveryNegotiation } from "./types";

type Envelope<T> = { success: boolean; message?: string; data: T };

/** From calculate-fare: the suggested price and the allowed range. */
export interface PriceLimits {
  recommendedFare: number;
  minOffer: number;
  maxOffer: number;
}

/** One rider's offer, as the customer sees it. */
export interface RiderOffer {
  id: string;
  type: "accept" | "counter";
  amount: number;
  status: string;
  expiresAt: string;
  differenceFromYourOffer?: number;
  rider: {
    name: string;
    avatarUrl: string | null;
    rating: number | null;
    totalRatings: number;
    completedTrips: number;
    vehicle: { type: string; color: string | null; plateNumber: string | null };
    distanceToPickupKm: number | null;
    etaMinutes: number | null;
  } | null;
}

export interface Negotiation {
  deliveryId: string;
  status: "open" | "awaiting_payment" | "agreed" | "expired";
  recommendedFare: number;
  customerOffer: number;
  minOffer: number;
  maxOffer: number;
  agreedFare: number | null;
  selectedOfferId: string | null;
  expiresAt: string;
  paymentDueBy: string | null;
  offers: RiderOffer[];
}

/** The rider's own offer on a request. */
export interface MyOffer {
  id: string;
  type: "accept" | "counter";
  amount: number;
  status: string;
  expiresAt: string;
}

/** What a rider sees on a negotiable request (all amounts are what they receive). */
export interface RiderNegotiation extends DeliveryNegotiation {
  customerOffer: number;
  recommendedFare: number;
  minOffer: number;
  maxOffer: number;
  expiresAt: string;
  myOffer?: MyOffer | null;
}

export const negotiation = {
  /* Customer */
  offers: async (deliveryId: string) => (await api.get<Envelope<Negotiation>>(`/deliveries/${deliveryId}/offers`)).data.data,
  changePrice: async (deliveryId: string, offerAmount: number) =>
    (await api.patch<Envelope<Negotiation>>(`/deliveries/${deliveryId}/negotiation`, { offerAmount })).data.data,
  choose: async (deliveryId: string, offerId: string) =>
    (await api.post<Envelope<{ agreedFare: number; rider: { name: string }; negotiation: Negotiation }>>(`/deliveries/${deliveryId}/offers/${offerId}/select`)).data.data,

  /* Rider */
  send: async (deliveryId: string, body: { action: "accept" } | { action: "counter"; amount: number }) =>
    (await api.post<Envelope<{ offer: MyOffer; negotiation: RiderNegotiation }>>(`/deliveries/${deliveryId}/offers`, body)).data.data,
  withdraw: async (deliveryId: string) => (await api.delete<Envelope<{ withdrawn: boolean }>>(`/deliveries/${deliveryId}/offers/mine`)).data.data,
};

const MESSAGES: Record<string, string> = {
  NEGOTIATION_CLOSED: "This request is no longer taking offers.",
  OFFER_UNAVAILABLE: "This rider withdrew their offer. Choose another.",
  OFFER_EXPIRED: "This offer has expired. Choose another, or wait for new offers.",
  RIDER_UNAVAILABLE: "This rider can't take the job any more. Choose another.",
  ALREADY_DECLINED: "You declined this request.",
};

/** Out-of-range errors keep the server's own wording, which has the exact amounts. */
export const offerError = (e: unknown, fallback: string) => MESSAGES[apiCode(e) ?? ""] ?? errorMessage(e, fallback);

/** Still collecting rider offers: there's nothing to pay yet. */
export const isTakingOffers = (d: Pick<Delivery, "status" | "negotiation">) => d.status === "created" && !!d.negotiation?.enabled && d.negotiation.status === "open";

/** A rider was chosen and is waiting for the customer to pay. */
export const isAwaitingAgreedPayment = (d: Pick<Delivery, "status" | "negotiation">) =>
  d.status === "created" && !!d.negotiation?.enabled && d.negotiation.status === "awaiting_payment";

/** "4 min" / "45 s" until a time, or null once it has passed. */
export function timeLeft(iso: string | null | undefined, now: number): string | null {
  if (!iso) return null;
  const s = Math.ceil((new Date(iso).getTime() - now) / 1000);
  if (!(s > 0)) return null;
  return s >= 60 ? `${Math.ceil(s / 60)} min` : `${s} s`;
}
