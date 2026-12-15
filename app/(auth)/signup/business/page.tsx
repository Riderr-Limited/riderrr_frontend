"use client";

import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MailCheck } from "lucide-react";
import { AccountTypePill } from "@/components/auth/AuthFrame";
import { ASIDE, AsidePanel, AsideSummary } from "@/components/auth/AuthAside";
import { SplitAuthLayout } from "@/components/auth/SplitAuthLayout";
import { PasswordInput } from "@/components/app/auth/PasswordInput";
import { Button, Notice, Stepper } from "@/components/app/ui";
import { FormField } from "@/components/portal/kit";
import { TermsModal } from "@/components/ui/TermsModal";
import { useAuth, type User as OrgUser } from "@/contexts/AuthContext";
import { API_BASE, errorMessage } from "@/lib/app/api";
import { PHONE_HINT, isValidNigerianPhone, normalizeNigerianPhone } from "@/lib/app/format";
import { TokenUtils } from "@/lib/tokenUtils";
import { cn } from "@/lib/utils";

const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta",
  "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina",
  "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers",
  "Sokoto", "Taraba", "Yobe", "Zamfara",
];

const STEPS = ["Company", "Location", "Your login"];

type Fields = {
  companyName: string;
  businessLicense: string;
  companyPhone: string;
  taxId: string;
  address: string;
  state: string;
  city: string;
  lga: string;
  name: string;
  email: string;
  phone: string;
  password: string;
};

type Key = keyof Fields;

const EMPTY: Fields = {
  companyName: "",
  businessLicense: "",
  companyPhone: "",
  taxId: "",
  address: "",
  state: "",
  city: "",
  lga: "",
  name: "",
  email: "",
  phone: "",
  password: "",
};

const STEP_FIELDS: Key[][] = [
  ["companyName", "businessLicense", "companyPhone", "taxId"],
  ["address", "state", "city", "lga"],
  ["name", "email", "phone", "password"],
];

/** A half-finished form survives a refresh. The password is never saved. */
const DRAFT_KEY = "riderr_business_signup_draft";

function validate(f: Fields, step: number): Partial<Record<Key, string>> {
  const e: Partial<Record<Key, string>> = {};
  if (step === 0) {
    if (f.companyName.trim().length < 2) e.companyName = "Enter your company's registered name.";
    if (f.businessLicense.trim().length < 4) e.businessLicense = "Enter your CAC registration number, e.g. RC1234567.";
    if (!isValidNigerianPhone(f.companyPhone)) e.companyPhone = PHONE_HINT;
  }
  if (step === 1) {
    if (f.address.trim().length < 5) e.address = "Enter your office or hub address.";
    if (!f.state) e.state = "Choose a state.";
    if (!f.city.trim()) e.city = "Enter your city or town.";
    if (!f.lga.trim()) e.lga = "Enter your local government area.";
  }
  if (step === 2) {
    if (f.name.trim().length < 2) e.name = "Enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = "Enter a valid email address.";
    if (!isValidNigerianPhone(f.phone)) e.phone = PHONE_HINT;
    if (f.password.length < 8) e.password = "Use at least 8 characters.";
  }
  return e;
}

