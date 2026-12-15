// Google Maps browser key. A browser key is always visible in the page source, so it is
// protected by its website restrictions in Google Cloud, not by being secret.
// NEXT_PUBLIC_GOOGLE_MAPS_API_KEY (Vercel env var or .env.local) overrides the built-in key.
const BUILT_IN_KEY = "AIzaSyC0Fu92U0DmAKMNYKCOgidq3qAv4Y6j7BY";

// Keys whose Google project has been disabled. If an env var still holds one, use the built-in key.
const DISABLED_KEYS = new Set(["AIzaSyBNJmiMFAMY_Pqzt2y6IBwNBrwKDnWoHVE"]);

const fromEnv = (process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "").trim().replace(/^["']|["',]+$/g, "");

/** Ignores empty, broken or disabled values so a bad env var can't break the maps. */
export const GOOGLE_MAPS_API_KEY =
  /^AIza[0-9A-Za-z_-]{35}$/.test(fromEnv) && !DISABLED_KEYS.has(fromEnv) ? fromEnv : BUILT_IN_KEY;
