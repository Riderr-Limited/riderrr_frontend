// Every rider (driver) endpoint from DRIVER_API.md, typed.
// Shapes follow the backend controllers; optional fields are optional because
// older records and company riders leave some of them out.
import axios from "axios";
import { api } from "./api";
import type { RiderNegotiation } from "./negotiation";
import type { Delivery, DeliveryStop } from "./types";

type Envelope<T> = { success: boolean; message?: string; code?: string; data: T };

/** The backend's machine-readable error code (`code` in the error body), if any. */
export function apiCode(error: unknown): string | null {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { code?: string } | undefined;
    return data?.code ?? null;
  }
  if (error && typeof error === "object" && "code" in error && typeof (error as { code: unknown }).code === "string") {
    return (error as { code: string }).code;
  }
  return null;
}

export function apiStatus(error: unknown): number | null {
  return axios.isAxiosError(error) ? error.response?.status ?? null : null;
}

/** Extra fields the backend sends alongside an error (e.g. `owed` and `limit` with COMMISSION_LIMIT_REACHED). */
export function apiErrorBody<T = Record<string, unknown>>(error: unknown): T | null {
  return axios.isAxiosError(error) ? ((error.response?.data as T) ?? null) : null;
}

/** Codes that mean "this rider can't work yet" — each one has its own screen. */
export const WORK_BLOCK_CODES = ["KYC_REQUIRED", "BANK_ACCOUNT_REQUIRED", "COMMISSION_LIMIT_REACHED", "COMPANY_APPROVAL_REQUIRED"] as const;
export type WorkBlockCode = (typeof WORK_BLOCK_CODES)[number];

export function isWorkBlock(code: string | null): code is WorkBlockCode {
  return !!code && (WORK_BLOCK_CODES as readonly string[]).includes(code);
}

/* -------------------------------------------------------------------------- */
/*                              One job at a time                             */
/* -------------------------------------------------------------------------- */

export type ActiveJobType = "delivery" | "ride" | "errand" | "pod";

/** The job a rider is busy with, as the backend reports it (409 ACTIVE_JOB, online-status). */
export interface ActiveJob {
  type: ActiveJobType;
  id: string;
  referenceId?: string | null;
  status: string;
}

/** Statuses the backend counts as "busy" (services/rider/activeJob.service.js). */
export const ACTIVE_JOB_STATUSES: Record<ActiveJobType, string[]> = {
  delivery: ["assigned", "picked_up", "rescue_requested"],
  ride: ["assigned", "accepted", "arrived", "picked_up", "started", "ongoing"],
  errand: ["RIDER_ASSIGNED", "ACCEPTED", "IN_PROGRESS", "AT_PICKUP"],
  pod: ["OUT_FOR_DELIVERY", "AWAITING_CUSTOMER"],
};

export const ACTIVE_JOB_LABEL: Record<ActiveJobType, string> = {
  delivery: "delivery",
  ride: "ride",
  errand: "errand",
  pod: "pay-on-delivery job",
};

export function activeJobHref(job: Pick<ActiveJob, "type" | "id">): string {
  switch (job.type) {
    case "delivery":
      return `/app/rider/deliveries/${job.id}`;
    case "ride":
      return `/app/rider/rides/${job.id}`;
    case "pod":
      return `/app/rider/pod/${job.id}`;
    default:
      return "/app/rider/jobs?tab=errands";
  }
}

/** The active job from a 409 ACTIVE_JOB error, or null. */
export function activeJobFromError(error: unknown): ActiveJob | null {
  if (apiCode(error) !== "ACTIVE_JOB") return null;
  return apiErrorBody<{ activeJob?: ActiveJob }>(error)?.activeJob ?? null;
}

/** A rider can hold up to 3 deliveries/errands with nearby pickups; rides are one at a time. */
export const CAPACITY_CODES = ["ACTIVE_JOB", "JOB_LIMIT_REACHED", "JOB_TOO_FAR"] as const;
export type CapacityCode = (typeof CAPACITY_CODES)[number];

export interface CapacityBlock {
  code: CapacityCode;
  message: string;
  activeJob?: ActiveJob;
  activeJobs: ActiveJob[];
}

