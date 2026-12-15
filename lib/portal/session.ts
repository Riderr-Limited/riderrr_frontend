"use client";

import { create } from "zustand";
import { portalApi, PortalError, setPortalSessionExpiredHandler, toPortalError } from "./api";
import {
  clearPortalSession,
  readPortalSession,
  writePortalTokens,
  writePortalUser,
} from "./storage";
import type { MerchantAccount, MerchantSignup, PortalUser } from "./types";

const ROLE_NAMES: Record<string, string> = {
  customer: "customer",
  driver: "rider",
  company_admin: "delivery company",
  admin: "admin",
  super_admin: "admin",
};

/** Thrown when someone logs in with a Riderr account that isn't a merchant. */
export class NotMerchantError extends PortalError {
  constructor(role: string) {
    const kind = ROLE_NAMES[role] ?? role.replace(/_/g, " ");
    super(
      `This is a Riderr ${kind} account, which can't use the developer portal. Create a merchant account with a different email and phone number.`,
      403,
      "NOT_MERCHANT",
    );
    this.name = "NotMerchantError";
  }
}

interface PortalSessionState {
  user: PortalUser | null;
  hydrated: boolean;
  hydrate: () => void;
  login: (email: string, password: string) => Promise<PortalUser>;
  signup: (data: MerchantSignup) => Promise<{ merchant: MerchantAccount; message?: string }>;
  verifyEmail: (email: string, code: string) => Promise<void>;
  resendCode: (email: string) => Promise<string | undefined>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (email: string, otp: string, newPassword: string) => Promise<void>;
  markVerified: () => void;
  logout: () => Promise<void>;
  /** Drop the local session without calling the server (e.g. a 401 after refresh failed). */
  expire: () => void;
}

export const usePortalSession = create<PortalSessionState>((set, get) => ({
  user: null,
  hydrated: false,

  hydrate: () => {
    if (get().hydrated) return;
    const { user, accessToken } = readPortalSession();
    const valid = accessToken && user?.role === "merchant" ? user : null;
    if (!valid) clearPortalSession();
    set({ user: valid, hydrated: true });
    setPortalSessionExpiredHandler(() => set({ user: null }));
  },

  login: async (email, password) => {
    let res;
    try {
      res = await portalApi.post("/auth/login", { email: email.trim().toLowerCase(), password });
    } catch (e) {
      throw toPortalError(e, "We couldn't log you in. Check your details and try again.");
    }
    const { user, accessToken, refreshToken } = (res.data?.data ?? {}) as {
      user?: PortalUser;
      accessToken?: string;
      refreshToken?: string;
    };
    if (!user || !accessToken) throw new PortalError("Login failed. Please try again.", null, null);
    // Never keep another kind of account's tokens in the portal.
    if (user.role !== "merchant") throw new NotMerchantError(user.role);
    const slim: PortalUser = {
      _id: user._id ?? user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      isVerified: user.isVerified,
    };
    writePortalTokens(accessToken, refreshToken ?? null);
    writePortalUser(slim);
    set({ user: slim });
    return slim;
  },

  signup: async (data) => {
    const body: Record<string, string> = {
      businessName: data.businessName.trim(),
      contactName: data.contactName.trim(),
      email: data.email.trim().toLowerCase(),
      phone: data.phone.replace(/[\s\-()]/g, ""),
      password: data.password,
    };
    if (data.website?.trim()) body.website = data.website.trim();
    if (data.businessAddress?.trim()) body.businessAddress = data.businessAddress.trim();
    if (data.cacNumber?.trim()) body.cacNumber = data.cacNumber.trim();
    if (data.billingMode) body.billingMode = data.billingMode;
    if (data.billingMode === "postpaid" && data.billingPeriod) body.billingPeriod = data.billingPeriod;
    try {
      const res = await portalApi.post("/merchant/signup", body);
      return { merchant: res.data.data.merchant as MerchantAccount, message: res.data.message };
    } catch (e) {
      throw toPortalError(e, "We couldn't create your account. Please try again.");
    }
  },

  verifyEmail: async (email, code) => {
    try {
      await portalApi.post("/auth/verify-email", { email: email.trim().toLowerCase(), token: code.trim() });
    } catch (e) {
      const err = toPortalError(e, "We couldn't verify that code.");
      // Verifying twice isn't a problem for the merchant.
      if ((err.data as { alreadyVerified?: boolean } | null)?.alreadyVerified) return;
      throw err;
    }
    get().markVerified();
  },

  resendCode: async (email) => {
    try {
      const res = await portalApi.post("/auth/resend-verification", { email: email.trim().toLowerCase() });
      return res.data?.message as string | undefined;
    } catch (e) {
      throw toPortalError(e, "We couldn't send a new code.");
    }
  },

  forgotPassword: async (email) => {
    try {
      await portalApi.post("/auth/forgot-password", { email: email.trim().toLowerCase() });
    } catch (e) {
      throw toPortalError(e, "We couldn't send a reset code.");
    }
  },

  resetPassword: async (email, otp, newPassword) => {
    try {
      await portalApi.post("/auth/reset-password", { email: email.trim().toLowerCase(), otp: otp.trim(), newPassword });
    } catch (e) {
      throw toPortalError(e, "We couldn't reset your password.");
    }
  },

  markVerified: () => {
    const user = get().user;
    if (!user) return;
    const next = { ...user, isVerified: true };
    writePortalUser(next);
    set({ user: next });
  },

  logout: async () => {
    try {
      await portalApi.post("/auth/logout");
    } catch {
      // Signing out locally still succeeds when the server call fails.
    }
    clearPortalSession();
    set({ user: null });
  },

  expire: () => {
    clearPortalSession();
    set({ user: null });
  },
}));
