// Every backend call the web app makes, mirroring the mobile app's services.
import { api } from "./api";
import type {
  AppNotification,
  ChatMessage,
  Company,
  Delivery,
  Errand,
  FareQuote,
  PodOrder,
  Settlement,
  SupportChatMessage,
  SupportTicket,
  TicketMessage,
  TransferInit,
} from "./types";

type Envelope<T> = { success: boolean; message?: string; data: T };

/* ---------------------------- Deliveries ---------------------------- */

export interface DeliveryRequestPayload {
  pickupAddress: string;
  pickupLat: number;
  pickupLng: number;
  pickupName: string;
  pickupPhone: string;
  /** One drop-off. Leave these out when sending `stops`. */
  dropoffAddress?: string;
  dropoffLat?: number;
  dropoffLng?: number;
  recipientName?: string;
  recipientPhone?: string;
  /** 2 to 5 drop-offs, delivered in this order. */
  stops?: { address: string; lat: number; lng: number; recipientName: string; recipientPhone: string; itemDescription?: string }[];
  companyId?: string | null;
  itemWeight: number;
  itemValue: number;
  itemType: string;
  itemDescription?: string;
  /** Payment always happens on the hosted checkout page now; cash is refused (CASH_NOT_ACCEPTED). */
  paymentMethod?: "checkout";
  /** Optional: book for later, 30 minutes to 7 days ahead (ISO with offset). */
  scheduledFor?: string;
  quoteId?: string;
  expectedFare?: number;
  /** Let riders accept or counter `offerAmount`; the customer pays after choosing one. Not for scheduled deliveries. */
  negotiate?: boolean;
  offerAmount?: number;
}

export interface HandoverCode {
  code: string;
  qr: string;
  verified: boolean;
  verifiedAt: string | null;
  locked: boolean;
  who?: string;
}

export interface DeliveryCodes {
  deliveryId: string;
  referenceId?: string;
  pickup: HandoverCode;
  dropoff: HandoverCode;
  /** Several drop-offs: a different code for each recipient. */
  stops?: (HandoverCode & { stopId: string; order: number; name?: string; phone?: string; address?: string; itemDescription?: string })[];
}

export interface CheckoutLink {
  link: string;
  reference: string;
  amount: number;
  currency: string;
  channels: string[];
  expiresAt: string | null;
}

export interface ErrandPayment {
  reference: string;
  status: string;
  total: number;
  itemMoney: number;
  deliveryFee: number;
  itemMoneyStatus?: string;
  payoutStatus?: string;
  refund?: { status: string; amount: number } | null;
}

export interface ErrandQuote {
  reference: string;
  total: number;
  itemMoney: number;
  deliveryFee: number;
  currency?: string;
}

export const deliveries = {
  mine: async () => (await api.get<Envelope<Delivery[]>>("/deliveries/my")).data.data ?? [],
  get: async (id: string) => (await api.get<Envelope<Delivery>>(`/deliveries/${id}`)).data.data,
  customerActive: async () =>
    (await api.get<Envelope<Delivery | null>>("/deliveries/customer/active")).data.data,
  quote: async (payload: {
    pickupLat: number;
    pickupLng: number;
    dropoffLat?: number;
    dropoffLng?: number;
    /** Several drop-offs, instead of dropoffLat / dropoffLng. */
    stops?: { lat: number; lng: number }[];
    itemType: string;
    itemWeight: number;
  }) => (await api.post<Envelope<FareQuote>>("/deliveries/calculate-fare", payload)).data,
  nearbyDrivers: async (lat: number, lng: number, radius = 5) =>
    (
      await api.get("/deliveries/nearby-drivers", { params: { lat, lng, radius } })
    ).data as { data?: { summary?: { total?: number; closestDriver?: { eta?: { text?: string } } } } },
  request: async (payload: DeliveryRequestPayload) =>
    (await api.post("/deliveries/request", payload)).data as Envelope<{
      delivery: Delivery;
      deliveryId?: string;
      /** "wait_for_offers" for a negotiated booking: nothing to pay yet. */
      nextAction?: string;
      requiresPayment?: boolean;
      payment?: { nextAction?: string; reference?: string };
    }>,
  cancel: async (id: string, reason: string) =>
    (await api.post<Envelope<unknown>>(`/deliveries/${id}/cancel`, { reason })).data,
  retrySearch: async (id: string) => (await api.post(`/deliveries/${id}/retry-search`)).data,
  /** Pickup and drop-off handover codes (only the customer who booked it). */
  codes: async (id: string) => (await api.get<Envelope<DeliveryCodes>>(`/deliveries/${id}/codes`)).data.data,
};

