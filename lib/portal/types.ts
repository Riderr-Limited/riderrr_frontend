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
  /** The merchant's payment gateway connection (how Riderr's fee is paid). Older backends leave it out. */
  settlement?: SettlementState;
  /** Riderr agreed to bill this merchant: live orders may go without a split payment. */
  allowBilled?: boolean;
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

export interface DeliveryCodes {
  pickup: HandoverCode;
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
}

export interface Quote {
  quoteId: string;
  livemode: boolean;
  fee: {
    amount: number;
    currency: string;
    breakdown: { baseFare: number; distanceFare: number; weightFare: number; itemSurcharge: number };
  };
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
  /** How the shop's checkout must split the payment. null until a gateway is connected. */
  settlement?: QuoteSettlement | null;
}

export type QuoteSettlement =
  | {
      gateway: "paystack";
      subaccount: string;
      riderrAmount: number;
      riderrAmountKobo: number;
      bearer: string;
      note: string;
    }
  | {
      gateway: "flutterwave";
      subaccounts: { id: string; transaction_charge_type: string; transaction_charge: number }[];
      riderrAmount: number;
      note: string;
    };

export interface Billing {
  owed: number;
  currency: string;
  totals: { deliveryFees: number; deliveriesCharged: number; cancellationFees: number; settled: number; adjustments: number };
  inProgress: { orders: number; fees: number };
  creditLimit: number;
  creditAvailable: number | null;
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

/* ----------------------------- Settlement ---------------------------- */

export type Gateway = "paystack" | "flutterwave";

export interface SettlementState {
  connected: boolean;
  gateway: Gateway | null;
  keyLast4: string | null;
  keyMode: Mode | null;
  subaccountCode: string | null;
  subaccountCreatedByRiderr: boolean;
  connectedAt: string | null;
  lastError: string | null;
}

export interface RiderrBank {
  bankName: string | null;
  bankCode: string | null;
  accountName: string | null;
  accountNumber: string | null;
}

/** GET/PUT/DELETE /merchant/settlement */
export interface SettlementInfo extends SettlementState {
  riderrBank: RiderrBank;
  /** False when Riderr can't store gateway keys yet (SETTLEMENT_UNAVAILABLE). */
  canConnect: boolean;
}

export interface SettlementConnect {
  gateway: Gateway;
  secretKey: string;
  subaccountCode?: string;
}

/** GET /merchant/settlement/check */
export interface PaymentCheck {
  reference: string;
  found: boolean;
  paid: boolean;
  status: string | null;
  amount: number | null;
  currency: string | null;
  /** null: the gateway doesn't show the split (Flutterwave); it's confirmed at settlement. */
  riderrShare: number | null;
  /** null when no fee was sent, or riderrShare is null. */
  enoughForFee: boolean | null;
}

export type SettlementStatus = "verified" | "unconfirmed" | "settled" | "written_off";

export interface SettlementRecord {
  id: string;
  deliveryId: string | null;
  referenceId: string | null;
  merchantOrderRef: string | null;
  gateway: Gateway;
  paymentReference: string;
  orderAmount: number | null;
  expectedFee: number;
  verifiedShare: number | null;
  status: SettlementStatus;
  overdue: boolean;
  paidAt: string | null;
  gatewaySettlementId: string | null;
  settledAt: string | null;
  settledBy: string | null;
  note: string | null;
  createdAt: string;
}
