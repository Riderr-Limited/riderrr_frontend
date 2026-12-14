"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useInterval } from "@/lib/app/hooks";
import { toPortalError } from "./api";

/**
 * Loads data and reloads whenever `deps` change (mode, filters, page).
 * Responses that arrive after a newer request started are dropped, so a quick
 * switch between test and live never shows the other mode's data.
 * A failed background refresh (polling) keeps the last good data on screen.
 */
export function useLoad<T>(
  loader: () => Promise<T>,
  deps: unknown[],
  options: { pollMs?: number | null | ((data: T | null) => number | null); enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const seq = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const reload = useCallback(async (silent = false) => {
    const mine = ++seq.current;
    if (!silent) setLoading(true);
    try {
      const result = await loaderRef.current();
      if (!mounted.current || mine !== seq.current) return;
      setData(result);
      setError(null);
      setErrorCode(null);
    } catch (e) {
      if (!mounted.current || mine !== seq.current) return;
      if (!silent) {
        const pe = toPortalError(e, "We couldn't load this. Please try again.");
        setError(pe.message);
        setErrorCode(pe.code);
      }
    } finally {
      if (mounted.current && mine === seq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, reload, ...deps]);

  const pollMs = typeof options.pollMs === "function" ? options.pollMs(data) : (options.pollMs ?? null);
  useInterval(() => {
    if (enabled && typeof document !== "undefined" && document.visibilityState === "visible") reload(true);
  }, pollMs);

  return { data, setData, error, errorCode, loading, reload };
}
