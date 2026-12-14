/** Only follow ?next= to a portal page, never to another site or app area. */
export function safeNext(next: string | null | undefined, fallback = "/developers"): string {
  if (!next) return fallback;
  if (!next.startsWith("/developers") || next.startsWith("//")) return fallback;
  if (/^\/developers\/(login|signup|forgot-password)(\/|\?|$)/.test(next)) return fallback;
  return next;
}
