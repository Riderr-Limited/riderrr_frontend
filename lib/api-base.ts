/**
 * Which backend server the website talks to, with automatic failover.
 * Same rules as the mobile app (riderrr/config/servers.ts).
 *
 * There is an ordered list of servers (first = preferred). Every API call
 * and socket uses the "active" one. When it stops answering, the site checks
 * the whole list and moves to the first server that is up, and every few
 * minutes it tries to move back to the preferred one.
 *
 * Call sites need no changes: they build URLs from API_BASE (the preferred
 * server), and every request is sent to the active server instead:
 *   - fetch() is wrapped once, in the browser (installed when this module loads)
 *   - axios clients get installFailover() (the default axios instance already has it)
 *   - sockets use getServerUrl() / useServerUrl()
 *
 * The list is built in, and refreshed from GET /api/servers (SERVER_URLS on
 * the backend), so a new backup server needs no website release.
 *
 * NEXT_PUBLIC_API_URL: an https server is tried first. A non-https one
 * (e.g. http://localhost:5000/api for development) is used alone, with no failover.
 */
import axios, { type AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from "axios";
import { useSyncExternalStore } from "react";

/** Built-in servers, in the order to try them. */
export const BUILT_IN_SERVERS: string[] = [
  "https://backapi.riderr.ng", // AWS Lightsail (preferred)
  "https://riderr-backend-549421359071.europe-west1.run.app", // Google Cloud Run
  "https://riderr-backend.onrender.com", // Render
];

const LIST_KEY = "riderr:servers:list";
const ACTIVE_KEY = "riderr:servers:active";
const HEALTH_TIMEOUT_MS = 6_000;
// How often to try moving back to the preferred server after a failover.
const RETURN_CHECK_MS = 3 * 60_000;
// How often to refresh the server list from the backend.
const LIST_REFRESH_MS = 30 * 60_000;

const stripApi = (url: string) => url.trim().replace(/\/+$/, "").replace(/\/api$/, "");

const normalize = (list: unknown): string[] => {
  if (!Array.isArray(list)) return [];
  const out: string[] = [];
  for (const raw of list) {
    const url = String(raw ?? "").trim().replace(/\/+$/, "");
    if (/^https:\/\/[^\s/]+$/i.test(url) && !out.includes(url)) out.push(url);
  }
  return out;
};

const envServer = process.env.NEXT_PUBLIC_API_URL ? stripApi(process.env.NEXT_PUBLIC_API_URL) : "";
/** A non-https NEXT_PUBLIC_API_URL (local development) turns failover off. */
const FAILOVER_ENABLED = !envServer || envServer.startsWith("https://");

let servers: string[] = FAILOVER_ENABLED ? normalize([envServer, ...BUILT_IN_SERVERS]) : [envServer];
let active: string = servers[0];
let lastReturnCheck = 0;
let lastListRefresh = 0;
const listeners = new Set<() => void>();

/**
 * The preferred server's API, e.g. https://backapi.riderr.ng/api. Build URLs
 * from this as usual: requests to it are sent to the active server.
 */
export const API_BASE = `${servers[0]}/api`;
/** The preferred server, for Socket.IO. Prefer getServerUrl() at connect time. */
export const SOCKET_URL = servers[0];

/** Base URL of the active server, e.g. https://backapi.riderr.ng */
export const getServerUrl = (): string => active;
/** The active server's API, e.g. https://backapi.riderr.ng/api */
export const getApiBase = (): string => `${active}/api`;
export const getServers = (): string[] => [...servers];

export const onServerChange = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** React hook: the active server's base URL; re-renders when it changes. */
export const useServerUrl = (): string =>
  useSyncExternalStore(onServerChange, getServerUrl, () => servers[0]);

const store = {
  get: (k: string) => {
    try {
      return window.localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string) => {
    try {
      window.localStorage.setItem(k, v);
    } catch {}
  },
};

const setActive = (url: string) => {
  if (url === active) return;
  console.info(`[servers] switching ${active} -> ${url}`);
  active = url;
  store.set(ACTIVE_KEY, url);
  listeners.forEach((l) => l());
};

/** The backend's list comes first (it decides the order); built-in servers stay as last resorts. */
const setServers = (remote: string[]) => {
  const merged = normalize([...remote, envServer, ...BUILT_IN_SERVERS]);
  if (merged.length === 0) return;
  servers = merged;
  store.set(LIST_KEY, JSON.stringify(remote));
};

// The original fetch, so health checks and retries skip the wrapper below.
const rawFetch: typeof fetch | null =
  typeof window !== "undefined" && typeof window.fetch === "function" ? window.fetch.bind(window) : null;

const getJson = async (url: string): Promise<{ success?: boolean; data?: { servers?: unknown } } | null> => {
  if (!rawFetch) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);
  try {
    const res = await rawFetch(url, { signal: controller.signal, cache: "no-store" });
    if (!res.ok) return null;
    return await res.json().catch(() => null);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

const isHealthy = async (url: string) => (await getJson(`${url}/api/health`))?.success === true;

let finding: Promise<string | null> | null = null;

/**
 * Check every server at once and make the first healthy one (in list order)
 * active. Returns it, or null when none answered (e.g. the user is offline),
 * in which case the active server is left as it was. Concurrent calls share
 * one check.
 */
export const findWorkingServer = (): Promise<string | null> => {
  if (!FAILOVER_ENABLED) return Promise.resolve(null);
  finding ??= (async () => {
    try {
      const list = [...servers];
      const results = await Promise.all(list.map(isHealthy));
      const winner = list.find((_, i) => results[i]) ?? null;
      if (winner) setActive(winner);
      lastReturnCheck = Date.now();
      return winner;
    } finally {
      finding = null;
    }
  })();
  return finding;
};

/** Download the current server list from the active server. */
export const refreshServerList = async (): Promise<void> => {
  if (!FAILOVER_ENABLED) return;
  lastListRefresh = Date.now();
  const remote = normalize((await getJson(`${active}/api/servers`))?.data?.servers);
  if (remote.length > 0) setServers(remote);
};

/* ---------------- Sending requests to the active server ---------------- */

/** If url points at any known server, the same URL on the active server. Otherwise unchanged. */
export const toActiveServer = (url: string): string => {
  if (!FAILOVER_ENABLED) return url;
  for (const s of servers) {
    if (s !== active && (url === s || url.startsWith(`${s}/`))) return active + url.slice(s.length);
  }
  return url;
};

const isOurServer = (url: string) => servers.some((s) => url === s || url.startsWith(`${s}/`));

/*
 * A request counts as "server down" when no answer came back at all
 * (unreachable, timed out, or a proxy error page without CORS headers, which
 * the browser reports the same way) or a proxy answered for a dead app
 * (502/503/504, Cloudflare 52x/530).
 */
const DOWN_STATUSES = [502, 503, 504, 520, 521, 522, 523, 524, 530];
// The request certainly never reached the app, so any method is safe to resend.
const NEVER_REACHED_STATUSES = [502, 503, 521, 523, 530];

/**
 * Reads are always resent to the new server. Anything that changes data
 * (create a delivery, pay...) is resent only if it certainly never reached
 * the old server; otherwise it could happen twice, so the error goes back to
 * the page and the user's next click goes to the new server.
 */
const safeToRetry = (method: string | undefined, status: number | undefined) =>
  ["get", "head", "options"].includes(String(method ?? "get").toLowerCase()) ||
  (status !== undefined && NEVER_REACHED_STATUSES.includes(status));

/** Wrap window.fetch so every call to one of our servers fails over. Browser only, once. */
function installFetchFailover() {
  if (!rawFetch || !FAILOVER_ENABLED) return;
  const w = window as typeof window & { __riderrFetchFailover?: boolean };
  if (w.__riderrFetchFailover) return;
  w.__riderrFetchFailover = true;

  const urlOf = (input: RequestInfo | URL) =>
    typeof input === "string" ? input : input instanceof URL ? input.href : input.url;

  const send = (input: RequestInfo | URL, init?: RequestInit) => {
    const url = urlOf(input);
    const target = toActiveServer(url);
    if (target === url) return rawFetch(input, init);
    return rawFetch(input instanceof Request ? new Request(target, input) : target, init);
  };

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = urlOf(input);
    if (!isOurServer(url)) return rawFetch(input, init);

    const method = init?.method ?? (input instanceof Request ? input.method : "GET");
    // A Request body can only be read once: keep a copy in case we resend it.
    const spare = input instanceof Request ? input.clone() : input;
    const before = active;
    let status: number | undefined;
    try {
      const res = await send(input, init);
      if (!DOWN_STATUSES.includes(res.status)) return res;
      status = res.status;
      const now = await findWorkingServer();
      if (now && now !== before && safeToRetry(method, status)) return send(spare, init);
      return res;
    } catch (error) {
      if ((error as Error)?.name === "AbortError" || init?.signal?.aborted) throw error;
      const now = await findWorkingServer();
      if (now && now !== before && safeToRetry(method, status)) return send(spare, init);
      throw error;
    }
  };
}

type FailoverConfig = InternalAxiosRequestConfig & { _failedOver?: boolean };

/**
 * Make an axios instance fail over. Call it right after axios.create(), before
 * adding other interceptors, so it sees the original error.
 */
export function installFailover(instance: AxiosInstance) {
  if (!FAILOVER_ENABLED) return;
  instance.interceptors.request.use((config) => {
    if (config.baseURL) config.baseURL = toActiveServer(config.baseURL);
    if (config.url) config.url = toActiveServer(config.url);
    return config;
  });
  instance.interceptors.response.use(undefined, async (error: AxiosError) => {
    const config = error.config as FailoverConfig | undefined;
    const status = error.response?.status;
    const down = !axios.isCancel(error) && (!error.response || DOWN_STATUSES.includes(status ?? 0));
    const url = config?.url ?? "";
    const target = /^https?:\/\//i.test(url) ? url : `${config?.baseURL ?? ""}${url}`;
    if (config && !config._failedOver && down && isOurServer(target)) {
      config._failedOver = true;
      const before = active;
      const now = await findWorkingServer();
      if (now && now !== before && safeToRetry(config.method, status)) return instance(config);
    }
    throw error;
  });
}

/* ---------------- Upkeep ---------------- */

/** Refresh the list, and move back to the preferred server when it's up again. */
const maintain = () => {
  const now = Date.now();
  if (now - lastListRefresh > LIST_REFRESH_MS) refreshServerList();
  if (active !== servers[0] && now - lastReturnCheck > RETURN_CHECK_MS) findWorkingServer();
};

/** Load the saved list and active server, then keep them up to date. Browser only, once. */
function init() {
  if (typeof window === "undefined" || !FAILOVER_ENABLED) return;
  try {
    const savedList = store.get(LIST_KEY);
    if (savedList) setServers(normalize(JSON.parse(savedList)));
  } catch {}
  const savedActive = store.get(ACTIVE_KEY);
  if (savedActive && servers.includes(savedActive)) active = savedActive;
  installFetchFailover();
  installFailover(axios);
  // Started on a backup last time: see straight away whether the preferred one is back.
  if (active !== servers[0]) findWorkingServer();
  refreshServerList();
  setInterval(maintain, 60_000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") maintain();
  });
}

init();
