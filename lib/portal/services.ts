// Every developer portal endpoint (DEVELOPER_PORTAL_API.md), one function each.
// All of them throw PortalError ({ status, code, message }) on failure.

import { portalApi, toPortalError } from "./api";
import type {
  AccountUpdate,
  Billing,
  BillingMode,
  BillingPeriod,
  BillingSettings,
  Commission,
  Delivery,
  DeliveryCodes,
  DeliveryStatus,
  EventStatus,
  Invoice,
  InvoiceDetail,
  InvoiceStatus,
  Keys,
  LedgerEntry,
  LedgerType,
  LocationInput,
  MerchantAccount,
  MerchantPayment,
  MerchantRates,
  Mode,
  NewKey,
  Paged,
  Pagination,
  PaymentRequest,
  PaymentStatus,
  PickupLocation,
  Quote,
  QuoteInput,
  WebhookEvent,
  WebhookSetResult,
  WebhookTestResult,
  Webhooks,
} from "./types";

type Query = Record<string, string | number | undefined | null>;

function clean(query: Query): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null && v !== "") out[k] = v;
  return out;
}

async function call<T>(fn: () => Promise<{ data: { data: T } }>): Promise<T> {
  try {
    const res = await fn();
    return res.data.data;
  } catch (e) {
    throw toPortalError(e);
  }
}

async function callWithMessage<T>(fn: () => Promise<{ data: { data: T; message?: string } }>): Promise<{ data: T; message?: string }> {
  try {
    const res = await fn();
    return { data: res.data.data, message: res.data.message };
  } catch (e) {
    throw toPortalError(e);
  }
}

async function paged<T>(url: string, params: Query): Promise<Paged<T>> {
  try {
    const res = await portalApi.get(url, { params: clean(params) });
    const items = (res.data.data ?? []) as T[];
    const pagination = (res.data.pagination ?? { total: items.length, page: 1, limit: items.length, pages: 1 }) as Pagination;
    return { items, pagination };
  } catch (e) {
    throw toPortalError(e);
  }
}

const enc = encodeURIComponent;

