"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import { Button, Notice } from "@/components/app/ui";
import { PasswordInput } from "@/components/app/auth/PasswordInput";
import { AuthHeading, VerifyEmailForm } from "@/components/portal/auth";
import { FormField } from "@/components/portal/kit";
import { BillingChoice } from "@/components/portal/billing";
import type { BillingMode, BillingPeriod } from "@/lib/portal/types";
import { toPortalError } from "@/lib/portal/api";
import { NG_PHONE, cleanPhone, isFullUrl } from "@/lib/portal/format";
import { usePortalSession } from "@/lib/portal/session";
import { AccountTypePill } from "@/components/auth/AuthFrame";

type Fields = {
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  password: string;
  website: string;
  businessAddress: string;
  cacNumber: string;
  billingMode: BillingMode;
  billingPeriod: BillingPeriod;
};

const EMPTY: Fields = {
  businessName: "",
  contactName: "",
  email: "",
  phone: "",
  password: "",
  website: "",
  businessAddress: "",
  cacNumber: "",
  billingMode: "prepaid",
  billingPeriod: "monthly",
};

function validate(f: Fields): Partial<Record<keyof Fields, string>> {
  const e: Partial<Record<keyof Fields, string>> = {};
  if (!f.businessName.trim()) e.businessName = "Enter your business name.";
  if (f.contactName.trim().length < 2) e.contactName = "Enter the contact person's name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = "Enter a valid email address.";
  if (!NG_PHONE.test(cleanPhone(f.phone))) e.phone = "Enter a Nigerian phone number, e.g. 08012345678.";
  if (f.password.length < 8) e.password = "Use at least 8 characters.";
  if (f.website.trim() && !isFullUrl(f.website.trim())) e.website = "Enter a full address, e.g. https://yourshop.ng.";
  return e;
}

/** The backend names the field in VALIDATION_FAILED messages, e.g. "website must be a full URL". */
function fieldFromMessage(message: string): keyof Fields | null {
  const m = message.match(/^(businessName|contactName|email|phone|password|website|businessAddress|cacNumber)\b/);
  if (m) return m[1] as keyof Fields;
  if (/email/i.test(message)) return "email";
  return null;
}

