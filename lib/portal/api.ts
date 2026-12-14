import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import {
  clearPortalSession,
  getPortalAccessToken,
  getPortalRefreshToken,
  writePortalTokens,
} from "./storage";

/** Same backend as the web app: NEXT_PUBLIC_API_URL, or production. */
export const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "https://riderr-backend.onrender.com/api"
).replace(/\/+$/, "");

/** Axios client for the developer portal. Uses the portal's own tokens, never the app's. */
export const portalApi = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
  timeout: 45000,
});

let onSessionExpired: (() => void) | null = null;

/** The session store registers this so a dead login signs the merchant out of every screen. */
export function setPortalSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler;
}

portalApi.interceptors.request.use((config) => {
  const token = getPortalAccessToken();
  if (token && !config.headers.Authorization) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getPortalRefreshToken();
  if (!refreshToken) return null;
  try {
    const res = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken }, { timeout: 30000 });
    const data = res.data?.data;
    if (res.data?.success && data?.accessToken) {
      writePortalTokens(data.accessToken, data.refreshToken ?? undefined);
      return data.accessToken as string;
    }
  } catch {
    // fall through: the caller signs the merchant out
  }
  return null;
}

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

const PUBLIC_ROUTES = [
  "/auth/login",
  "/auth/refresh",
  "/auth/verify-email",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/resend-verification",
  "/merchant/signup",
];

// On 401: refresh once (shared by every request that failed at the same time),
// retry, and sign out if the refresh fails too.
portalApi.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined;
    const status = error.response?.status;
    const isPublic = PUBLIC_ROUTES.some((r) => config?.url?.startsWith(r));

    if (status === 401 && config && !isPublic) {
      if (!config._retried) {
        config._retried = true;
        refreshing = refreshing ?? refreshAccessToken().finally(() => (refreshing = null));
        const token = await refreshing;
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
          return portalApi(config);
        }
      }
      clearPortalSession();
      onSessionExpired?.();
    }
    return Promise.reject(error);
  },
);

/** An API failure as the portal uses it: show `message`, branch on `code`. */
export class PortalError extends Error {
  status: number | null;
  code: string | null;
  data: Record<string, unknown> | null;
  constructor(message: string, status: number | null, code: string | null, data: Record<string, unknown> | null = null) {
    super(message);
    this.name = "PortalError";
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

/** Turn anything thrown by an API call into a PortalError with a readable message. */
export function toPortalError(error: unknown, fallback = "Something went wrong. Please try again."): PortalError {
  if (error instanceof PortalError) return error;
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED") return new PortalError("The server took too long to respond. Please try again.", null, "TIMEOUT");
    if (!error.response) {
      return new PortalError(
        typeof navigator !== "undefined" && navigator.onLine === false
          ? "You appear to be offline. Check your connection and try again."
          : "We couldn't reach Riderr. Check your connection and try again.",
        null,
        "NETWORK",
      );
    }
    const status = error.response.status;
    const data = (error.response.data ?? null) as Record<string, unknown> | null;
    const code = typeof data?.code === "string" ? data.code : null;
    let message = typeof data?.message === "string" && data.message ? data.message : null;
    if (!message) {
      if (status === 401) message = "Your session has ended. Log in again.";
      else if (status === 403) message = "This login can't use the developer portal.";
      else if (status === 429) message = "Too many attempts. Try again in a few minutes.";
      else if (status >= 500) message = "Something went wrong on Riderr's side. Try again.";
      else message = fallback;
    }
    if (code === "RATE_LIMITED") message = "Too many attempts. Try again in a few minutes.";
    return new PortalError(message, status, code, data);
  }
  if (error instanceof Error && error.message) return new PortalError(error.message, null, null);
  return new PortalError(fallback, null, null);
}

export function portalErrorMessage(error: unknown, fallback?: string) {
  return toPortalError(error, fallback).message;
}
