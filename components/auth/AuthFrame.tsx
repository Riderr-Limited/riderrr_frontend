import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { accountType, type AccountTypeId } from "./account-types";

/**
 * The page frame for the site-wide sign-in, sign-up and password pages:
 * logo home on the left, the "other" auth action on the right, content centred.
 */
export function AuthFrame({
  children,
  width = "sm",
  headerAction,
}: {
  children: React.ReactNode;
  width?: "sm" | "md" | "lg";
  headerAction?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-brand-canvas-soft text-brand-ink">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 pt-[env(safe-area-inset-top)] sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-primary">
          <Image src="/logo.png" alt="" width={32} height={32} className="rounded-lg" priority />
          <span className="text-lg font-bold tracking-[-0.02em]">RIDERR</span>
          <span className="sr-only">Home</span>
        </Link>
        {headerAction && <div className="text-sm text-brand-ink-muted">{headerAction}</div>}
      </header>

      <main className="flex flex-1 justify-center px-5 pt-6 pb-16 sm:px-8 sm:pt-10">
        <div className={cn("w-full", width === "sm" && "max-w-md", width === "md" && "max-w-xl", width === "lg" && "max-w-4xl")}>
          {children}
        </div>
      </main>

      <footer className="px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-xs text-brand-ink-faint">
        <nav aria-label="Legal" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <span>© {new Date().getFullYear()} Riderr</span>
          <Link href="/privacy-policy" className="hover:text-brand-ink">
            Privacy
          </Link>
          <Link href="/terms-of-service" className="hover:text-brand-ink">
            Terms
          </Link>
          <Link href="/#contact" className="hover:text-brand-ink">
            Get help
          </Link>
        </nav>
      </footer>
    </div>
  );
}

/** A white card for a form inside AuthFrame. */
export function AuthCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-xl border border-brand-hairline bg-white p-6 shadow-soft sm:p-8", className)}>{children}</div>
  );
}

/**
 * Shown at the top of every sign-up form: which kind of account this creates,
 * and a way back to choose another, so nobody fills in the wrong form.
 */
export function AccountTypePill({ type, className }: { type: AccountTypeId; className?: string }) {
  const info = accountType(type);
  if (!info) return null;
  const Icon = info.icon;
  return (
    <div className={cn("mb-5 flex items-center justify-between gap-3 rounded-lg border border-brand-hairline bg-brand-canvas-soft px-3 py-2 text-sm", className)}>
      <span className="flex min-w-0 items-center gap-2 text-brand-ink-secondary">
        <Icon aria-hidden className="size-4 shrink-0 text-brand-primary" />
        <span className="truncate">
          <span className="font-medium text-brand-ink">{info.label}</span> account
        </span>
      </span>
      <Link href="/signup" className="inline-flex shrink-0 items-center gap-1 font-medium text-brand-primary hover:underline">
        <ArrowLeft aria-hidden className="size-3.5" />
        Change
      </Link>
    </div>
  );
}