/** 409 "can't take this job right now" from a job list or accept, or null. */
export function capacityFromError(error: unknown): CapacityBlock | null {
  const code = apiCode(error);
  if (!code || !(CAPACITY_CODES as readonly string[]).includes(code)) return null;
  const body = apiErrorBody<{ message?: string; activeJob?: ActiveJob; activeJobs?: ActiveJob[] }>(error);
  return {
    code: code as CapacityCode,
    message: body?.message ?? "You can't take this job right now.",
    activeJob: body?.activeJob,
    activeJobs: body?.activeJobs ?? (body?.activeJob ? [body.activeJob] : []),
  };
}

export interface ActiveJobs {
  jobs: ActiveJob[];
  count: number;
  max: number;
  canTakeMore: boolean;
  canTakeRides: boolean;
  stackRadiusKm: number;
}

/* -------------------------------------------------------------------------- */
/*                           Scheduled marketplace                            */
/* -------------------------------------------------------------------------- */

export interface ScheduledItem {
  deliveryId: string;
  referenceId?: string;
  scheduledFor: string;
  /** When it's handed to the rider who booked it (30 min before scheduledFor). */
  releaseAt?: string;
  pickup: { address: string; lat: number; lng: number };
  dropoff: { address: string; lat: number; lng: number };
  stops?: DeliveryStop[];
  item?: { type?: string; description?: string; weight?: number };
  fare?: number;
  estimatedDistanceKm?: number;
  distanceFromYouKm?: number | null;
  claimed?: boolean;
}

/* -------------------------------------------------------------------------- */
/*                               Handover codes                               */
/* -------------------------------------------------------------------------- */

export const CODE_ERRORS = ["CODE_REQUIRED", "CODE_INVALID", "CODE_LOCKED"] as const;

/** Accepts the 6 digits, or the scanned QR text (RIDERR|<deliveryId>|P|123456). */
export function normaliseHandoverCode(raw: string): string {
  const t = raw.trim();
  if (/^RIDERR\|/i.test(t)) return t;
  return t.replace(/\D/g, "");
}

/* -------------------------------------------------------------------------- */
/*                                   Sign up                                  */
/* -------------------------------------------------------------------------- */

export type VehicleType = "bike" | "car" | "van" | "truck";

export interface IndividualSignup {
  name: string;
  email: string;
  phone: string;
  password: string;
  vehicleType: VehicleType;
  plateNumber: string;
  vehicleColor: string;
  referralCode?: string;
}

/* -------------------------------------------------------------------------- */
/*                                     KYC                                    */
/* -------------------------------------------------------------------------- */

export type CheckStatus = "not_started" | "pending" | "passed" | "failed" | "manual_review" | "not_required";
export type KycOverall = "not_started" | "in_progress" | "pending_review" | "approved" | "rejected";
export type NextStep =
  | "submit_nin"
  | "submit_selfie"
  | "submit_vehicle"
  | "add_guarantors"
  | "await_review"
  | "add_bank_account"
  | "contact_support"
  | null;

export interface RiderDocument {
  type: string;
  url: string;
  uploadedAt?: string;
  verified: boolean;
  verifiedAt?: string | null;
  expiryDate?: string | null;
  rejectionReason?: string | null;
}

export interface VehicleDetails {
  vehicleType?: VehicleType;
  plateNumber?: string;
  vehicleColor?: string;
  vehicleMake?: string;
  vehicleModel?: string;
  vehicleYear?: number;
}

export interface KycStatus {
  onboardingType: "individual" | "company";
  required: boolean;
  status?: KycOverall;
  canWork: boolean;
  nextStep?: NextStep;
  rejectionReason?: string;
  message?: string;
  checks?: {
    nin: { status: CheckStatus; last4?: string; attemptsLeft?: number; failureReason?: string };
    face: { status: CheckStatus; attemptsLeft?: number; failureReason?: string };
    vehicle: {
      status: CheckStatus;
      required: string[];
      missing: string[];
      failureReason?: string | null;
      documents: RiderDocument[];
      details?: VehicleDetails;
    };
    guarantors: { status: CheckStatus; required: number; confirmed: number };
    bankAccount: { status: CheckStatus };
  };
}