/* ----------------------------- Payments ----------------------------- */

export const payments = {
  /** Hosted checkout page (card, bank transfer, OPay, USSD). Send exactly one job id. */
  checkout: async (job: { deliveryId?: string; rideId?: string; errandId?: string }, redirectUrl: string) =>
    (await api.post<Envelope<CheckoutLink>>("/payments/checkout", { ...job, redirectUrl }, { timeout: 60000 })).data.data,
  /** `code`/`message` come beside `data`, e.g. AMOUNT_MISMATCH when less than the fare was paid. */
  status: async (reference: string) => {
    const res = (
      await api.get<
        Envelope<{ status: string; amount: number; paymentMethod?: string; failureReason?: string; deliveryId?: string; rideId?: string; errandId?: string }> & { code?: string }
      >(`/payments/status/${encodeURIComponent(reference)}`)
    ).data;
    return { ...res.data, code: res.code, message: res.code ? res.message : undefined };
  },
  initializeTransfer: async (deliveryId: string) =>
    (await api.post<Envelope<TransferInit>>("/payments/initialize", { deliveryId, paymentType: "transfer" })).data,
  verify: async (reference: string) =>
    (await api.get<Envelope<{ status: string; reference: string }>>(`/payments/verify/${reference}`)).data,
  forDelivery: async (deliveryId: string) =>
    (await api.get<Envelope<{ reference?: string; status?: string }>>(`/payments/for-delivery/${deliveryId}`)).data,
  completeAndSettle: async (deliveryId: string, review?: string, rating?: number) =>
    (
      await api.post<Envelope<Settlement>>(`/payments/complete-and-settle/${deliveryId}`, {
        verified: true,
        review,
        ...(rating ? { rating } : {}),
      })
    ).data,
};

/* ------------------------------ Errands ----------------------------- */

export const errands = {
  list: async () =>
    (await api.get<Envelope<Errand[]>>("/errands", { params: { status: "all", limit: 50 } })).data.data ?? [],
  create: async (body: Record<string, unknown>) => (await api.post<Envelope<Errand> & { payment?: ErrandQuote }>("/errands", body)).data,
  payment: async (id: string) => (await api.get<Envelope<ErrandPayment>>(`/errands/${id}/payment`)).data.data,
  cancel: async (id: string, reason: string) =>
    (await api.patch<Envelope<unknown> & { refund?: { refundPending?: boolean; amount?: number } }>(`/errands/${id}/cancel`, { reason })).data,
  confirmCompletion: async (id: string) =>
    (
      await api.patch<
        Envelope<unknown> & { settlement?: { riderFee?: number; spent?: number; itemMoneySent?: number; paidToRider?: number; refundToCustomer?: number } }
      >(`/errands/${id}/confirm-completion`)
    ).data,
  dispute: async (id: string, details: string) => (await api.post<Envelope<unknown>>(`/errands/${id}/dispute`, { details })).data,
  // Rider actions
  accept: async (id: string) => (await api.patch<Envelope<unknown>>(`/errands/${id}/accept`)).data,
  start: async (id: string) =>
    (await api.patch<Envelope<unknown> & { itemMoney?: { status: string; amount?: number; to?: string; error?: string } }>(`/errands/${id}/start`)).data,
  /** Retry sending the item money if it failed at start. Never sends twice. */
  retryItemMoney: async (id: string) =>
    (await api.post<Envelope<{ status: string; amount?: number; to?: string; error?: string }>>(`/errands/${id}/item-money`)).data,
  atPickup: async (id: string) => (await api.patch<Envelope<unknown>>(`/errands/${id}/at-pickup`)).data,
  recordExpense: async (id: string, body: { actualSpend: number; note?: string; receiptUrl?: string }) =>
    (await api.post<Envelope<{ balanceReturned?: number }>>(`/errands/${id}/expense`, body)).data,
  complete: async (id: string, body: { note?: string }) => (await api.patch<Envelope<unknown>>(`/errands/${id}/complete`, body)).data,
};