/** A date input's YYYY-MM-DD as the start / end of that day in the merchant's time zone (ISO, UTC). */
export function dayStart(day?: string) {
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return undefined;
  const d = new Date(`${day}T00:00:00`);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

export function dayEnd(day?: string) {
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return undefined;
  const d = new Date(`${day}T23:59:59.999`);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

/* ------------------------------ Account ----------------------------- */

export const getAccount = () => call<MerchantAccount>(() => portalApi.get("/merchant/account"));

export const updateAccount = (changes: AccountUpdate) =>
  call<MerchantAccount>(() => portalApi.put("/merchant/account", changes));

/* ------------------------------- Keys ------------------------------- */

export const getKeys = () => call<Keys>(() => portalApi.get("/merchant/keys"));

export const rollKey = (mode: Mode) =>
  callWithMessage<NewKey>(() => portalApi.post(`/merchant/keys/${mode}/roll`));

/* ------------------------- Pickup locations ------------------------- */

export const listLocations = () => call<PickupLocation[]>(() => portalApi.get("/merchant/pickup-locations"));

export const addLocation = (input: LocationInput) =>
  call<PickupLocation>(() => portalApi.post("/merchant/pickup-locations", input));

export const updateLocation = (id: string, changes: Partial<LocationInput>) =>
  call<PickupLocation>(() => portalApi.put(`/merchant/pickup-locations/${enc(id)}`, changes));

export const deleteLocation = (id: string) =>
  call<{ id: string; deleted: boolean }>(() => portalApi.delete(`/merchant/pickup-locations/${enc(id)}`));

/* ------------------------------ Webhooks ---------------------------- */

export const getWebhooks = () => call<Webhooks>(() => portalApi.get("/merchant/webhooks"));

export const setWebhook = (mode: Mode, url: string | null) =>
  callWithMessage<WebhookSetResult>(() => portalApi.put(`/merchant/webhooks/${mode}`, { url }));

export const rollWebhookSecret = (mode: Mode) =>
  callWithMessage<{ mode: Mode; signingSecret: string }>(() => portalApi.post(`/merchant/webhooks/${mode}/secret`));

export const testWebhook = (mode: Mode) =>
  call<WebhookTestResult>(() => portalApi.post(`/merchant/webhooks/${mode}/test`, undefined, { timeout: 60000 }));

export const listWebhookEvents = (
  mode: Mode,
  filters: { status?: EventStatus[] | string; type?: string; deliveryId?: string; page?: number; limit?: number } = {},
) =>
  paged<WebhookEvent>("/merchant/webhooks/events", {
    mode,
    status: Array.isArray(filters.status) ? filters.status.join(",") : filters.status,
    type: filters.type,
    deliveryId: filters.deliveryId,
    page: filters.page,
    limit: filters.limit,
  });

export const resendWebhookEvent = (eventId: string) =>
  call<WebhookEvent>(() => portalApi.post(`/merchant/webhooks/events/${enc(eventId)}/resend`));

/* ----------------------------- Deliveries --------------------------- */

export const listDeliveries = (
  mode: Mode,
  filters: { status?: DeliveryStatus[]; merchantOrderRef?: string; from?: string; to?: string; page?: number; limit?: number } = {},
) =>
  paged<Delivery>("/merchant/deliveries", {
    mode,
    status: filters.status?.length ? filters.status.join(",") : undefined,
    merchantOrderRef: filters.merchantOrderRef?.trim(),
    from: dayStart(filters.from),
    to: dayEnd(filters.to),
    page: filters.page,
    limit: filters.limit,
  });

export const getDelivery = (mode: Mode, id: string) =>
  call<Delivery>(() => portalApi.get(`/merchant/deliveries/${enc(id)}`, { params: { mode } }));

export const getDeliveryCodes = (mode: Mode, id: string) =>
  call<DeliveryCodes>(() => portalApi.get(`/merchant/deliveries/${enc(id)}/codes`, { params: { mode } }));

export const cancelDelivery = (mode: Mode, id: string, reason: string) =>
  call<Delivery>(() =>
    portalApi.post(`/merchant/deliveries/${enc(id)}/cancel`, reason ? { reason } : {}, { params: { mode } }),
  );

/* ----------------------------- Fee quote ---------------------------- */

export const createQuote = (input: QuoteInput) => call<Quote>(() => portalApi.post("/merchant/quotes", input));

export const getRates = () => call<MerchantRates>(() => portalApi.get("/merchant/pricing"));

export const getCommission = () => call<Commission>(() => portalApi.get("/merchant/commission"));

export const saveCommission = (input: Commission) => call<Commission>(() => portalApi.put("/merchant/commission", input));

/* ------------------------------ Billing ----------------------------- */

export const getBilling = () => call<Billing>(() => portalApi.get("/merchant/billing"));

export const getBillingSettings = () => call<BillingSettings>(() => portalApi.get("/merchant/billing/settings"));

/** Switch prepaid/postpaid or the invoice period. Returns the settings plus the billing summary. */
export const saveBillingSettings = (input: { billingMode?: BillingMode; billingPeriod?: BillingPeriod }) =>
  callWithMessage<BillingSettings & Billing>(() => portalApi.put("/merchant/billing/settings", input));

export const listLedger = (filters: { type?: LedgerType[]; from?: string; to?: string; page?: number; limit?: number } = {}) =>
  paged<LedgerEntry>("/merchant/billing/ledger", {
    type: filters.type?.length ? filters.type.join(",") : undefined,
    from: dayStart(filters.from),
    to: dayEnd(filters.to),
    page: filters.page,
    limit: filters.limit,
  });

/* ----------------------------- Invoices ---------------------------- */

export const listInvoices = (filters: { status?: InvoiceStatus[]; page?: number; limit?: number } = {}) =>
  paged<Invoice>("/merchant/billing/invoices", {
    status: filters.status?.length ? filters.status.join(",") : undefined,
    page: filters.page,
    limit: filters.limit,
  });

export const getInvoice = (id: string) => call<InvoiceDetail>(() => portalApi.get(`/merchant/billing/invoices/${enc(id)}`));

/* ------------------------- Paying online --------------------------- */

/** Opens a Flutterwave checkout. Send the merchant to `checkoutUrl`. */
export const startPayment = (input: PaymentRequest) =>
  call<MerchantPayment>(() => portalApi.post("/merchant/billing/payments", input));

/** Asks Flutterwave first while the payment is pending. */
export const getPayment = (reference: string) =>
  call<{ payment: MerchantPayment; billing: Billing }>(() => portalApi.get(`/merchant/billing/payments/${enc(reference)}`));

export const listPayments = (filters: { status?: PaymentStatus[]; page?: number; limit?: number } = {}) =>
  paged<MerchantPayment>("/merchant/billing/payments", {
    status: filters.status?.length ? filters.status.join(",") : undefined,
    page: filters.page,
    limit: filters.limit,
  });