/* -------------------------------------------------------------------------- */
/*                                Bank and docs                               */
/* -------------------------------------------------------------------------- */

export interface Bank {
  code: string;
  name: string;
}

export interface BankAccount {
  bankName: string;
  bankCode?: string;
  accountName: string;
  accountNumber: string;
  verified?: boolean;
}

export interface SaveBankResult extends BankAccount {
  pendingPayoutsSent?: number;
  pendingPayoutsAmount?: number;
}

export interface DocumentsData {
  documents: RiderDocument[];
  required: string[];
  missing: string[];
  allRequiredVerified: boolean;
}

/* -------------------------------------------------------------------------- */
/*                                 Job offers                                 */
/* -------------------------------------------------------------------------- */

export interface DeliveryOffer extends Delivery {
  distanceFromDriver?: number;
  estimatedPickupTime?: number;
  payment?: { method?: string; status?: string; isPaid?: boolean; cashOnDelivery?: boolean };
  /** The customer is taking offers: accept their price or counter, instead of accepting the job. */
  negotiable?: boolean;
  negotiation?: RiderNegotiation | null;
}

export interface RideStop {
  address: string;
  location?: { coordinates?: [number, number] };
  landmark?: string;
  instructions?: string;
}

export interface Ride {
  _id: string;
  referenceId?: string;
  status: string;
  pickup: RideStop;
  dropoff: RideStop;
  vehicleType?: VehicleType;
  estimatedFare?: number;
  actualFare?: number | null;
  /** Metres. */
  estimatedDistance?: number;
  /** Seconds. */
  estimatedDuration?: number;
  payment?: { method?: string; status?: string };
  distanceToPickupKm?: number;
  requestedAt?: string;
  createdAt?: string;
  customerName?: string;
  customerPhone?: string;
  customerId?: { _id?: string; name?: string; phone?: string } | string | null;
}

