"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Button, Notice } from "@/components/app/ui";
import { PasswordInput } from "@/components/app/auth/PasswordInput";
import { errorMessage } from "@/lib/app/api";
import { useQueryParam } from "@/lib/app/hooks";
import { apiCode, type VehicleType } from "@/lib/app/rider-api";
import { useSession } from "@/lib/app/session";
import { PHONE_HINT, isValidNigerianPhone, normalizeNigerianPhone } from "@/lib/app/format";
import { PLATE_HINT, isValidPlate, normalizePlate } from "@/lib/app/plate";
import { AccountTypePill } from "@/components/auth/AuthFrame";

const VEHICLES: { value: VehicleType; label: string }[] = [
  { value: "bike", label: "Bike" },
  { value: "car", label: "Car" },
  { value: "van", label: "Van" },
  { value: "truck", label: "Truck" },
];

export default function RiderSignupPage() {
  const router = useRouter();
  const { user, hydrated, signupRider } = useSession();
  const ref = useQueryParam("ref");
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    vehicleType: "bike" as VehicleType,
    plateNumber: "",
    vehicleColor: "",
    referralCode: "",
  });
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [badReferral, setBadReferral] = useState(false);

  useEffect(() => {
    if (hydrated && user) router.replace(user.role === "driver" ? "/app/rider" : "/app");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  useEffect(() => {
    if (ref) setForm((f) => (f.referralCode ? f : { ...f, referralCode: ref.toUpperCase() }));
  }, [ref]);

  const set = (key: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [key]: v }));

  const validate = (): string | null => {
    if (form.name.trim().split(/\s+/).filter(Boolean).length < 2) return "Enter your full name exactly as it appears on your NIN (at least two names).";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return "Enter a valid email address.";
    if (!isValidNigerianPhone(form.phone)) return PHONE_HINT;
    if (form.password.length < 8) return "Use at least 8 characters for your password.";
    if (!isValidPlate(form.plateNumber)) return PLATE_HINT;
    if (!form.vehicleColor.trim()) return "Enter your vehicle's colour.";
    if (!agreed) return "Please accept the terms to continue.";
    return null;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validate();
    if (problem) return setError(problem);
    setError(null);
    setBadReferral(false);
    setBusy(true);
    try {
      const email = form.email.trim();
      await signupRider({
        name: form.name.trim().replace(/\s+/g, " "),
        email,
        phone: normalizeNigerianPhone(form.phone),
        password: form.password,
        vehicleType: form.vehicleType,
        plateNumber: normalizePlate(form.plateNumber),
        vehicleColor: form.vehicleColor.trim(),
        ...(form.referralCode.trim() ? { referralCode: form.referralCode.trim() } : {}),
      });
      router.replace(`/app/verify?email=${encodeURIComponent(email)}`);
    } catch (err) {
      if (apiCode(err) === "INVALID_REFERRAL_CODE") setBadReferral(true);
      setError(errorMessage(err, "We couldn't create your rider account. Please try again."));
      setBusy(false);
    }
  };

  return (
    <>
      <AccountTypePill type="rider" />
      <h1 className="text-2xl font-semibold tracking-tight">Ride with Riderr</h1>
      <p className="mt-1.5 text-sm text-brand-ink-muted">Earn on your own schedule. After signing up you&apos;ll verify your NIN, take a selfie and upload your vehicle papers.</p>

      <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
        <div>
          <label htmlFor="name" className="dash-label">
            Full name
          </label>
          <input id="name" className="dash-input h-11" autoComplete="name" value={form.name} onChange={(e) => set("name")(e.target.value)} />
          <p className="mt-1 text-xs text-brand-ink-faint">Exactly as it appears on your NIN — we check it.</p>
        </div>
        <div>
          <label htmlFor="email" className="dash-label">
            Email
          </label>
          <input id="email" type="email" className="dash-input h-11" autoComplete="email" value={form.email} onChange={(e) => set("email")(e.target.value)} />
        </div>
        <div>
          <label htmlFor="phone" className="dash-label">
            Phone number
          </label>
          <input id="phone" type="tel" className="dash-input h-11" autoComplete="tel" placeholder="08012345678" value={form.phone} onChange={(e) => set("phone")(e.target.value)} />
        </div>
        <div>
          <label htmlFor="password" className="dash-label">
            Password
          </label>
          <PasswordInput id="password" value={form.password} onChange={set("password")} autoComplete="new-password" placeholder="At least 8 characters" />
        </div>

        <fieldset className="space-y-4 border-t border-brand-hairline pt-5">
          <legend className="sr-only">Your vehicle</legend>
          <div>
            <p className="dash-label">Vehicle</p>
            <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Vehicle type">
              {VEHICLES.map((v) => (
                <button
                  key={v.value}
                  type="button"
                  role="radio"
                  aria-checked={form.vehicleType === v.value}
                  onClick={() => set("vehicleType")(v.value)}
                  className={cn(
                    "h-10 rounded-md border text-sm transition-colors",
                    form.vehicleType === v.value ? "border-brand-primary bg-brand-primary/5 font-medium text-brand-primary" : "border-brand-hairline text-brand-ink-secondary hover:bg-brand-canvas-soft",
                  )}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="plate" className="dash-label">
                Plate number
              </label>
              <input id="plate" className="dash-input h-11 uppercase" autoComplete="off" value={form.plateNumber} onChange={(e) => set("plateNumber")(e.target.value)} />
            </div>
            <div>
              <label htmlFor="color" className="dash-label">
                Colour
              </label>
              <input id="color" className="dash-input h-11" placeholder="e.g. Red" value={form.vehicleColor} onChange={(e) => set("vehicleColor")(e.target.value)} />
            </div>
          </div>
          <div>
            <label htmlFor="referral" className="dash-label">
              Referral code <span className="font-normal text-brand-ink-faint">(optional)</span>
            </label>
            <input
              id="referral"
              className={cn("dash-input h-11 uppercase", badReferral && "border-red-400")}
              autoComplete="off"
              value={form.referralCode}
              onChange={(e) => {
                setBadReferral(false);
                set("referralCode")(e.target.value);
              }}
            />
          </div>
        </fieldset>

        <label className="flex items-start gap-2.5 text-sm text-brand-ink-muted">
          <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-brand-primary" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>
            I agree to the{" "}
            <Link href="/terms-of-service" target="_blank" className="text-brand-primary hover:underline">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy-policy" target="_blank" className="text-brand-primary hover:underline">
              Privacy Policy
            </Link>
            .
          </span>
        </label>

        {error && (
          <Notice tone="danger">
            {error}
            {badReferral && (
              <button type="button" className="ml-1 font-medium underline" onClick={() => { set("referralCode")(""); setBadReferral(false); setError(null); }}>
                Remove the code
              </button>
            )}
          </Notice>
        )}

        <Button type="submit" size="lg" block loading={busy}>
          Create rider account
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-brand-ink-muted">
        Already have an account?{" "}
        <Link href="/app/login" className="font-medium text-brand-primary hover:underline">
          Sign in
        </Link>
      </p>
      <p className="mt-3 text-center text-xs text-brand-ink-faint">
        Sending packages instead?{" "}
        <Link href="/app/signup" className="hover:underline">
          Create a customer account
        </Link>
      </p>
    </>
  );
}
