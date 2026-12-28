export type AppRole = "customer" | "driver";

export interface DriverProfile {
  licenseNumber?: string;
  licenseExpiry?: string;
  vehicleType?: string;
  vehicleMake?: string;
  vehicleModel?: string;
  vehicleYear?: number | string;
  vehicleColor?: string;
  plateNumber?: string;
  approvalStatus?: string;
  isOnline?: boolean;
  isAvailable?: boolean;
  rating?: { average?: number; totalRatings?: number };
}

export interface AppUser {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: AppRole | "company_admin" | "admin";
  isVerified?: boolean;
  companyId?: string | null;
  avatarUrl?: string | null;
  driverProfile?: DriverProfile | null;
}

export interface Place {
  address: string;
  lat: number;
  lng: number;
}

export interface Stop {
  address: string;
  name?: string;
  phone?: string;
  lat: number;
  lng: number;
  instructions?: string;
  /** Several drop-offs: which of `stops` this is. */
  stopId?: string;
}

/** One of several drop-offs. */
export interface DeliveryStop extends Stop {
  _id?: string;
  order: number;
  itemDescription?: string;
  status?: "pending" | "delivered";
  deliveredAt?: string;
}

/** A price the customer and riders agree on (lib/app/negotiation.ts). */
export interface DeliveryNegotiation {
  enabled?: boolean;
  status?: "open" | "awaiting_payment" | "agreed" | "expired";
  customerOffer?: number;
  agreedFare?: number;
  expiresAt?: string;
}

export interface Delivery {
  _id: string;
  status: string;
  pickup: Stop;
  /** With several stops, the one the rider is heading to now. */
  dropoff: Stop;
  /** Only when there's more than one drop-off. */
  stops?: DeliveryStop[];
  negotiation?: DeliveryNegotiation | null;
  createdAt: string;
  updatedAt?: string;
  itemType?: string;
  itemDetails?: { type?: string; description?: string };
  customerName?: string;
  customerPhone?: string;
  recipientName?: string;
  recipientPhone?: string;
  fare?: { totalFare?: number; currency?: string; formatted?: string };
  payment?: { status?: string; method?: string; reference?: string };
  paymentStatus?: string;
  paymentMethod?: string;
  estimatedDistanceKm?: number;
  estimatedDurationMin?: number;
  estimatedTime?: number;
  referenceId?: string;
  /** Present when the delivery uses pickup/drop-off codes (the codes themselves are never sent to riders). */
  handover?: { pickup?: { attempts?: number; verifiedAt?: string | null; lockedAt?: string | null }; dropoff?: { attempts?: number; verifiedAt?: string | null; lockedAt?: string | null } } | null;
  /** Unpaid deliveries are cancelled at this time (15 minutes after booking). */
  paymentExpiresAt?: string;
  /** Scheduled delivery: held until releaseAt (30 min before scheduledFor). */
  schedule?: { scheduledFor?: string; releaseAt?: string; hold?: boolean; claimedBy?: unknown } | null;
  driverDetails?: {
    name?: string;
    phone?: string;
    rating?: number;
    currentLocation?: { lat: number; lng: number };
    vehicle?: { type?: string; make?: string; model?: string; plateNumber?: string };
  };
}

export interface FareQuote {
  quoteId?: string;
  fare?: { totalFare?: number; formatted?: string };
  distance?: { formatted?: string };
  estimatedDuration?: { formatted?: string };
  fareBreakdown?: { label: string; amount: number }[];
  /** For "offer your price" (servers with negotiation only). */
  negotiation?: { recommendedFare: number; minOffer: number; maxOffer: number } | null;
  /** Several stops: a shorter order, as positions in the `stops` sent. */
  suggestedOrder?: { order: number[]; savesKm: number; savesFare: number } | null;
}

export interface BankDetails {
  bankName: string;
  accountNumber: string;
  accountName: string;
  narration?: string;
}

export interface TransferInit {
  paymentId: string;
  reference: string;
  amount: number;
  amountFormatted: string;
  status: string;
  bankAccount: BankDetails;
}

export interface Settlement {
  deliveryId: string;
  paymentId: string;
  status: string;
  settlement?: {
    success: boolean;
    companyReceived: string;
    platformFee: string;
    transferStatus: string;
  };
}

export interface Company {
  _id: string;
  name: string;
  address?: string;
  city?: string;
  state?: string;
}

export interface Errand {
  _id: string;
  referenceId: string;
  status: string;
  errandType: string;
  description: string;
  specialInstructions?: string;
  spendingLimit?: number;
  customerAdvance?: number;
  actualSpend?: number;
  balanceReturned?: number;
  serviceFee?: number;
  paymentStatus?: string;
  paymentMethod?: string;
  pickupLocation: { address: string; instructions?: string };
  destination?: { address: string };
  companyId?: { name: string } | null;
  customerId?: { name: string; phone?: string } | null;
  disputeRaised?: boolean;
  createdAt: string;
}

export interface PodOrder {
  _id: string;
  referenceId: string;
  status: string;
  amountToCollect: number;
  inspectionAllowed: boolean;
  product: { name: string; description?: string; quantity?: number };
  pickup: { address: string; instructions?: string };
  dropoff: {
    address: string;
    recipientName?: string;
    recipientPhone?: string;
    instructions?: string;
  };
  companyId?: { name: string; contactPhone?: string } | null;
  paymentStatus?: string;
  createdAt: string;
}

export interface ChatMessage {
  _id: string;
  deliveryId: string;
  senderId: { _id: string; role?: string; name?: string; fullName?: string };
  message: string;
  createdAt: string;
}

export interface SupportTicket {
  _id: string;
  ticketId: string;
  title: string;
  description?: string;
  issueType: string;
  status: string;
  createdAt: string;
  user?: { name: string; email: string };
}

export interface TicketMessage {
  _id?: string;
  senderId?: { name?: string; email?: string };
  text: string;
  timestamp: string;
}

export interface SupportChatMessage {
  _id: string;
  senderId: { _id: string; name: string; role?: string };
  message: string;
  isAdminMessage?: boolean;
  createdAt: string;
}

export interface AppNotification {
  _id: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  data?: Record<string, unknown>;
}
