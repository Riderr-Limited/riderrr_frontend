"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthCard, AuthFrame } from "@/components/auth/AuthFrame";
import { PasswordInput } from "@/components/app/auth/PasswordInput";
import { Button, Notice } from "@/components/app/ui";
import { errorMessage } from "@/lib/app/api";
import { useSession } from "@/lib/app/session";

/** Password reset for every kind of account: the backend's reset endpoints are shared. */
export default function ForgotPasswordPage() {
  const router = useRouter();
  const { forgotPassword, resetPassword } = useSession();
  const [step, setStep] = useState<"email" | "reset">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Enter the email address on your account.");
      return;
    }
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await forgotPassword(email.trim().toLowerCase());
      if (step === "reset") setInfo("We've sent you a new code.");
      setStep("reset");
      setCooldown(60);
    } catch (err) {
      setError(errorMessage(err, "We couldn't send the code. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const reset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp.trim())) return setError("Enter the 6-digit code from the email.");
    if (password.length < 6) return setError("Use at least 6 characters for your new password.");
    if (password !== confirm) return setError("The two passwords don't match.");
    setBusy(true);
    setError(null);
    try {
      await resetPassword(email.trim().toLowerCase(), otp.trim(), password);
      router.replace("/login?reset=1");
    } catch (err) {
      setError(errorMessage(err, "We couldn't reset your password."));
      setBusy(false);
    }
  };

  return (
    <AuthFrame
      headerAction={
        <Link href="/login" className="font-medium text-brand-primary hover:underline">
          Back to log in
        </Link>
      }
    >
      <div className="mb-7 text-center">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Reset your password</h1>
        <p className="mt-2 text-sm text-brand-ink-muted">
          {step === "email" ? (
            "Enter your account's email and we'll send you a 6-digit code."
          ) : (
            <>
              Enter the code we sent to <span className="font-medium text-brand-ink">{email.trim()}</span> and choose a new password.
            </>
          )}
        </p>
      </div>

      <AuthCard>
        {step === "email" ? (
          <form onSubmit={sendCode} className="space-y-4" noValidate>
            <div>
              <label htmlFor="email" className="dash-label">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                autoFocus
                className="dash-input h-11"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(null);
                }}
              />
            </div>
            {error && <Notice tone="danger">{error}</Notice>}
            <Button type="submit" size="lg" block loading={busy}>
              Send code
            </Button>
          </form>
        ) : (
          <form onSubmit={reset} className="space-y-4" noValidate>
            <div>
              <label htmlFor="otp" className="dash-label">
                6-digit code
              </label>
              <input
                id="otp"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                maxLength={6}
                className="dash-input h-11 font-mono tracking-[0.4em]"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              />
              <p className="mt-1 text-xs text-brand-ink-muted">Can&apos;t find it? Check your spam folder.</p>
            </div>
            <div>
              <label htmlFor="new-password" className="dash-label">
                New password
              </label>
              <PasswordInput id="new-password" value={password} onChange={setPassword} autoComplete="new-password" placeholder="At least 6 characters" />
            </div>
            <div>
              <label htmlFor="confirm-password" className="dash-label">
                Confirm new password
              </label>
              <PasswordInput id="confirm-password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
            </div>
            {error && <Notice tone="danger">{error}</Notice>}
            {info && <Notice tone="success">{info}</Notice>}
            <Button type="submit" size="lg" block loading={busy}>
              Reset password
            </Button>
            <div className="flex items-center justify-between text-sm">
              <button
                type="button"
                onClick={() => sendCode()}
                disabled={busy || cooldown > 0}
                className="text-brand-primary hover:underline disabled:cursor-not-allowed disabled:text-brand-ink-faint disabled:no-underline"
              >
                {cooldown > 0 ? `Send a new code (${cooldown}s)` : "Send a new code"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep("email");
                  setError(null);
                  setInfo(null);
                }}
                className="text-brand-ink-muted hover:text-brand-ink"
              >
                Use another email
              </button>
            </div>
          </form>
        )}
      </AuthCard>
    </AuthFrame>
  );
}
