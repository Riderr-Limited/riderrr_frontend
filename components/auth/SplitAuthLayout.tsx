import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Two-column auth page: a navy panel on the left (wide screens only) that explains
 * the account being created, and the form on the right.
 */
export function SplitAuthLayout({
  aside,
  below,
  children,
  homeHref = "/",
  badge,
  topRight,
  width = "sm",
}: {
  /** The panel's content under the logo (see AsidePanel). */
  aside: React.ReactNode;
  /** Shown under the form; used for the phone version of the panel. */
  below?: React.ReactNode;
  children: React.ReactNode;
  homeHref?: string;
  /** Small label after the logo, e.g. "Developers". */
  badge?: string;
  topRight?: React.ReactNode;
  width?: "sm" | "md" | "lg";
}) {
  return (
    <div className="grid min-h-dvh bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="relative hidden flex-col justify-between bg-brand-secondary p-10 text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:overflow-y-auto">
        <Link href={homeHref} className="flex items-center gap-2.5">
          <Image src="/icons/icon-96.png" alt="" width={30} height={30} className="rounded-md" />
          <span className="text-lg font-semibold tracking-tight">Riderr</span>
          {badge && <span className="rounded bg-white/10 px-1.5 py-0.5 text-xs font-medium text-white/80">{badge}</span>}
        </Link>
        {aside}
      </aside>

      <main className="flex flex-col px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-10 sm:px-10">
        <div className={cn("flex items-center gap-4", topRight ? "justify-between" : "lg:hidden")}>
          <Link href={homeHref} className={cn("flex items-center gap-2", topRight && "lg:invisible")}>
            <Image src="/icons/icon-96.png" alt="" width={28} height={28} className="rounded-md" />
            <span className="text-base font-semibold tracking-tight">{badge ? `Riderr ${badge}` : "Riderr"}</span>
          </Link>
          {topRight && <div className="text-sm text-brand-ink-muted">{topRight}</div>}
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className={cn("w-full", width === "sm" ? "max-w-sm" : width === "md" ? "max-w-md" : "max-w-xl")}>
            {children}
            {below}
          </div>
        </div>
      </main>
    </div>
  );
}