/** Ride stops store [lng, lat]; convert for maps. */
export function rideStopCoords(stop?: RideStop | null): { lat: number; lng: number } | null {
  const c = stop?.location?.coordinates;
  if (!c || c.length < 2) return null;
  const [lng, lat] = c;
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

export const RIDE_ACTIVE = ["assigned", "accepted", "arrived", "started", "picked_up", "ongoing"];

export interface CancelResult {
  redispatched?: boolean;
}

export interface RidePayout {
  method?: string;
  status?: string;
  amount?: number;
  commissionDeducted?: number;
  commissionOwed?: number | null;
  error?: string;
}

/* -------------------------------------------------------------------------- */
/*                                 Commission                                 */
/* -------------------------------------------------------------------------- */

export interface Commission {
  owed: number;
  limit: number;
  overLimit: boolean;
  totalCharged?: number;
  totalDeducted?: number;
  totalPaidByRider?: number;
  totalSettledManually?: number;
  openJobs: {
    paymentId: string;
    job?: { type: "delivery" | "ride"; id: string };
    fare: number;
    commission: number;
    recovered: number;
    status: string;
  }[];
  message?: string;
}

export interface CommissionPayment {
  paymentId: string;
  reference: string;
  amount: number;
  method: "card" | "bank_transfer";
  bankDetails?: {
    bankName: string;
    accountNumber: string;
    accountName: string;
    amount: number;
    reference: string;
    expiresAt?: string;
    instructions?: string[];
  };
}

export interface CardDetails {
  number: string;
  cvv: string;
  expiry_month: string;
  expiry_year: string;
  pin?: string;
}

export interface ChargeResult {
  success: boolean;
  message?: string;
  requiresOtp?: boolean;
  requiresPin?: boolean;
  data?: { displayMessage?: string };
}

/* -------------------------------------------------------------------------- */
/*                                  Earnings                                  */
/* -------------------------------------------------------------------------- */

export interface EarningsPeriod {
  jobs: number;
  deliveries?: number;
  rides?: number;
  fares: number;
  commission: number;
  jobEarnings: number;
  bonuses: number;
  totalEarnings: number;
  activeHours: number;
  earningsPerJob: number | null;
  earningsPerActiveHour: number | null;
  cash: { jobs: number; collected: number; commissionCharged: number };
  inApp: {
    jobs: number;
    earned: number;
    paidToBank: number;
    commissionDeductedFromPayouts: number;
    beingSent: number;
    failed: number;
    failedJobs: number;
    awaitingCustomerConfirmation: number;
  };
  daily: { date: string; jobs: number; fares: number; commission: number; earnings: number; cash: number; inApp: number }[];
}

export interface GoalProgress {
  target: number;
  earned: number;
  remaining: number;
  percent: number;
  reached: boolean;
}

export interface Withdrawable {
  rewardsAvailable: number;
  commissionToDeduct: number;
  amount: number;
  minimum: number;
  canWithdraw: boolean;
}

export interface Dashboard {
  paidTo: "rider" | "company" | string;
  today: EarningsPeriod;
  thisWeek: EarningsPeriod;
  thisMonth: EarningsPeriod;
  goals: { daily: GoalProgress | null; weekly: GoalProgress | null } | null;
  pending: { payoutsBeingSent: number; payoutsFailed: number; payoutsFailedJobs: number; awaitingCustomerConfirmation: number };
  bonuses?: { available: number; withdrawing: number; paid: number; totalEarned: number };
  withdrawable?: Withdrawable;
  commissionOwedNow: number;
  bankAccount: { bankName: string; accountLast4: string } | null;
  notes?: Record<string, string>;
}

export interface EarningsItem {
  paymentId: string;
  type: "delivery" | "ride";
  jobId: string;
  referenceId?: string;
  from?: string;
  to?: string;
  date: string;
  method: "app" | "cash";
  fare: number;
  commission: number;
  earnings: number;
  payout: {
    status: string;
    amountSent?: number;
    commissionDeducted?: number;
    sentAt?: string | null;
    reference?: string | null;
    problem?: string | null;
    commissionStatus?: string;
    commissionStillOwed?: number;
  };
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

/* -------------------------------------------------------------------------- */
/*                                  Hotspots                                  */
/* -------------------------------------------------------------------------- */

export type DemandLevel = "low" | "medium" | "high" | "very_high";

export interface HotspotZone {
  id: string;
  center: { lat: number; lng: number };
  bounds: { south: number; west: number; north: number; east: number };
  demandLevel: DemandLevel;
  expectedOrdersPerHour: number;
  openRequestsNow: number;
  ridersNearby: number;
  estimatedWaitMinutes: number | null;
  distanceKm: number;
  inPreferredZone?: boolean;
}

export interface Hotspots {
  generatedAt: string;
  center: { lat: number; lng: number };
  radiusKm: number;
  basedOn?: { historyDays: number; timeWindow: string; dayType: string };
  zones: HotspotZone[];
  suggestions: { zoneId: string; center: { lat: number; lng: number }; distanceKm: number; demandLevel: DemandLevel; estimatedWaitMinutes: number | null; reason: string }[];
  /** Live delivery requests the rider can accept from the map (newer backends). */
  requests?: OpenRequests;
}

/** A paid delivery waiting for a rider, as listed on the hotspots map. */
export interface OpenRequest {
  deliveryId: string;
  referenceId?: string;
  pickup: { address?: string; lat: number; lng: number };
  dropoff: { address?: string; lat?: number; lng?: number };
  stops?: DeliveryStop[];
  negotiable?: boolean;
  negotiation?: RiderNegotiation | null;
  item?: { type?: string; description?: string; weight?: number };
  fare: number;
  currency?: string;
  tripDistanceKm: number | null;
  tripMinutes: number | null;
  distanceFromYouKm: number;
  pickupMinutes?: number;
  customer?: { name?: string; rating?: number } | null;
  canAccept: boolean;
  cannotAcceptReason: string | null;
  accept?: { method: string; url: string };
}

export interface OpenRequests {
  radiusKm: number;
  count: number;
  canAccept: boolean;
  blocked: { code: string; message: string } | null;
  items: OpenRequest[];
}

/** Short reason a request can't be accepted, plus where the rider fixes it. */
export const REQUEST_BLOCK: Record<string, { label: string; href?: string }> = {
  NOT_ONLINE: { label: "Go online to accept jobs", href: "/app/rider" },
  KYC_REQUIRED: { label: "Finish verification", href: "/app/rider/onboarding" },
  BANK_ACCOUNT_REQUIRED: { label: "Add your bank account", href: "/app/rider/bank" },
  COMMISSION_LIMIT_REACHED: { label: "Pay commission owed", href: "/app/rider/commission" },
  COMPANY_APPROVAL_REQUIRED: { label: "Waiting for your company to approve you" },
  JOB_LIMIT_REACHED: { label: "You already have 3 jobs" },
  JOB_TOO_FAR: { label: "Too far from your current jobs" },
  ACTIVE_JOB: { label: "Finish your ride first" },
};

export const requestBlockLabel = (code: string | null | undefined) => (code ? (REQUEST_BLOCK[code]?.label ?? "You can't accept jobs right now") : null);

/* -------------------------------------------------------------------------- */
/*                               Schedule / zones                             */
/* -------------------------------------------------------------------------- */

export interface Shift {
  day: number;
  start: string;
  end: string;
  dayName?: string;
  overnight?: boolean;
  startsAt?: string;
}

export interface PreferredZone {
  name: string;
  lat: number;
  lng: number;
  radiusKm: number;
}

export interface WorkStatus {
  isOnline: boolean;
  isAvailable: boolean;
  paused: boolean;
  pausedUntil: string | null;
  pauseReason: string | null;
  inShift?: boolean;
  currentShift?: Shift | null;
  nextShift?: Shift | null;
}

export interface Schedule {
  timezone: string;
  status: WorkStatus;
  schedule: Shift[];
  shiftReminders: boolean;
  autoOfflineAtShiftEnd: boolean;
  preferredZones: PreferredZone[];
  onlyPreferredZones: boolean;
  goals?: { daily?: number; weekly?: number };
}

/* -------------------------------------------------------------------------- */
/*                              Bonuses / rewards                             */
/* -------------------------------------------------------------------------- */

export interface Incentive {
  id: string;
  type: "challenge" | "peak_pay" | "referral";
  title: string;
  description?: string;
  upcoming?: boolean;
  startsAt?: string;
  endsAt?: string | null;
  reward?: number;
  perJobBonus?: number;
  period?: string;
  referralJobsRequired?: number;
  windows?: { days: number[]; start: string; end: string }[];
  progress?: {
    completed?: number;
    target?: number;
    remaining?: number;
    percent?: number;
    periodEndsAt?: string;
    earned?: boolean;
    activeNow?: boolean;
    nextWindow?: { startsAt: string; start: string; end: string } | null;
    jobsToday?: number;
    earnedToday?: number;
    referred?: { name: string; joinedAt: string; jobsCompleted: number; jobsRequired: number; rewarded: boolean }[];
  };
}

export interface Rewards {
  balance: { available: number; withdrawing: number; paid: number; totalEarned: number };
  withdrawable: Withdrawable;
  items: { id: string; type: string; title: string; description?: string; amount: number; status: string; earnedAt: string }[];
  recentWithdrawals: {
    id: string;
    amount: number;
    commissionDeducted: number;
    amountSent: number;
    status: string;
    bank?: { bankName: string; accountLast4: string };
    error?: string | null;
    createdAt: string;
  }[];
  pagination?: Pagination;
}

export interface Referral {
  code: string;
  shareMessage: string;
  ridersReferred: number;
  rewardsEarned: number;
  rewardedReferrals?: number;
  currentProgramme?: { title: string; reward: number; jobsRequired: number; endsAt: string | null } | null;
}

/* -------------------------------------------------------------------------- */
/*                                 Performance                                */
/* -------------------------------------------------------------------------- */

export interface Performance {
  period: { from: string; to: string; name: string };
  jobs: { offered: number; accepted: number; declined: number; completed: number; cancelledByRider: number; failed: number };
  acceptanceRate: number | null;
  completionRate: number | null;
  cancellationRate: number | null;
  onTimeRate: number | null;
  onTime?: { onTime: number; late: number; measured: number };
  rating: { average: number | null; count: number; distribution: Record<string, number> };
  overall: { rating: number | null; ratingCount: number; totalCompleted: number; deliveriesCompleted: number; ridesCompleted: number; memberSince?: string };
  standing: { level: "top_rider" | "good" | "needs_improvement"; tips: string[] };
  recentReviews: { type: string; rating: number; comment?: string; date: string }[];
  history: { weekStarting: string; completed: number; acceptanceRate: number | null; completionRate: number | null; rating: number | null }[];
  definitions?: Record<string, string>;
}

/* -------------------------------------------------------------------------- */
/*                                  Services                                  */
/* -------------------------------------------------------------------------- */

const data = <T>(p: Promise<{ data: Envelope<T> }>) => p.then((r) => r.data.data);

export const riderApi = {
  /* Onboarding */
  kycStatus: () => data<KycStatus>(api.get("/kyc/status")),
  /** The server waits up to 45 s for NIMC, so wait longer than that: a timeout here would also count as "server down". */
  submitNin: (nin: string) => data<KycStatus>(api.post("/kyc/nin", { nin, consent: true }, { timeout: 60000 })),
  submitSelfie: (file: Blob) => {
    const form = new FormData();
    form.append("selfie", file, "selfie.jpg");
    return data<KycStatus>(api.post("/kyc/selfie", form, { headers: { "Content-Type": "multipart/form-data" }, timeout: 90000 }));
  },
  submitVehicle: (files: Partial<Record<"vehicle_photo" | "vehicle_registration", File>>, details: VehicleDetails) => {
    const form = new FormData();
    for (const [field, file] of Object.entries(files)) if (file) form.append(field, file);
    for (const [key, value] of Object.entries(details)) {
      if (value !== undefined && value !== null && String(value).trim() !== "") form.append(key, String(value).trim());
    }
    return data<KycStatus>(api.post("/kyc/vehicle", form, { headers: { "Content-Type": "multipart/form-data" }, timeout: 90000 }));
  },

  /* Documents */
  documents: () => data<DocumentsData>(api.get("/driver/documents")),
  uploadDocuments: (files: Record<string, File>, expiryDates?: Record<string, string>) => {
    const form = new FormData();
    for (const [field, file] of Object.entries(files)) form.append(field, file);
    if (expiryDates && Object.keys(expiryDates).length) form.append("expiryDates", JSON.stringify(expiryDates));
    return data<DocumentsData>(api.post("/driver/documents", form, { headers: { "Content-Type": "multipart/form-data" }, timeout: 90000 }));
  },
  /** Private files need the auth header, so fetch them as a blob. */
  documentBlob: async (url: string) => {
    const path = url.replace(/^\/?api/, "");
    const res = await api.get(path, { responseType: "blob" });
    return res.data as Blob;
  },

  /* Bank */
  banks: () => data<Bank[]>(api.get("/payments/banks")),
  verifyAccount: (accountNumber: string, bankCode: string) =>
    data<{ accountName: string; accountNumber: string }>(api.get("/payments/verify-account", { params: { accountNumber, bankCode } })),
  bankAccount: () => data<{ paidVia: "company" | "own_account"; bankAccount: BankAccount | null }>(api.get("/driver/bank-account")),
  saveBankAccount: (body: { bankCode: string; accountNumber: string; bankName: string }) =>
    api.put<Envelope<SaveBankResult>>("/driver/bank-account", body).then((r) => r.data),

  /* Profile */
  profile: () => data<{ canGoOnline?: boolean; stats?: Record<string, number> } & Record<string, unknown>>(api.get("/driver/profile")),
  updateVehicle: (body: Partial<VehicleDetails> & { licenseNumber?: string; licenseExpiry?: string }) =>
    api.put<Envelope<unknown>>("/driver/profile", body).then((r) => r.data),

  /* Status and location */
  /** Mid-job, going online returns 200 with isAvailable false and the activeJob. */
  setOnline: (isOnline: boolean) =>
    api
      .post<Envelope<{ isOnline: boolean; isAvailable?: boolean; activeJob?: ActiveJob | null }>>("/driver/online-status", { isOnline })
      .then((r) => r.data),
  setAvailable: (isAvailable: boolean) => api.post("/driver/availability", { isAvailable }),
  sendLocation: (c: { lat: number; lng: number; accuracy?: number | null; heading?: number | null; speed?: number | null }) =>
    api.post("/driver/location", {
      lat: c.lat,
      lng: c.lng,
      ...(c.accuracy != null ? { accuracy: Math.round(c.accuracy) } : {}),
      ...(c.heading != null && Number.isFinite(c.heading) ? { heading: c.heading } : {}),
      ...(c.speed != null && Number.isFinite(c.speed) ? { speed: c.speed } : {}),
    }),

  /* Offers */
  deliveryOffers: (lat: number, lng: number) =>
    data<{ deliveries: DeliveryOffer[]; count: number }>(api.get("/deliveries/driver/nearby", { params: { lat, lng } })),
  rideOffers: (lat: number, lng: number) => data<{ rides: Ride[]; count: number }>(api.get("/rides/driver/nearby", { params: { lat, lng } })),

  /* Deliveries */
  myDeliveries: () => data<Delivery[]>(api.get("/deliveries/driver/my-deliveries")).then((d) => d ?? []),
  delivery: (id: string) => data<Delivery>(api.get(`/deliveries/${id}`)),
  acceptDelivery: (id: string) => api.post<Envelope<unknown>>(`/deliveries/${id}/accept`).then((r) => r.data),
  declineDelivery: (id: string, reason?: string) => api.post(`/deliveries/${id}/reject`, reason ? { reason } : {}),
  /** Needs the customer's pickup code (6 digits or scanned QR text). */
  pickedUp: (id: string, code?: string) => api.post<Envelope<unknown>>(`/deliveries/${id}/start`, code ? { code } : {}).then((r) => r.data),
  /** Needs the recipient's delivery code (6 digits or scanned QR text). Several stops: once per stop, `allDelivered: false` until the last. */
  delivered: (id: string, code?: string) =>
    api
      .post<Envelope<{ allDelivered?: boolean; stopsRemaining?: number; delivery?: Partial<Delivery> } | undefined>>(`/deliveries/${id}/complete`, code ? { code } : {})
      .then((r) => r.data),
  /** Several stops: go to this one next, e.g. when a recipient isn't in yet. */
  setNextStop: (id: string, stopId: string) => api.post<Envelope<unknown>>(`/deliveries/${id}/stops/${stopId}/next`).then((r) => r.data),
  activeJobs: () => data<ActiveJobs>(api.get("/driver/active-jobs")),
  marketplace: (params: { lat?: number; lng?: number; radiusKm?: number }) =>
    data<{ items: ScheduledItem[]; radiusKm: number; count: number }>(api.get("/deliveries/marketplace", { params })),
  claim: (id: string) => data<{ deliveryId: string; scheduledFor: string; releaseAt: string }>(api.post(`/deliveries/${id}/claim`)),
  unclaim: (id: string, reason?: string) => data<{ deliveryId: string; released: boolean }>(api.post(`/deliveries/${id}/unclaim`, reason ? { reason } : {})),
  myScheduled: () => data<{ items: ScheduledItem[] }>(api.get("/driver/scheduled")),
  cancelDelivery: (id: string, reason: string) =>
    api.post<Envelope<CancelResult>>(`/deliveries/${id}/cancel`, { reason }).then((r) => r.data),
  requestHelp: (id: string, body: { reason: string; details?: string; currentLat?: number; currentLng?: number }) =>
    api.post<Envelope<unknown>>(`/rescue/deliveries/${id}/request-help`, body).then((r) => r.data),

  /* Rides */
  activeRide: () => data<Ride | null>(api.get("/rides/active")),
  myRides: (page = 1, limit = 20) =>
    api.get<Envelope<Ride[]> & { pagination?: Pagination }>("/rides/driver/my-rides", { params: { page, limit } }).then((r) => r.data),
  ride: (id: string) => data<Ride>(api.get(`/rides/${id}`)),
  acceptRide: (id: string) => api.post<Envelope<Ride>>(`/rides/${id}/accept`).then((r) => r.data),
  declineRide: (id: string, reason?: string) => api.post(`/rides/${id}/reject`, reason ? { reason } : {}),
  arrived: (id: string) => api.post<Envelope<unknown>>(`/rides/${id}/arrive`).then((r) => r.data),
  startTrip: (id: string) => api.post<Envelope<unknown>>(`/rides/${id}/start`).then((r) => r.data),
  completeTrip: (id: string) => api.post<Envelope<unknown> & { payout?: RidePayout }>(`/rides/${id}/complete`).then((r) => r.data),
  cancelRide: (id: string, reason: string) => api.post<Envelope<CancelResult>>(`/rides/${id}/cancel`, { reason }).then((r) => r.data),

  /* Money */
  commission: () => data<Commission>(api.get("/driver/commission")),
  payCommission: (method: "card" | "bank_transfer", amount?: number) =>
    data<CommissionPayment>(api.post("/driver/commission/pay", { method, ...(amount ? { amount } : {}) }, { timeout: 60000 })),
  chargeCard: (reference: string, cardDetails: CardDetails) =>
    api.post<ChargeResult>("/payments/charge-card", { reference, cardDetails }, { timeout: 90000 }).then((r) => r.data),
  submitOtp: (reference: string, otp: string) => api.post<ChargeResult>("/payments/submit-otp", { reference, otp }, { timeout: 90000 }).then((r) => r.data),
  submitPin: (reference: string, pin: string) => api.post<ChargeResult>("/payments/submit-pin", { reference, pin }, { timeout: 90000 }).then((r) => r.data),
  paymentStatus: (reference: string) =>
    data<{ status: string; amount: number; failureReason?: string }>(api.get(`/payments/status/${encodeURIComponent(reference)}`)),

  dashboard: () => data<Dashboard>(api.get("/driver/dashboard")),
  setGoals: (goals: { daily?: number; weekly?: number }) => api.put<Envelope<unknown>>("/driver/goals", goals).then((r) => r.data),
  earningsHistory: (params: { page?: number; limit?: number; type?: "delivery" | "ride"; method?: "cash" | "app" }) =>
    data<{ items: EarningsItem[]; pagination: Pagination }>(api.get("/driver/earnings/history", { params })),

  /* Demand, schedule */
  hotspots: (params: { lat?: number; lng?: number; radiusKm?: number }) => data<Hotspots>(api.get("/driver/hotspots", { params })),
  schedule: () => data<Schedule>(api.get("/driver/schedule")),
  saveSchedule: (body: { schedule?: { day: number; start: string; end: string }[]; shiftReminders?: boolean; autoOfflineAtShiftEnd?: boolean }) =>
    data<Schedule>(api.put("/driver/schedule", body)),
  saveZones: (body: { preferredZones?: PreferredZone[]; onlyPreferredZones?: boolean }) => data<Schedule>(api.put("/driver/zones", body)),
  pause: (minutes: number, reason?: string) => data<WorkStatus | { status: WorkStatus }>(api.post("/driver/pause", { minutes, ...(reason ? { reason } : {}) })),
  resume: () => data<WorkStatus | { status: WorkStatus }>(api.post("/driver/resume")),

  /* Bonuses */
  incentives: () => data<{ eligible: boolean; incentives: Incentive[]; message?: string }>(api.get("/driver/incentives")),
  rewards: (page = 1) => data<Rewards>(api.get("/driver/rewards", { params: { page, limit: 20 } })),
  withdrawRewards: () =>
    data<{ rewardsWithdrawn: number; commissionDeducted: number; amountSent: number; status: string; bank?: { bankName: string; accountLast4: string } }>(
      api.post("/driver/rewards/withdraw", {}, { timeout: 90000 }),
    ),
  referral: () => data<Referral>(api.get("/driver/referral")),

  /* Performance */
  performance: (period: "week" | "month" | "year" | "all") => data<Performance>(api.get("/driver/performance", { params: { period } })),
};
