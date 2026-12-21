/**
 * The one place the backend address is defined. Every API call and the
 * Socket.IO connection use this, so changing servers is one env change:
 * set NEXT_PUBLIC_API_URL (with /api on the end) and redeploy.
 * Next.js bakes NEXT_PUBLIC_* values in at build time.
 */
const DEFAULT_API_URL = "https://backapi.riderr.ng/api";

export const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL
).replace(/\/+$/, "");

/** Socket.IO lives on the API host without the /api prefix. */
export const SOCKET_URL = API_BASE.replace(/\/api$/, "");
