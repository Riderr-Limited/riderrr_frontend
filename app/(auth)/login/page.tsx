"use client";

import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { AuthCard, AuthFrame } from "@/components/auth/AuthFrame";
import { PasswordInput } from "@/components/app/auth/PasswordInput";
import { Button, Notice } from "@/components/app/ui";
import { useAuth } from "@/contexts/AuthContext";
import { useSignIn, UnsupportedAccountError } from "@/lib/auth/sign-in";
import { errorMessage } from "@/lib/app/api";
import { useQueryParam } from "@/lib/app/hooks";
import { readSession } from "@/lib/app/storage";
import { readPortalSession } from "@/lib/portal/storage";

type ExistingSession = { key: string; name: string; kind: string; href: string };

function loginError(err: unknown): string {
  if (err instanceof UnsupportedAccountError) return err.message;
  if (axios.isAxiosError(err) && err.response?.status === 401) {
    return "That email or phone number and password don't match. Check them and try again.";
  }
  return errorMessage(err, "We couldn't log you in. Please try again.");
}

export default function LoginPage() {
  const router = useRouter();
  const signIn = useSignIn();
  const { user: orgUser } = useAuth();
  // ?next= from the web app and portal, ?redirect= from older dashboard links.
  const nextParam = useQueryParam("next");
  const redirectParam = useQueryParam("redirect");
  const next = nextParam ?? redirectParam;
  const reset = useQueryParam("reset") === "1";

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessions, setSessions] = useState<ExistingSession[]>([]);

  // Offer a one-click way back in for anyone already signed in on this browser.
  useEffect(() => {
    const found: ExistingSession[] = [];
    const app = readSession();
    if (app.accessToken && app.user && (app.user.role === "customer" || app.user.role === "driver")) {
      const rider = app.user.role === "driver";
      found.push({ key: "app", name: app.user.name, kind: rider ? "Rider" : "Customer", href: rider ? "/app/rider" : "/app" });
    }
    if (orgUser?.role === "company_admin") {
      found.push({ key: "org", name: orgUser.company?.name || orgUser.name, kind: "Logistics company", href: "/dashboard" });
    }
    const portal = readPortalSession();
    if (portal.accessToken && portal.user?.role === "merchant") {
      found.push({ key: "portal", name: portal.user.name || portal.user.email || "Your account", kind: "Developer", href: "/developers" });
    }
    setSessions(found);
  }, [orgUser]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!identifier.trim() || !password) {
      setError("Enter your email or phone number and your password.");
      return;
    }
    setBusy(true);
    try {
      const { href } = await signIn(identifier, password, next);
      router.replace(href);
    } catch (err) {
      setError(loginError(err));
      setBusy(false);
    }
  };

  return (
    <AuthFrame
      headerAction={
        <>
          <span className="hidden sm:inline">New to Riderr? </span>
          <Link href="/signup" className="font-medium text-brand-primary hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <div className="mb-7 text-center">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Log in to Riderr</h1>
        <p className="mt-2 text-sm text-brand-ink-muted">
          One login for customers, riders, logistics companies and developers. We&apos;ll take you to the right place.
        </p>
      </div>

      {sessions.length > 0 && (
        <div className="mb-5 space-y-2">
          <p className="text-[13px] font-medium text-brand-ink-secondary">Already logged in on this device</p>
          {sessions.map((s) => (
            <Link
              key={s.key}
              href={s.href}
              className="flex items-center justify-between gap-3 rounded-lg border border-brand-hairline bg-white px-4 py-3 text-sm transition-colors hover:border-brand-primary/40"
            >
              <span className="min-w-0">
                <span className="block truncate font-medium text-brand-ink">Continue as {s.name}</span>
                <span className="block text-xs text-brand-ink-muted">{s.kind} account</span>
              </span>
              <ArrowRight aria-hidden className="size-4 shrink-0 text-brand-primary" />
            </Link>
          ))}
        </div>
      )}

      <AuthCard>
        {reset && (
          <Notice tone="success" className="mb-5">
            Your password has been changed. Log in with the new one.
          </Notice>
        )}
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="identifier" className="dash-label">
              Email or phone number
            </label>
            <input
              id="identifier"
              className="dash-input h-11"
              autoComplete="username"
              inputMode="email"
              autoFocus
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                setError(null);
              }}
              placeholder="you@example.com or 08012345678"
            />
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="password" className="dash-label mb-0">
                Password
              </label>
              <Link href="/forgot-password" className="text-[13px] font-medium text-brand-primary hover:underline">
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="password"
              value={password}
              onChange={(v) => {
                setPassword(v);
                setError(null);
              }}
            />
          </div>

          {error && <Notice tone="danger">{error}</Notice>}

          <Button type="submit" size="lg" block loading={busy}>
            Log in
          </Button>
        </form>
      </AuthCard>

      <p className="mt-6 text-center text-sm text-brand-ink-muted">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="font-medium text-brand-primary hover:underline">
          Sign up for free
        </Link>
      </p>
      <p className="mt-2 text-center text-xs text-brand-ink-faint">
        Riding for a logistics company? Log in with the details your company gave you.
      </p>
    </AuthFrame>
  );
}
