"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { Button } from "@/components/app/ui";
import { AuthHeading, VerifyEmailForm } from "@/components/portal/auth";
import { useQueryParam } from "@/lib/app/hooks";
import { usePortalSession } from "@/lib/portal/session";

export default function PortalVerifyPage() {
  const router = useRouter();
  const { user, hydrated } = usePortalSession();
  const queryEmail = useQueryParam("email");
  const [typed, setTyped] = useState("");
  const [chosen, setEmail] = useState<string | null>(null);
  const email = chosen || queryEmail || user?.email || null;

  useEffect(() => {
    if (hydrated && user?.isVerified) router.replace("/developers");
  }, [hydrated, user, router]);

  const done = () => {
    if (usePortalSession.getState().user) router.replace("/developers");
    else router.replace(`/developers/login?verified=1&email=${encodeURIComponent(email ?? "")}`);
  };

  if (!hydrated) return null;

  if (!email) {
    return (
      <>
        <AuthHeading title="Verify your email">Enter the email you signed up with.</AuthHeading>
        <form
          noValidate
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(typed.trim())) setEmail(typed.trim().toLowerCase());
          }}
        >
          <label htmlFor="email" className="dash-label">
            Email
          </label>
          <input id="email" type="email" className="dash-input h-11" value={typed} onChange={(e) => setTyped(e.target.value)} />
          <Button type="submit" size="lg" block>
            Continue
          </Button>
        </form>
      </>
    );
  }

  return (
    <>
      <AuthHeading title="Verify your email">
        Enter the 6-digit code we sent to <span className="font-medium text-brand-ink">{email}</span>. No code, or it expired? Send a new
        one below.
      </AuthHeading>
      <VerifyEmailForm email={email} onVerified={done} />
      <p className="mt-6 text-center text-sm text-brand-ink-muted">
        <Link href={user ? "/developers" : "/developers/login"} className="font-medium text-brand-primary hover:underline">
          {user ? "Back to the portal" : "Back to log in"}
        </Link>
      </p>
    </>
  );
}
