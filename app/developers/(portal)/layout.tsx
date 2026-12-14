"use client";

import { usePathname, useRouter } from "next/navigation";
import React, { useEffect } from "react";
import { Button, Notice, PageLoader } from "@/components/app/ui";
import { PortalShell } from "@/components/portal/PortalShell";
import { PortalAccountProvider, usePortalAccount } from "@/lib/portal/account";
import { usePortalSession } from "@/lib/portal/session";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const { user, hydrated } = usePortalSession();
  const router = useRouter();
  const path = usePathname() ?? "/developers";

  useEffect(() => {
    if (hydrated && !user) {
      const query = typeof window !== "undefined" ? window.location.search : "";
      router.replace(`/developers/login?next=${encodeURIComponent(path + query)}`);
    }
  }, [hydrated, user, path, router]);

  if (!hydrated || !user) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-white">
        <PageLoader />
      </div>
    );
  }

  return (
    <PortalAccountProvider>
      <AccountGate>{children}</AccountGate>
    </PortalAccountProvider>
  );
}

/** Waits for the merchant account, and handles logins that have none. */
function AccountGate({ children }: { children: React.ReactNode }) {
  const { account, loading, error, reload } = usePortalAccount();
  const logout = usePortalSession((s) => s.logout);
  const router = useRouter();

  if (loading && !account) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-white">
        <PageLoader label="Loading your account" />
      </div>
    );
  }

  if (!account) {
    const noMerchant = error?.code === "MERCHANT_NOT_FOUND" || (error?.status === 403 && !error.code);
    return (
      <div className="flex min-h-dvh items-center justify-center bg-white px-5">
        <div className="w-full max-w-md space-y-4">
          <h1 className="text-xl font-semibold tracking-tight">
            {noMerchant ? "No merchant account for this login" : "We couldn't load your account"}
          </h1>
          <Notice tone="danger">
            {noMerchant
              ? "This login isn't linked to a merchant account. Log out and sign up for the developer portal with a different email and phone number."
              : error?.message ?? "Something went wrong."}
          </Notice>
          <div className="flex gap-2">
            {!noMerchant && <Button onClick={() => reload()}>Try again</Button>}
            <Button
              variant="secondary"
              onClick={async () => {
                await logout();
                router.replace("/developers/login");
              }}
            >
              Log out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <PortalShell>{children}</PortalShell>;
}
