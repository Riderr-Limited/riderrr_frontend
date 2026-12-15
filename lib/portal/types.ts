// Shapes returned by the developer portal API (/api/merchant).
// Source of truth: riderr-backend DEVELOPER_PORTAL_API.md and MERCHANT_API.md.

export type Mode = "test" | "live";

export interface PortalUser {
  _id?: string;
  id?: string;
  name?: string;
  email?: string;
  phone?: string;
  role: string;
  isVerified?: boolean;
}

export type MerchantStatus = "pending_review" | "active" | "rejected" | "suspended";

export interface MaskedKey {
  prefix: string;
  last4: string;
  createdAt: string | null;
  lastUsedAt: string | null;
}

export type Keys = Record<Mode, MaskedKey | null>;

export interface WebhookEndpoint {
  url: string | null;
  hasSecret: boolean;
}

export type Webhooks = Record<Mode, WebhookEndpoint>;

export interface PickupLocation {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  contactName: string | null;
  contactPhone: string;
  instructions: string | null;
  isDefault: boolean;
}

export type OnboardingStep =
  | "verify_email"
  | "add_pickup_location"
  | "create_test_key"
  | "set_test_webhook"
  | "riderr_approval"
  | "create_live_key"
  | "set_live_webhook";

export interface MerchantAccount {
  id: string;
  businessName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  website: string | null;
  businessAddress: string | null;
  cacNumber: string | null;
  status: MerchantStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
  suspendedReason: string | null;
  liveEnabled: boolean;
  keys: Keys;
  webhooks: Webhooks;
  pickupLocations: PickupLocation[];
  /** How the merchant pays Riderr (set by Riderr). Older backends leave these out. */
  billingMode?: BillingMode;
  billingPeriod?: BillingPeriod;
  paymentTermsDays?: number;
  /** Riderr fixed the billing settings: the merchant can't change them. */
  billingLocked?: boolean;
  /** The merchant's own commission, added on top of Riderr's fee in quotes. */
  commission?: Commission;
  creditLimit: number;
  createdAt: string;
  /** Only on GET /merchant/account. */
  emailVerified?: boolean;
  onboarding?: { steps: { step: OnboardingStep; done: boolean }[]; nextStep: OnboardingStep | null };
}

export interface AccountUpdate {
  businessName?: string;
  contactName?: string;
  contactPhone?: string;
  website?: string | null;
  businessAddress?: string | null;
  cacNumber?: string | null;
}

export interface MerchantSignup {
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  password: string;
  website?: string;
  businessAddress?: string;
  cacNumber?: string;
  billingMode?: BillingMode;
  billingPeriod?: BillingPeriod;
}

export interface NewKey {
  mode: Mode;
  secretKey: string;
  prefix: string;
  last4: string;
  createdAt: string;
}

export interface LocationInput {
  name: string;
  address: string;
  lat: number;
  lng: number;
  contactPhone: string;
  contactName?: string | null;
  instructions?: string | null;
  isDefault?: boolean;
}

export interface WebhookSetResult {
  mode: Mode;
  url: string | null;
  signingSecret?: string;
  hasSecret?: boolean;
}

export interface WebhookTestResult {
  delivered: boolean;
  url: string;
  responseStatus: number | null;
  error: string | null;
  eventId: string;
}

export type EventStatus = "delivered" | "pending" | "sending" | "failed" | "no_endpoint";

export interface WebhookEvent {
  id: string;
  type: string;
  livemode: boolean;
  deliveryId: string | null;
  sequence: number | null;
  status: EventStatus;
  attempts: number;
  nextAttemptAt: string | null;
  lastAttemptAt: string | null;
  lastResponseStatus: number | null;
  lastError: string | null;
  deliveredAt: string | null;
  createdAt: string;
}

export type DeliveryStatus = "searching" | "assigned" | "picked_up" | "delayed" | "delivered" | "cancelled" | "failed";

export interface DeliveryPlace {
  name: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  instructions: string | null;
}

export interface Delivery {
  id: string;
  referenceId: string;
  merchantOrderRef: string | null;
  livemode: boolean;
  status: DeliveryStatus;
  fee: { amount: number | null; currency: string };
  pickup: DeliveryPlace | null;
  dropoff: DeliveryPlace | null;
  recipient: { name: string | null; phone: string | null };
  item: { type: string; description: string | null; weight: number | null; value: number | null };
  estimatedDistanceKm: number | null;
  estimatedDurationMin: number | null;
  rider: {
    name: string;
    phone: string | null;
    vehicle: { type: string | null; plateNumber: string | null; make: string | null; model: string | null };
    location: { lat: number; lng: number; updatedAt?: string } | null;
  } | null;
  cancellation: { by: "merchant" | "riderr"; reason: string | null; fee: number } | null;
  quoteId: string | null;
  /** The merchant's commission on this delivery (naira), from the quote. Older deliveries leave it out. */
  merchantCommission?: number;
  timeline: {
    createdAt: string | null;
    assignedAt: string | null;
    pickedUpAt: string | null;
    deliveredAt: string | null;
    cancelledAt: string | null;
  };
  updatedAt: string | null;
}

export interface HandoverCode {
  code: string;
  qr: string;
  who: string;
}