export default function BusinessSignupPage() {
  const router = useRouter();
  const { updateUser } = useAuth();
  const [f, setF] = useState<Fields>(EMPTY);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const [agreed, setAgreed] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<React.ReactNode>(null);
  const [verifying, setVerifying] = useState(false);
  const signedUpUser = useRef<OrgUser | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(DRAFT_KEY);
      if (raw) setF((prev) => ({ ...prev, ...JSON.parse(raw), password: "" }));
    } catch {
      // A broken draft is simply ignored.
    }
  }, []);

  useEffect(() => {
    try {
      const { password: _password, ...draft } = f;
      void _password;
      window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Storage may be blocked; the form still works.
    }
  }, [f]);

  const set = (key: Key) => (value: string) => {
    setF((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
    setFormError(null);
  };

  const showStep = (next: number) => {
    setStep(next);
    setErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.setTimeout(() => headingRef.current?.focus(), 50);
  };

  /** Validates the step and puts the cursor in the first field that needs fixing. */
  const checkStep = (s: number) => {
    const found = validate(f, s);
    setErrors(found);
    const first = STEP_FIELDS[s].find((k) => found[k]);
    if (first) document.getElementById(first)?.focus();
    return !first;
  };

  const goNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (checkStep(step)) showStep(step + 1);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkStep(2)) return;
    if (!agreed) {
      setTermsError(true);
      return;
    }
    setBusy(true);
    setFormError(null);
    const email = f.email.trim().toLowerCase();
    try {
      const { data } = await axios.post(
        `${API_BASE}/auth/signup`,
        {
          role: "company_admin",
          name: f.name.trim(),
          email,
          phone: normalizeNigerianPhone(f.phone),
          password: f.password,
          companyName: f.companyName.trim(),
          businessLicense: f.businessLicense.trim().toUpperCase(),
          companyPhone: normalizeNigerianPhone(f.companyPhone),
          taxId: f.taxId.trim(),
          address: f.address.trim(),
          state: f.state,
          city: f.city.trim(),
          lga: f.lga.trim(),
        },
        { timeout: 45000 },
      );
      const session = data?.data ?? {};
      if (session.accessToken) TokenUtils.setToken(session.accessToken);
      if (session.refreshToken) TokenUtils.setRefreshToken(session.refreshToken);
      signedUpUser.current = (session.user as OrgUser) ?? null;
      try {
        window.sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore
      }
      setVerifying(true);
      window.scrollTo({ top: 0 });
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        setFormError(
          <>
            An account with this email, phone number or company already exists.{" "}
            <Link href="/login" className="font-medium underline">
              Log in instead
            </Link>
          </>,
        );
      } else {
        setFormError(errorMessage(err, "We couldn't create your company account. Please try again."));
      }
    } finally {
      setBusy(false);
    }
  };

  const finish = (user: OrgUser | null) => {
    const u = user ?? signedUpUser.current;
    if (u) updateUser({ ...u, isVerified: true });
    router.replace("/dashboard");
  };

  // The side panel follows along: "Register your company", then "Confirm your email".
  const asideStep = verifying ? 1 : 0;
  const frame = (children: React.ReactNode, topRight?: React.ReactNode) => (
    <SplitAuthLayout
      aside={<AsidePanel content={ASIDE.business} current={asideStep} />}
      below={<AsideSummary content={ASIDE.business} current={asideStep} />}
      topRight={topRight}
      width="lg"
    >
      {children}
    </SplitAuthLayout>
  );

  if (verifying) {
    return frame(<VerifyStep email={f.email.trim().toLowerCase()} onVerified={finish} />);
  }

  return frame(
    <>
      <AccountTypePill type="business" />
      <div className="mb-6">
        <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none sm:text-[28px]">
          {step === 0 && "Register your logistics company"}
          {step === 1 && "Where do you operate?"}
          {step === 2 && "Create your login"}
        </h1>
        <p className="mt-2 text-sm text-brand-ink-muted">
          {step === 0 && "Get delivery requests, manage your riders and follow payments from one dashboard."}
          {step === 1 && "We use this to send you nearby delivery requests."}
          {step === 2 && "You'll use these details to log in to your company dashboard."}
        </p>
      </div>

      <div>
        <Stepper steps={STEPS} current={step} />

        {step < 2 ? (
          <form onSubmit={goNext} noValidate className="space-y-4">
            {step === 0 && (
              <>
                <FormField label="Company name" htmlFor="companyName" error={errors.companyName}>
                  <Input id="companyName" value={f.companyName} onChange={set("companyName")} error={errors.companyName} autoComplete="organization" placeholder="Acme Logistics Ltd" />
                </FormField>
                <FormField label="CAC registration number" htmlFor="businessLicense" error={errors.businessLicense} hint="Found on your CAC certificate, e.g. RC1234567.">
                  <Input id="businessLicense" value={f.businessLicense} onChange={set("businessLicense")} error={errors.businessLicense} className="uppercase" />
                </FormField>
                <FormField label="Company phone" htmlFor="companyPhone" error={errors.companyPhone} hint="Customers and riders may call this number.">
                  <Input id="companyPhone" type="tel" inputMode="tel" value={f.companyPhone} onChange={set("companyPhone")} error={errors.companyPhone} placeholder="08012345678" />
                </FormField>
                <FormField label="Tax ID (TIN)" htmlFor="taxId" optional error={errors.taxId}>
                  <Input id="taxId" value={f.taxId} onChange={set("taxId")} />
                </FormField>
              </>
            )}

            {step === 1 && (
              <>
                <FormField label="Business address" htmlFor="address" error={errors.address}>
                  <Input id="address" value={f.address} onChange={set("address")} error={errors.address} autoComplete="street-address" placeholder="12 Allen Avenue" />
                </FormField>
                <FormField label="State" htmlFor="state" error={errors.state}>
                  <select
                    id="state"
                    className={cn("dash-input h-11", errors.state && "border-red-400")}
                    aria-invalid={!!errors.state || undefined}
                    value={f.state}
                    onChange={(e) => set("state")(e.target.value)}
                  >
                    <option value="">Choose a state</option>
                    {NIGERIAN_STATES.map((s) => (
                      <option key={s} value={s}>
                        {s === "FCT" ? "FCT (Abuja)" : s}
                      </option>
                    ))}
                  </select>
                </FormField>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="City or town" htmlFor="city" error={errors.city}>
                    <Input id="city" value={f.city} onChange={set("city")} error={errors.city} autoComplete="address-level2" placeholder="Ikeja" />
                  </FormField>
                  <FormField label="Local government area" htmlFor="lga" error={errors.lga}>
                    <Input id="lga" value={f.lga} onChange={set("lga")} error={errors.lga} placeholder="Ikeja" />
                  </FormField>
                </div>
              </>
            )}

            <StepButtons step={step} onBack={() => showStep(step - 1)} />
          </form>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-4">
            <FormField label="Your full name" htmlFor="name" error={errors.name}>
              <Input id="name" value={f.name} onChange={set("name")} error={errors.name} autoComplete="name" />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Work email" htmlFor="email" error={errors.email} hint="We'll send a code to confirm it.">
                <Input id="email" type="email" value={f.email} onChange={set("email")} error={errors.email} autoComplete="email" />
              </FormField>
              <FormField label="Your phone" htmlFor="phone" error={errors.phone}>
                <Input id="phone" type="tel" inputMode="tel" value={f.phone} onChange={set("phone")} error={errors.phone} autoComplete="tel" placeholder="08012345678" />
              </FormField>
            </div>
            <FormField label="Password" htmlFor="password" error={errors.password} hint="At least 8 characters.">
              <PasswordInput id="password" value={f.password} onChange={set("password")} autoComplete="new-password" />
            </FormField>

            <div>
              <label className="flex items-start gap-2.5 text-sm text-brand-ink-muted">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 shrink-0 accent-brand-primary"
                  checked={agreed}
                  onChange={(e) => {
                    setAgreed(e.target.checked);
                    setTermsError(false);
                  }}
                />
                <span>
                  I agree to Riderr&apos;s{" "}
                  <button type="button" onClick={() => setShowTerms(true)} className="font-medium text-brand-primary hover:underline">
                    partner terms
                  </button>
                  , including the 10% commission on completed deliveries, and the{" "}
                  <Link href="/privacy-policy" target="_blank" className="text-brand-primary hover:underline">
                    privacy policy
                  </Link>
                  .
                </span>
              </label>
              {termsError && (
                <p className="mt-1 text-xs text-red-600" role="alert">
                  Please accept the partner terms to continue.
                </p>
              )}
            </div>

            {formError && <Notice tone="danger">{formError}</Notice>}

            <div className="rounded-lg bg-brand-canvas-soft px-4 py-3 text-[13px] text-brand-ink-muted">
              <span className="font-medium text-brand-ink-secondary">{f.companyName.trim() || "Your company"}</span>
              {" · "}
              {[f.city.trim(), f.state].filter(Boolean).join(", ")}
              {" · "}
              <button type="button" onClick={() => showStep(0)} className="text-brand-primary hover:underline">
                Edit
              </button>
              <p className="mt-1">You can add your bank account for payouts from the dashboard after signing up.</p>
            </div>

            <StepButtons step={step} onBack={() => showStep(step - 1)} busy={busy} />
          </form>
        )}
      </div>

      <p className="mt-6 text-center text-xs text-brand-ink-faint">
        Not a logistics company?{" "}
        <Link href="/signup" className="hover:text-brand-ink hover:underline">
          See other account types
        </Link>
      </p>

      <TermsModal
        isOpen={showTerms}
        onClose={() => setShowTerms(false)}
        onAccept={() => {
          setAgreed(true);
          setTermsError(false);
          setShowTerms(false);
        }}
      />
    </>,
    <>
      <span className="hidden sm:inline">Already registered? </span>
      <Link href="/login" className="font-medium text-brand-primary hover:underline">
        Log in
      </Link>
    </>,
  );
}

