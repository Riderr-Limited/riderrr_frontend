"use client";

// One login for every kind of Riderr account.
//
// The backend has a single POST /auth/login for customers, riders, logistics
// companies and merchants (developers). This signs in once, stores the session
// where that kind of account's area expects it, and says where to go next:
//
//   customer      -> /app            (web app, tokens under riderr_app_*)
//   driver        -> /app/rider      (web app)
//   company_admin -> /dashboard      (organization dashboard, AuthContext / TokenUtils)
//   merchant      -> /developers     (developer portal, tokens under riderr_portal_*)

import axios from "axios";
import { useCallback } from "react";
import { useAuth, type User as OrgUser } from "@/contexts/AuthContext";
import { API_BASE } from "@/lib/app/api";
import { useSession } from "@/lib/app/session";
import { writeTokens } from "@/lib/app/storage";
import type { AppUser } from "@/lib/app/types";
import { safeNext as portalSafeNext } from "@/lib/portal/nav";
import { usePortalSession } from "@/lib/portal/session";
import { writePortalTokens, writePortalUser } from "@/lib/portal/storage";
import type { PortalUser } from "@/lib/portal/types";
import { TokenUtils } from "@/lib/tokenUtils";

interface LoginUser {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  isVerified?: boolean;
  [key: string]: unknown;
}

/** Thrown for accounts the website has no area for (Riderr staff). */
export class UnsupportedAccountError extends Error {
  constructor() {
    super("This is a Riderr staff account, which can't sign in on the website.");
    this.name = "UnsupportedAccountError";
  }
}

const RIDER_SHARED = /^\/app\/(support|profile|notifications|chat)(\/|$|\?)/;

/** Where to land after signing in: the requested page if that account can open it, else its home. */
export function destinationFor(role: string, next: string | null | undefined): string {
  const n = next && next.startsWith("/") && !next.startsWith("//") ? next : null;
  switch (role) {
    case "customer":
      return n && n.startsWith("/app") && !n.startsWith("/app/rider") && !isAuthPage(n) ? n : "/app";
    case "driver":
      return n && (n.startsWith("/app/rider") || RIDER_SHARED.test(n)) ? n : "/app/rider";
    case "company_admin":
      return n && n.startsWith("/dashboard") ? n : "/dashboard";
    case "merchant":
      return portalSafeNext(n);
    default:
      return "/";
  }
}

function isAuthPage(path: string) {
  return /^\/app\/(login|signup|forgot-password|verify)(\/|\?|$)/.test(path);
}

/** Emails pass through trimmed; phone numbers lose spaces and dashes. */
export function normalizeIdentifier(value: string): string {
  const v = value.trim();
  if (v.includes("@")) return v.toLowerCase();
  const digits = v.replace(/[^\d+]/g, "");
  if (/^234\d{10}$/.test(digits)) return `+${digits}`;
  return digits || v;
}

/**
 * Returns a function that signs anyone in and resolves to the page to open next.
 * Errors are axios errors from the API (use errorMessage() to show them) or UnsupportedAccountError.
 */
export function useSignIn() {
  const { updateUser } = useAuth();

  return useCallback(
    async (identifier: string, password: string, next?: string | null): Promise<{ href: string; role: string; name: string }> => {
      const res = await axios.post(
        `${API_BASE}/auth/login`,
        { emailOrPhone: normalizeIdentifier(identifier), password },
        { headers: { "Content-Type": "application/json" }, timeout: 45000 },
      );
      const { user, accessToken, refreshToken } = (res.data?.data ?? {}) as {
        user?: LoginUser;
        accessToken?: string;
        refreshToken?: string;
      };
      if (!user || !accessToken) throw new Error("We couldn't sign you in. Please try again.");

      switch (user.role) {
        case "customer":
        case "driver": {
          writeTokens(accessToken, refreshToken ?? null);
          useSession.getState().setUser(user as unknown as AppUser);
          break;
        }
        case "company_admin": {
          TokenUtils.setToken(accessToken);
          if (refreshToken) TokenUtils.setRefreshToken(refreshToken);
          // updateUser keeps the dashboard's AuthContext and its stored copy in step.
          updateUser(user as unknown as OrgUser);
          break;
        }
        case "merchant": {
          const slim: PortalUser = {
            _id: (user._id ?? user.id) as string,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            isVerified: user.isVerified,
          };
          writePortalTokens(accessToken, refreshToken ?? null);
          writePortalUser(slim);
          usePortalSession.setState({ user: slim });
          break;
        }
        default:
          throw new UnsupportedAccountError();
      }

      return { href: destinationFor(user.role, next), role: user.role, name: user.name };
    },
    [updateUser],
  );
}