/* -------------------------- Pay on delivery ------------------------- */

export const pod = {
  list: async () =>
    (await api.get<Envelope<PodOrder[]>>("/pod", { params: { status: "all", limit: 50 } })).data.data ?? [],
  get: async (id: string) => (await api.get<Envelope<PodOrder>>(`/pod/${id}`)).data.data,
  create: async (body: Record<string, unknown>) => (await api.post<Envelope<PodOrder>>("/pod", body)).data,
  cancel: async (id: string, reason: string) => (await api.patch<Envelope<unknown>>(`/pod/${id}/cancel`, { reason })).data,
  reject: async (id: string, reason: string) => (await api.post<Envelope<unknown>>(`/pod/${id}/reject`, { reason })).data,
  // Rider actions
  markAwaiting: async (id: string) => (await api.patch<Envelope<unknown>>(`/pod/${id}/awaiting`)).data,
  recordPayment: async (id: string, note?: string) => (await api.post<Envelope<unknown>>(`/pod/${id}/payment`, { note })).data,
};

export const companies = {
  list: async () => (await api.get<Envelope<Company[]>>("/companies")).data.data ?? [],
};

/* ------------------------------- Chat ------------------------------- */

export const chat = {
  messages: async (deliveryId: string) =>
    (await api.get<Envelope<ChatMessage[]>>(`/chat/${deliveryId}/messages`, { params: { page: 1, limit: 50 } })).data.data ?? [],
  send: async (deliveryId: string, message: string) =>
    (await api.post<Envelope<ChatMessage>>(`/chat/${deliveryId}/message`, { message })).data,
};

/* ------------------------------ Support ----------------------------- */

export const support = {
  tickets: async () =>
    (await api.get<Envelope<SupportTicket[]>>("/v1/support/tickets", { params: { status: "open" } })).data.data ?? [],
  ticket: async (id: string) => (await api.get<Envelope<SupportTicket>>(`/v1/support/tickets/${id}`)).data.data,
  ticketMessages: async (id: string) =>
    (await api.get<Envelope<TicketMessage[]>>(`/v1/support/tickets/${id}/messages`)).data.data ?? [],
  createTicket: async (body: { issueType: string; title: string; description: string }) =>
    (await api.post<Envelope<SupportTicket>>("/v1/support/tickets", body)).data,
  chatHistory: async () =>
    (await api.get<Envelope<SupportChatMessage[]>>("/admin-chat/messages", { params: { limit: 50 } })).data.data ?? [],
};

/* --------------------------- Notifications -------------------------- */

export const notifications = {
  list: async (page = 1, limit = 20) =>
    (await api.get("/notifications", { params: { page, limit } })).data as {
      data: AppNotification[];
      pagination?: { total?: number; unreadCount?: number; pages?: number };
    },
  markRead: async (id: string) => api.put(`/notifications/${id}/read`),
  markAllRead: async () => api.put("/notifications/read-all"),
  remove: async (id: string) => api.delete(`/notifications/${id}`),
  clearRead: async () => api.delete("/notifications/clear-read"),
  preferences: async () =>
    ((await api.get("/users/preferences")).data?.data?.notifications ?? {}) as {
      push?: boolean;
      email?: boolean;
      sms?: boolean;
    },
  savePreferences: async (prefs: { push: boolean; email: boolean; sms: boolean }) =>
    api.put("/users/preferences", { notifications: prefs }),
};

/* ------------------------------ Account ----------------------------- */

export const account = {
  updateProfile: async (body: { name: string; phone: string }) => (await api.put("/auth/profile", body)).data,
  changePassword: async (currentPassword: string, newPassword: string) =>
    (await api.post("/auth/change-password", { currentPassword, newPassword })).data,
};

// Rider endpoints live in ./rider-api.ts.