/** Merchant deliveries have a drop-off code only. Older deliveries may still carry a pickup code. */
export interface DeliveryCodes {
  pickup?: HandoverCode;
  dropoff: HandoverCode;
  /** Live mode only. */
  pickupVerified?: boolean;
  dropoffVerified?: boolean;
}

export type ItemType = "parcel" | "document" | "fragile" | "electronic" | "perishable" | "furniture";

export interface QuoteInput {
  pickupLocationId?: string;
  dropoff: { address: string; lat?: number; lng?: number };
  item?: { type?: ItemType; weight?: number };
  /** Overrides the saved commission for this quote only. */
  commission?: Commission;
}

export interface Quote {
  quoteId: string;
  livemode: boolean;
  fee: {
    amount: number;
    currency: string;
    breakdown: { baseFare: number; distanceFare: number; weightFare: number; itemSurcharge: number; minimumApplied?: boolean };
  };
  /** The merchant's commission; the merchant keeps it. */
  merchantCommission?: Commission & { amount: number };
  /** fee.amount + merchantCommission.amount: the delivery line at checkout. */
  shopperTotal?: number;
  pricingMethod?: string;
  distanceKm: number;
  estimatedDurationMin: number;
  pickup: { pickupLocationId: string | null; name: string | null; address: string; lat: number; lng: number };
  dropoff: { address: string; lat: number; lng: number };
  item: { type: ItemType; weight: number };
  expiresAt: string;
  used: boolean;
  deliveryId: string | null;
  createdAt: string;
  dropoffGeocoded?: { formattedAddress: string };
}

/* ------------------------- Pricing and commission ------------------------- */

export type CommissionType = "none" | "fixed" | "percent";

/** fixed: naira per delivery. percent: % of Riderr's fee. */
export interface Commission {
  type: CommissionType;
  value: number;
}

/** GET /merchant/pricing: the rates merchant deliveries are priced with. */
export interface MerchantRates {
  method: string;
  baseFare: number;
  pricePerKm: number;
  minimumFare: number;
  pricePerKg: number;
  freeWeightKg: number;
  itemSurcharges: Partial<Record<ItemType, number>>;
  distanceMultiplier: number;
  minDistanceMeters: number;
  maxDistanceKm: number;
  roundTo: number;
  averageSpeedKmh: number;
  updatedAt: string | null;
}

/* ------------------------------ Billing ----------------------------- */

export type BillingMode = "prepaid" | "postpaid";
export type BillingPeriod = "weekly" | "monthly";

/** GET/PUT /merchant/billing/settings. The merchant changes billingMode and billingPeriod only. */
export interface BillingSettings {
  billingMode: BillingMode;
  billingPeriod: BillingPeriod;
  paymentTermsDays: number;
  creditLimit: number;
  billingLocked: boolean;
}

export interface PostpaidSummary {
  period: BillingPeriod;
  paymentTermsDays: number;
  currentPeriod: { charges: number; deliveries: number; invoiceOn: string };
  invoicesDue: number;
  overdue: number;
  openInvoices: number;
}

export interface Billing {
  /** Older backends leave it out: treat as prepaid. */
  mode?: BillingMode;
  /** Everything not yet paid. Negative = credit in the merchant's favour. */
  owed: number;
  /** Prepaid: money paid in and not yet used (−owed). */
  balance?: number;
  /** Prepaid: what new deliveries can still use. null for postpaid. */
  available?: number | null;
  currency: string;
  totals: { deliveryFees: number; deliveriesCharged: number; cancellationFees: number; settled: number; adjustments: number };
  inProgress: { orders: number; fees: number };
  creditLimit: number;
  creditAvailable: number | null;
  postpaid?: PostpaidSummary;
}

export type InvoiceStatus = "open" | "overdue" | "paid";

export interface Invoice {
  id: string;
  number: string;
  periodStart: string;
  /** The period ends just before this moment. */
  periodEnd: string;
  issuedAt: string;
  dueDate: string;
  totals: { deliveries: number; deliveryFees: number; cancellationFees: number; adjustments: number };
  total: number;
  amountPaid: number;
  amountDue: number;
  status: InvoiceStatus;
  paidAt: string | null;
  currency: string;
}

export interface InvoiceDetail extends Invoice {
  charges: LedgerEntry[];
}

export type PaymentStatus = "pending" | "successful" | "failed" | "expired";

/** An online payment to Riderr (Flutterwave checkout). */
export interface MerchantPayment {
  id: string;
  reference: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  /** Only while pending, so the merchant can go back and finish. */
  checkoutUrl: string | null;
  channel: string | null;
  paidAt: string | null;
  failureReason: string | null;
  createdAt: string;
}

/** POST /merchant/billing/payments: one of amount / invoiceId / nothing (pay all owed). */
export interface PaymentRequest {
  amount?: number;
  invoiceId?: string;
  redirectUrl?: string;
}

export type LedgerType = "delivery_fee" | "cancellation_fee" | "settlement" | "adjustment";

export interface LedgerEntry {
  id: string;
  type: LedgerType;
  amount: number;
  currency: string;
  description: string;
  deliveryId: string | null;
  referenceId: string | null;
  merchantOrderRef: string | null;
  paymentReference: string | null;
  paidAt: string | null;
  note: string | null;
  createdAt: string;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface Paged<T> {
  items: T[];
  pagination: Pagination;
}
