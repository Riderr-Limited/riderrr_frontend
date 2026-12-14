// Session storage for the merchant developer portal (/developers).
// Kept under its own keys so a portal login never collides with a customer,
// rider or organization session in the same browser.
//
// Only the login tokens and the user are stored. API keys and webhook signing
// secrets are never written to storage: they live in component state for as
// long as the "copy this now" dialog is open.

import type { PortalUser } from "./types";

const KEYS = {
  access: "riderr_portal_access_token",
  refresh: "riderr_portal_refresh_token",
  user: "riderr_portal_user",
  mode: "riderr_portal_mode",
} as const;

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Private mode or blocked storage: the session simply won't persist.
  }
}

export function readPortalSession(): { accessToken: string | null; user: PortalUser | null } {
  if (typeof window === "undefined") return { accessToken: null, user: null };
  let user: PortalUser | null = null;
  const raw = safeGet(KEYS.user);
  if (raw) {
    try {
      user = JSON.parse(raw);
    } catch {
      user = null;
    }
  }
  return { accessToken: safeGet(KEYS.access), user };
}

export function writePortalTokens(accessToken?: string | null, refreshToken?: string | null) {
  if (accessToken !== undefined) safeSet(KEYS.access, accessToken);
  if (refreshToken !== undefined) safeSet(KEYS.refresh, refreshToken);
}

export function writePortalUser(user: PortalUser | null) {
  safeSet(KEYS.user, user ? JSON.stringify(user) : null);
}

export function clearPortalSession() {
  safeSet(KEYS.access, null);
  safeSet(KEYS.refresh, null);
  safeSet(KEYS.user, null);
}

export function getPortalAccessToken() {
  return typeof window === "undefined" ? null : safeGet(KEYS.access);
}

export function getPortalRefreshToken() {
  return typeof window === "undefined" ? null : safeGet(KEYS.refresh);
}

export function readStoredMode(): "test" | "live" {
  if (typeof window === "undefined") return "test";
  return safeGet(KEYS.mode) === "live" ? "live" : "test";
}

export function writeStoredMode(mode: "test" | "live") {
  safeSet(KEYS.mode, mode);
}