export default function PortalSignupPage() {
  const router = useRouter();
  const { user, hydrated, signup, login } = usePortalSession();
  const [f, setF] = useState<Fields>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [formError, setFormError] = useState<React.ReactNode>(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<"form" | "verify">("form");
  // Held in memory only, to log in straight after the email is verified.
  const credentials = useRef<{ email: string; password: string } | null>(null);

  useEffect(() => {
    if (hydrated && user && step === "form") router.replace("/developers");
  }, [hydrated, user, step, router]);

  const set = (key: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setF((prev) => ({ ...prev, [key]: e.target.value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const website = f.website.trim() && !/^https?:\/\//i.test(f.website.trim()) ? `https://${f.website.trim()}` : f.website.trim();
    const data = { ...f, website };
    const found = validate(data);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await signup(data);
      credentials.current = { email: data.email.trim().toLowerCase(), password: data.password };
      setF((prev) => ({ ...prev, website, password: "" }));
      setStep("verify");
    } catch (err) {
      const pe = toPortalError(err);
      if (pe.code === "ACCOUNT_EXISTS") {
        setFormError(
          <>
            {pe.message}{" "}
            <Link href={`/developers/login?email=${encodeURIComponent(data.email.trim())}`} className="font-medium underline">
              Log in
            </Link>
          </>,
        );
      } else if (pe.code === "VALIDATION_FAILED" && fieldFromMessage(pe.message)) {
        setErrors({ [fieldFromMessage(pe.message)!]: pe.message });
      } else {
        setFormError(pe.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const afterVerified = async () => {
    const c = credentials.current;
    credentials.current = null;
    if (c) {
      try {
        await login(c.email, c.password);
        router.replace("/developers");
        return;
      } catch {
        // fall back to the login screen
      }
    }
    router.replace(`/developers/login?verified=1&email=${encodeURIComponent(f.email.trim())}`);
  };

  if (step === "verify") {
    return (
      <>
        <AuthHeading title="Check your email">
          We&apos;ve sent a 6-digit code to <span className="font-medium text-brand-ink">{f.email.trim()}</span>. Enter it to verify
          your account.
        </AuthHeading>
        <VerifyEmailForm email={f.email.trim()} onVerified={afterVerified} />
      </>
    );
  }

  return (
    <>
      <AccountTypePill type="developer" />
      <AuthHeading title="Create a merchant account">
        Free to start. Build and test straight away; Riderr approves your business for live deliveries.
      </AuthHeading>
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormField label="Business name" htmlFor="businessName" error={errors.businessName}>
          <input id="businessName" className="dash-input h-11" autoComplete="organization" value={f.businessName} onChange={set("businessName")} />
        </FormField>
        <FormField label="Your name" htmlFor="contactName" error={errors.contactName}>
          <input id="contactName" className="dash-input h-11" autoComplete="name" value={f.contactName} onChange={set("contactName")} />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Email" htmlFor="email" error={errors.email} hint="You'll log in with this.">
            <input id="email" type="email" className="dash-input h-11" autoComplete="email" value={f.email} onChange={set("email")} />
          </FormField>
          <FormField label="Phone" htmlFor="phone" error={errors.phone}>
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              className="dash-input h-11"
              autoComplete="tel"
              placeholder="08012345678"
              value={f.phone}
              onChange={set("phone")}
            />
          </FormField>
        </div>
        <FormField label="Password" htmlFor="password" error={errors.password} hint="At least 8 characters.">
          <PasswordInput
            id="password"
            value={f.password}
            autoComplete="new-password"
            onChange={(v) => {
              setF((prev) => ({ ...prev, password: v }));
              if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
            }}
          />
        </FormField>

        <div className="border-t border-brand-hairline pt-4">
          <p className="dash-label">How you&apos;ll pay Riderr</p>
          <BillingChoice
            idPrefix="signup-billing"
            mode={f.billingMode}
            period={f.billingPeriod}
            onMode={(m) => setF((prev) => ({ ...prev, billingMode: m }))}
            onPeriod={(p) => setF((prev) => ({ ...prev, billingPeriod: p }))}
          />
          <p className="mt-2 text-xs text-brand-ink-muted">You can change this later in the portal. Test deliveries are always free.</p>
        </div>

        <div className="border-t border-brand-hairline pt-4">
          <p className="mb-3 text-sm text-brand-ink-muted">
            Riderr uses these to approve your business. Fill them in to go live sooner.
          </p>
          <div className="space-y-4">
            <FormField label="Website" htmlFor="website" optional error={errors.website}>
              <input
                id="website"
                type="url"
                inputMode="url"
                className="dash-input h-11"
                placeholder="https://yourshop.ng"
                value={f.website}
                onChange={set("website")}
              />
            </FormField>
            <FormField label="Business address" htmlFor="businessAddress" optional error={errors.businessAddress}>
              <input
                id="businessAddress"
                className="dash-input h-11"
                autoComplete="street-address"
                value={f.businessAddress}
                onChange={set("businessAddress")}
              />
            </FormField>
            <FormField label="CAC registration number" htmlFor="cacNumber" optional error={errors.cacNumber}>
              <input id="cacNumber" className="dash-input h-11" placeholder="RC1234567" value={f.cacNumber} onChange={set("cacNumber")} />
            </FormField>
          </div>
        </div>

        {formError && <Notice tone="danger">{formError}</Notice>}
        <Button type="submit" size="lg" block loading={busy}>
          Create account
        </Button>
        <p className="text-center text-xs text-brand-ink-muted">
          By creating an account you agree to Riderr&apos;s{" "}
          <Link href="/terms-of-service" className="underline" target="_blank">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy-policy" className="underline" target="_blank">
            privacy policy
          </Link>
          .
        </p>
      </form>
      <p className="mt-6 text-center text-sm text-brand-ink-muted">
        Already have an account?{" "}
        <Link href="/developers/login" className="font-medium text-brand-primary hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}
