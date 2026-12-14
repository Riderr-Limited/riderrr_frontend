"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useState } from "react";
import {
  BookOpen,
  Building2,
  Calculator,
  FlaskConical,
  Home,
  KeyRound,
  LogOut,
  MapPin,
  Menu,
  Package,
  Receipt,
  Webhook,
  WifiOff,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useOnlineStatus } from "@/lib/app/hooks";
import { initials } from "@/lib/app/format";
import { usePortalAccount } from "@/lib/portal/account";
import { usePortalSession } from "@/lib/portal/session";
import { billingModeOf, naira, prepaidAvailable } from "@/lib/portal/format";
import { useLoad } from "@/lib/portal/hooks";
import { getBilling } from "@/lib/portal/services";
import type { Mode } from "@/lib/portal/types";

type NavItem = { href: string; label: string; icon: LucideIcon; exact?: boolean };

const NAV: NavItem[] = [
  { href: "/developers", label: "Home", icon: Home, exact: true },
  { href: "/developers/deliveries", label: "Deliveries", icon: Package },
  { href: "/developers/keys", label: "API keys", icon: KeyRound },
  { href: "/developers/webhooks", label: "Webhooks", icon: Webhook },
  { href: "/developers/pickup-locations", label: "Pickup locations", icon: MapPin },
  { href: "/developers/fee-calculator", label: "Fee calculator", icon: Calculator },
  { href: "/developers/billing", label: "Billing", icon: Receipt },
  { href: "/developers/business", label: "Business details", icon: Building2 },
];

function isActive(item: NavItem, path: string) {
  return item.exact ? path === item.href : path === item.href || path.startsWith(`${item.href}/`);
}

export function PortalShell({ children }: { children: React.ReactNode }) {
  const path = usePathname() ?? "/developers";
  const online = useOnlineStatus();
  const { account, mode } = usePortalAccount();
  const [drawer, setDrawer] = useState(false);

  return (
    <div className="min-h-dvh bg-white text-brand-ink">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-brand-hairline bg-white lg:flex print:hidden">
        <Sidebar path={path} />
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/40" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-elevated">
            <button
              type="button"
              className="dash-icon-btn absolute top-3 right-3"
              onClick={() => setDrawer(false)}
              aria-label="Close menu"
            >
              <X className="size-4" />
            </button>
            <Sidebar path={path} onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <div className="lg:ml-60 print:ml-0">
        <header className="sticky top-0 z-20 flex h-14 print:hidden items-center justify-between gap-3 border-b border-brand-hairline bg-white/95 px-4 backdrop-blur md:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <button type="button" className="dash-icon-btn lg:hidden" onClick={() => setDrawer(true)} aria-label="Open menu">
              <Menu className="size-[18px]" />
            </button>
            <Link href="/developers" className="flex items-center gap-2 lg:hidden">
              <Image src="/icons/icon-96.png" alt="" width={24} height={24} className="rounded-md" priority />
              <span className="hidden text-[15px] font-semibold tracking-tight sm:inline">Riderr Developers</span>
            </Link>
            <span className="hidden truncate text-sm text-brand-ink-muted lg:inline">{account?.businessName}</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/developers/docs"
              target="_blank"
              className="dash-btn dash-btn-ghost dash-btn-sm hidden sm:inline-flex"
            >
              <BookOpen aria-hidden className="size-4" />
              Docs
            </Link>
            <ModeSwitch />
          </div>
        </header>

        {mode === "test" && (
          <div className="flex items-center justify-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-xs text-amber-800 print:hidden">
            <FlaskConical aria-hidden className="size-3.5" />
            Test mode: test data only. No real riders, no SMS, no charges.
          </div>
        )}

        {!online && (
          <div role="status" className="flex items-center justify-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-[13px] text-amber-800 print:hidden">
            <WifiOff aria-hidden className="size-4" />
            You&apos;re offline. Changes will fail until your connection is back.
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-16 md:px-8 md:pt-8 print:max-w-none print:p-0">
          <AccountBanners />
          {children}
        </main>
      </div>
    </div>
  );
}

function Sidebar({ path, onNavigate }: { path: string; onNavigate?: () => void }) {
  const user = usePortalSession((s) => s.user);
  const logout = usePortalSession((s) => s.logout);
  const { account } = usePortalAccount();
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);

  return (
    <>
      <Link href="/developers" onClick={onNavigate} className="flex h-14 shrink-0 items-center gap-2.5 border-b border-brand-hairline px-5">
        <Image src="/icons/icon-96.png" alt="" width={26} height={26} className="rounded-md" priority />
        <span className="text-[15px] font-semibold tracking-tight">Riderr</span>
        <span className="rounded bg-brand-canvas-soft px-1.5 py-0.5 text-[11px] font-medium text-brand-ink-muted">Developers</span>
      </Link>

      <nav aria-label="Developer portal" className="flex-1 space-y-0.5 overflow-y-auto px-3 pt-4">
        {NAV.map((item) => {
          const active = isActive(item, path);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-9 items-center gap-3 rounded-md px-3 text-sm transition-colors",
                active
                  ? "bg-brand-canvas-soft font-medium text-brand-ink"
                  : "text-brand-ink-muted hover:bg-brand-canvas-soft hover:text-brand-ink",
              )}
            >
              <item.icon aria-hidden className="size-4" />
              {item.label}
            </Link>
          );
        })}
        <Link
          href="/developers/docs"
          target="_blank"
          className="flex h-9 items-center gap-3 rounded-md px-3 text-sm text-brand-ink-muted transition-colors hover:bg-brand-canvas-soft hover:text-brand-ink"
        >
          <BookOpen aria-hidden className="size-4" />
          API docs
        </Link>
      </nav>

      <div className="border-t border-brand-hairline p-3">
        <div className="flex items-center gap-3 px-2 py-1.5">
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-canvas-soft text-xs font-medium text-brand-ink-secondary ring-1 ring-brand-hairline ring-inset">
            {initials(account?.businessName || user?.name, "M")}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{account?.businessName || user?.name}</span>
            <span className="block truncate text-xs text-brand-ink-muted">{user?.email}</span>
          </span>
        </div>
        <button
          type="button"
          disabled={leaving}
          onClick={async () => {
            setLeaving(true);
            await logout();
            router.replace("/developers/login");
          }}
          className="mt-1 flex h-9 w-full items-center gap-3 rounded-md px-3 text-sm text-brand-ink-muted transition-colors hover:bg-brand-canvas-soft hover:text-brand-ink disabled:opacity-50"
        >
          <LogOut aria-hidden className="size-4" />
          Log out
        </button>
      </div>
    </>
  );
}

