"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { Button, Notice } from "@/components/app/ui";
import { PasswordInput } from "@/components/app/auth/PasswordInput";
import { AuthHeading } from "@/components/portal/auth";
import { FormField } from "@/components/portal/kit";
import { toPortalError } from "@/lib/portal/api";
import { usePortalSession } from "@/lib/portal/session";

export default function PortalForgotPasswordPage() {
  const router = useRouter();
  const { forgotPassword, resetPassword } = usePortalSession();
  const [step, setStep] = useState<"email" | "reset">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await forgotPassword(email);
      setStep("reset");
    } catch (err) {
      setError(toPortalError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const reset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code from the email.");
      return;
    }
    if (password.length < 8) {
      setError("Use at least 8 characters for your new password.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await resetPassword(email, code, password);
      router.replace(`/developers/login?reset=1&email=${encodeURIComponent(email.trim())}`);
    } catch (err) {
      setError(toPortalError(err).message);
      setBusy(false);
    }
  };

  if (step === "reset") {
    return (
      <>
        <AuthHeading title="Set a new password">
          If an account exists for <span className="font-medium text-brand-ink">{email.trim()}</span>, we&apos;ve emailed it a 6-digit code.
        </AuthHeading>
        <form onSubmit={reset} noValidate className="space-y-4">
          <FormField label="6-digit code" htmlFor="code">
            <input
              id="code"
              className="dash-input h-11 font-mono tracking-[0.3em]"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            />
          </FormField>
          <FormField label="New password" htmlFor="password" hint="At least 8 characters.">
            <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="new-password" />
          </FormField>
          {error && <Notice tone="danger">{error}</Notice>}
          <Button type="submit" size="lg" block loading={busy}>
            Reset password
          </Button>
          <p className="text-center text-sm text-brand-ink-muted">
            <button type="button" className="font-medium text-brand-primary hover:underline" onClick={() => sendCode()} disabled={busy}>
              Send a new code
            </button>
          </p>
        </form>
      </>
    );
  }

  return (
    <>
      <AuthHeading title="Forgot your password?">We&apos;ll email you a code to set a new one.</AuthHeading>
      <form onSubmit={sendCode} noValidate className="space-y-4">
        <FormField label="Email" htmlFor="email">
          <input id="email" type="email" className="dash-input h-11" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </FormField>
        {error && <Notice tone="danger">{error}</Notice>}
        <Button type="submit" size="lg" block loading={busy}>
          Send code
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-brand-ink-muted">
        <Link href="/developers/login" className="font-medium text-brand-primary hover:underline">
          Back to log in
        </Link>
      </p>
    </>
  );
}