function Input({
  id,
  value,
  onChange,
  error,
  className,
  ...rest
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  id: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  return (
    <input
      id={id}
      {...rest}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-invalid={!!error || undefined}
      className={cn("dash-input h-11", error && "border-red-400", className)}
    />
  );
}

function StepButtons({ step, onBack, busy = false }: { step: number; onBack: () => void; busy?: boolean }) {
  const last = step === STEPS.length - 1;
  return (
    <div className="flex items-center gap-3 pt-2">
      {step > 0 && (
        <Button variant="secondary" size="lg" onClick={onBack} disabled={busy}>
          Back
        </Button>
      )}
      <Button type="submit" size="lg" block loading={busy}>
        {last ? "Create company account" : "Continue"}
      </Button>
    </div>
  );
}

function VerifyStep({ email, onVerified }: { email: string; onVerified: (user: OrgUser | null) => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(60);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code from the email.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { data } = await axios.post(`${API_BASE}/auth/verify-email`, { email, token: code }, { timeout: 45000 });
      if (data?.data?.accessToken) TokenUtils.setToken(data.data.accessToken);
      if (data?.data?.refreshToken) TokenUtils.setRefreshToken(data.data.refreshToken);
      onVerified((data?.data?.user as OrgUser) ?? null);
    } catch (err) {
      setError(errorMessage(err, "That code isn't right. Check it and try again."));
      setBusy(false);
    }
  };

  const resend = async () => {
    setError(null);
    setInfo(null);
    try {
      await axios.post(`${API_BASE}/auth/resend-verification`, { email }, { timeout: 45000 });
      setInfo(`We've sent a new code to ${email}.`);
      setCooldown(60);
      setCode("");
    } catch (err) {
      setError(errorMessage(err, "We couldn't send a new code."));
    }
  };

  return (
    <>
      <span className="mb-4 inline-flex size-11 items-center justify-center rounded-lg bg-brand-primary/10 text-brand-primary">
        <MailCheck aria-hidden className="size-5" />
      </span>
      <h1 className="text-2xl font-semibold tracking-tight">Check your email</h1>
      <p className="mt-2 text-sm text-brand-ink-muted">
        Your company account is created. Enter the 6-digit code we sent to{" "}
        <span className="font-medium text-brand-ink">{email}</span> to open your dashboard.
      </p>
      <form onSubmit={verify} noValidate className="mt-6 space-y-4">
        <div>
          <label htmlFor="code" className="dash-label">
            Verification code
          </label>
          <input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            autoFocus
            placeholder="••••••"
            className="dash-input h-12 text-center font-mono text-xl tracking-[0.5em]"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
              setError(null);
            }}
          />
          <p className="mt-1 text-xs text-brand-ink-muted">Can&apos;t find it? Check your spam folder.</p>
        </div>
        {error && <Notice tone="danger">{error}</Notice>}
        {info && <Notice tone="success">{info}</Notice>}
        <Button type="submit" size="lg" block loading={busy} disabled={code.length !== 6}>
          Verify and open dashboard
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-brand-ink-muted">
        Didn&apos;t get it?{" "}
        <button
          type="button"
          onClick={resend}
          disabled={cooldown > 0}
          className="font-medium text-brand-primary hover:underline disabled:cursor-not-allowed disabled:text-brand-ink-faint disabled:no-underline"
        >
          {cooldown > 0 ? `Send a new code (${cooldown}s)` : "Send a new code"}
        </button>
      </p>
    </>
  );
}