export function ModeSwitch() {
  const { account, mode, setMode } = usePortalAccount();
  const liveEnabled = !!account?.liveEnabled;
  const options: { value: Mode; label: string }[] = [
    { value: "test", label: "Test" },
    { value: "live", label: "Live" },
  ];
  return (
    <div
      role="radiogroup"
      aria-label="Data mode"
      className="dash-tabs"
      title={liveEnabled ? undefined : "Live mode opens once Riderr approves your business"}
    >
      {options.map((o) => {
        const disabled = o.value === "live" && !liveEnabled;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={mode === o.value}
            disabled={disabled}
            onClick={() => setMode(o.value)}
            className={cn(
              "dash-tab h-7 px-2.5 text-[13px] disabled:cursor-not-allowed disabled:opacity-50",
              mode === o.value && "border-brand-hairline bg-white text-brand-ink",
            )}
          >
            <span
              aria-hidden
              className={cn("size-1.5 rounded-full", o.value === "live" ? "bg-emerald-500" : "bg-amber-500")}
            />
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function AccountBanners() {
  const { account, emailVerified, mode } = usePortalAccount();
  const path = usePathname() ?? "";
  const live = !!account?.liveEnabled && mode === "live";
  // What blocks new live orders: an overdue invoice (postpaid) or an empty wallet (prepaid).
  // The billing screens show this themselves.
  const onBilling = path.startsWith("/developers/billing");
  const billing = useLoad(() => getBilling(), [account?.id, live], { enabled: live && !onBilling, pollMs: 120000 });
  if (!account) return null;

  const banners: { tone: "warning" | "danger" | "info"; body: React.ReactNode; key: string }[] = [];

  if (!emailVerified) {
    banners.push({
      key: "verify",
      tone: "warning",
      body: (
        <>
          Verify your email to create API keys and webhooks.{" "}
          <Link href="/developers/verify" className="font-medium underline">
            Enter your code
          </Link>
        </>
      ),
    });
  }
  if (account.status === "pending_review") {
    banners.push({ key: "status", tone: "info", body: "Riderr is reviewing your business. You can build and test now." });
  } else if (account.status === "rejected") {
    banners.push({
      key: "status",
      tone: "danger",
      body: (
        <>
          Your application wasn&apos;t approved{account.reviewNote ? `: ${account.reviewNote}` : "."} Contact Riderr if you think
          this is a mistake.
        </>
      ),
    });
  } else if (account.status === "suspended") {
    banners.push({
      key: "status",
      tone: "danger",
      body: (
        <>
          API access suspended{account.suspendedReason ? `: ${account.suspendedReason}` : "."} Contact Riderr. Deliveries already
          sent continue.
        </>
      ),
    });
  }

  const b = live && !onBilling ? billing.data : null;
  if (b && billingModeOf(b) === "postpaid" && (b.postpaid?.overdue ?? 0) > 0) {
    banners.push({
      key: "billing",
      tone: "danger",
      body: (
        <>
          Your invoice is overdue ({naira(b.postpaid?.overdue)}). New deliveries are paused until it&apos;s paid.{" "}
          <Link href="/developers/billing" className="font-medium underline">
            Pay now
          </Link>
        </>
      ),
    });
  } else if (b && billingModeOf(b) === "prepaid" && prepaidAvailable(b) <= 0) {
    banners.push({
      key: "billing",
      tone: "warning",
      body: (
        <>
          Your wallet is empty, so new live deliveries are refused.{" "}
          <Link href="/developers/billing" className="font-medium underline">
            Top up
          </Link>
        </>
      ),
    });
  }

  if (!banners.length) return null;
  return (
    <div className="mb-6 space-y-2 print:hidden">
      {banners.map((b) => (
        <div
          key={b.key}
          role={b.tone === "danger" ? "alert" : "status"}
          className={cn(
            "dash-notice",
            b.tone === "danger" && "dash-notice-danger",
            b.tone === "info" && "border-brand-primary/20 bg-brand-primary/5 text-brand-ink-secondary",
            b.tone === "warning" && "border-amber-200 bg-amber-50 text-amber-800",
          )}
        >
          <div className="min-w-0 flex-1">{b.body}</div>
        </div>
      ))}
    </div>
  );
}
