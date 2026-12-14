"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { Button, Notice } from "@/components/app/ui";
import { PasswordInput } from "@/components/app/auth/PasswordInput";
import { AuthHeading } from "@/components/portal/auth";
import { useQueryParam } from "@/lib/app/hooks";
import { toPortalError } from "@/lib/portal/api";
import { safeNext } from "@/lib/portal/nav";
import { usePortalSession } from "@/lib/portal/session";

export default function PortalLoginPage() {
  const router = useRouter();
  const { user, hydrated, login } = usePortalSession();
  const next = safeNext(useQueryParam("next"));
  const presetEmail = useQueryParam("email");
  const verified = useQueryParam("verified") === "1";
  const reset = useQueryParam("reset") === "1";

  // null until the person types, so ?email= can pre-fill it.
  const [typedEmail, setEmail] = useState<string | null>(null);
  const email = typedEmail ?? presetEmail ?? "";
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (hydrated && user) router.replace(next);
  }, [hydrated, user, next, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
      router.replace(next);
    } catch (err) {
      setError(toPortalError(err).message);
      setBusy(false);
    }
  };

  return (
    <>
      <AuthHeading title="Log in to Riderr Developers">Manage your API keys, webhooks and deliveries.</AuthHeading>
      {verified && (
        <Notice tone="success" className="mb-5">
          Your email is verified. Log in to continue.
        </Notice>
      )}
      {reset && (
        <Notice tone="success" className="mb-5">
          Your password has been reset. Log in with the new one.
        </Notice>
      )}
      <form onSubmit={submit} noValidate className="space-y-4">
        <div>
          <label htmlFor="email" className="dash-label">
            Email
          </label>
          <input
            id="email"
            type="email"
            className="dash-input h-11"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@yourshop.ng"
          />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="password" className="dash-label mb-0">
              Password
            </label>
            <Link href="/developers/forgot-password" className="text-[13px] font-medium text-brand-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <PasswordInput id="password" value={password} onChange={setPassword} />
        </div>
        {error && <Notice tone="danger">{error}</Notice>}
        <Button type="submit" size="lg" block loading={busy}>
          Log in
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-brand-ink-muted">
        New to Riderr?{" "}
        <Link href="/developers/signup" className="font-medium text-brand-primary hover:underline">
          Create a merchant account
        </Link>
      </p>
    </>
  );
}
