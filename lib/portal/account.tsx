"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { toPortalError, type PortalError } from "./api";
import { getAccount } from "./services";
import { readStoredMode, writeStoredMode } from "./storage";
import type { MerchantAccount, Mode } from "./types";

interface PortalAccountValue {
  account: MerchantAccount | null;
  loading: boolean;
  error: PortalError | null;
  /** Reload GET /merchant/account (the checklist, keys, webhooks and status). */
  reload: () => Promise<void>;
  /** The test/live switch in the header. Always "test" until Riderr enables live mode. */
  mode: Mode;
  setMode: (mode: Mode) => void;
  /** False for rejected or suspended accounts: the API refuses keys for them. */
  canUseApi: boolean;
  emailVerified: boolean;
}

const Ctx = createContext<PortalAccountValue | null>(null);

export function PortalAccountProvider({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<MerchantAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<PortalError | null>(null);
  const [storedMode, setStoredMode] = useState<Mode>("test");
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    setStoredMode(readStoredMode());
    return () => {
      mounted.current = false;
    };
  }, []);

  const reload = useCallback(async () => {
    try {
      const a = await getAccount();
      if (!mounted.current) return;
      setAccount(a);
      setError(null);
    } catch (e) {
      if (!mounted.current) return;
      setError(toPortalError(e, "We couldn't load your account."));
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  // Approval, suspension and the checklist can change while the tab is open.
  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState === "visible") reload();
    };
    document.addEventListener("visibilitychange", onFocus);
    return () => document.removeEventListener("visibilitychange", onFocus);
  }, [reload]);

  const liveEnabled = !!account?.liveEnabled;
  const mode: Mode = liveEnabled ? storedMode : "test";

  const setMode = useCallback(
    (m: Mode) => {
      const next = m === "live" && !liveEnabled ? "test" : m;
      writeStoredMode(next);
      setStoredMode(next);
    },
    [liveEnabled],
  );

  const value = useMemo<PortalAccountValue>(
    () => ({
      account,
      loading,
      error,
      reload,
      mode,
      setMode,
      canUseApi: !!account && account.status !== "rejected" && account.status !== "suspended",
      emailVerified: !!account?.emailVerified,
    }),
    [account, loading, error, reload, mode, setMode],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePortalAccount(): PortalAccountValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePortalAccount must be used inside PortalAccountProvider");
  return v;
}
