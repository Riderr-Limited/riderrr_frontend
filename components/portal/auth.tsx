"use client";

import React, { useEffect, useId, useState } from "react";
import { Button, Notice } from "@/components/app/ui";
import { usePortalSession } from "@/lib/portal/session";
import { toPortalError } from "@/lib/portal/api";

export function AuthHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-7">
      <h1 className="text-2xl font-semibold tracking-tight text-brand-ink">{title}</h1>
      {children && <p className="mt-1.5 text-sm text-brand-ink-muted">{children}</p>}
    </div>
  );
}

/**
 * The 6-digit email code step, used after sign-up and from the "verify your
 * email" banner. Codes expire after 10 minutes; "Send a new code" is limited
 * to once a minute.
 */
export function VerifyEmailForm({
  email,
  onVerified,
  initialNotice,
}: {
  email: string;
  onVerified: () => Promise<void> | void;
  initialNotice?: string;
}) {
  const verifyEmail = usePortalSession((s) => s.verifyEmail);
  const resendCode = usePortalSession((s) => s.resendCode);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(initialNotice ?? null);
  const codeId = useId();

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code from the email.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await verifyEmail(email, code);
      await onVerified();
    } catch (err) {
      const e2 = toPortalError(err);
      setError(/expired/i.test(e2.message) ? "That code has expired. Send a new code and try again." : e2.message);
      setBusy(false);
    }
  };

  const resend = async () => {
    setResending(true);
    setError(null);
    setNotice(null);
    try {
      await resendCode(email);
      setNotice(`We've sent a new code to ${email}.`);
      setCooldown(60);
      setCode("");
    } catch (err) {
      const e2 = toPortalError(err);
      if (/already verified/i.test(e2.message)) {
        await onVerified();
        return;
      }
      setError(e2.message);
    } finally {
      setResending(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {notice && <Notice tone="success">{notice}</Notice>}
      <div>
        <label htmlFor={codeId} className="dash-label">
          6-digit code
        </label>
        <input
          id={codeId}
          className="dash-input h-12 text-center font-mono text-xl tracking-[0.5em]"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="••••••"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          autoFocus
        />
        <p className="mt-1 text-xs text-brand-ink-muted">Codes expire after 10 minutes. Check your spam folder if it hasn&apos;t arrived.</p>
      </div>
      {error && <Notice tone="danger">{error}</Notice>}
      <Button type="submit" size="lg" block loading={busy} disabled={code.length !== 6}>
        Verify email
      </Button>
      <p className="text-center text-sm text-brand-ink-muted">
        Didn&apos;t get it?{" "}
        <button
          type="button"
          className="font-medium text-brand-primary hover:underline disabled:cursor-not-allowed disabled:text-brand-ink-faint disabled:no-underline"
          onClick={resend}
          disabled={resending || cooldown > 0}
        >
          {cooldown > 0 ? `Send a new code (${cooldown}s)` : resending ? "Sending…" : "Send a new code"}
        </button>
      </p>
    </form>
  );
}
