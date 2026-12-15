"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

// Real links (not buttons), so search engines can follow them.
const navItems = [
  { label: "About", href: "/about" },
  { label: "Contact", href: "/#contact" },
  { label: "FAQs", href: "/#faqs" },
];

/** Site navbar: a floating white bar pinned to the top of every public page. */
export default function SiteNavbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4 lg:px-8">
      <div
        className={cn(
          "mx-auto max-w-7xl rounded-2xl bg-white transition-shadow duration-300",
          scrolled || open ? "shadow-lg shadow-rb-blue/10 ring-1 ring-black/5" : "shadow-md shadow-rb-blue/10 ring-1 ring-black/5",
        )}
      >
        <div className="flex h-14 items-center justify-between pl-3 pr-2 sm:h-16 sm:pl-4 sm:pr-3">
          <Link href="/" className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rb-blue">
            <Image src="/logo.png" alt="Riderr logo" width={36} height={36} priority className="h-8 w-8 rounded-lg sm:h-9 sm:w-9" />
            <span className="text-lg font-bold tracking-[-0.02em] text-rb-ink">RIDERR</span>
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="rounded-lg px-3 py-2 text-[15px] font-medium text-rb-body transition-colors hover:text-rb-blue"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link href="/login" className="hidden rounded-lg px-4 py-2 text-sm font-medium text-rb-ink transition-colors hover:text-rb-blue sm:inline-flex">
              Log in
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center rounded-xl bg-rb-blue px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rb-blue-dark sm:px-5 sm:py-2.5"
            >
              Sign up
            </Link>
            <button
              type="button"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="home-mobile-menu"
              onClick={() => setOpen((o) => !o)}
              className="rounded-lg p-2 text-rb-ink transition-colors hover:bg-black/5 lg:hidden"
            >
              {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {open && (
          <div id="home-mobile-menu" className="border-t border-black/5 px-3 pb-4 pt-3 lg:hidden">
            {navItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setOpen(false)}
                className="block rounded-lg px-3 py-3 text-base font-medium text-rb-body hover:bg-black/[0.03] hover:text-rb-blue"
              >
                {item.label}
              </Link>
            ))}
            <Link href="/signup" onClick={() => setOpen(false)} className="mt-3 block w-full rounded-xl bg-rb-blue px-6 py-3 text-center text-base font-semibold text-white">
              Sign up
            </Link>
            <Link href="/login" onClick={() => setOpen(false)} className="mt-2 block w-full rounded-xl border border-black/10 px-6 py-3 text-center text-base font-medium text-rb-ink">
              Log in
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
