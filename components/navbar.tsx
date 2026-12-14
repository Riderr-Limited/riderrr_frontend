"use client";

import { motion, useScroll, useMotionValueEvent, AnimatePresence } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

// Real links (not buttons), so search engines can follow them and pick sitelinks from them.
const navItems = [
  { label: "Send a package", href: "/send-a-package" },
  { label: "Become a Riderr", href: "/become-a-rider" },
  { label: "For companies", href: "/logistics-companies" },
  { label: "Developers", href: "/delivery-api" },
  { label: "About", href: "/about" },
  { label: "FAQs", href: "/#faqs" },
  { label: "Contact", href: "/#contact" },
];

export default function Navbar() {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrolled(latest > 80);
  });

  return (
    <motion.header
      animate={{
        backgroundColor: scrolled ? "rgba(255,255,255,0.98)" : "rgba(255,255,255,0)",
        borderBottomColor: scrolled ? "#e6e6e6" : "rgba(230,230,230,0)",
        backdropFilter: scrolled ? "blur(12px)" : "none",
      }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="fixed top-0 inset-x-0 z-50 border-b"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          {/* LOGO */}
          <Link href="/" className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-primary">
            <Image
              className="h-9 w-9 sm:h-10 sm:w-10 rounded-lg"
              width={40}
              height={40}
              alt="Riderr logo"
              src="/logo.png"
              priority
            />
            <span className="font-bold text-lg sm:text-xl text-brand-ink tracking-[-0.02em]">RIDERR</span>
          </Link>

          {/* DESKTOP NAV LINKS */}
          <nav aria-label="Main" className="hidden xl:flex items-center gap-0.5">
            {navItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="px-3 py-2 text-[15px] font-medium text-brand-ink-muted hover:text-brand-primary rounded-lg transition-colors duration-150"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* DESKTOP LOGIN & MOBILE MENU BUTTON */}
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center rounded-lg px-4 py-2 text-sm font-medium text-brand-ink hover:text-brand-primary transition-colors duration-150"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center rounded-full bg-brand-primary px-4 py-2 sm:px-5 sm:py-2.5 text-sm font-semibold text-white hover:bg-brand-primary-active transition-colors duration-150"
            >
              Sign up<span className="hidden sm:inline">&nbsp;free</span>
            </Link>

            {/* MOBILE MENU BUTTON */}
            <motion.button
              type="button"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              className="xl:hidden p-2 rounded-lg hover:bg-brand-canvas-soft transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              whileTap={{ scale: 0.95 }}
            >
              <div className="w-6 h-6 flex flex-col justify-center items-center">
                <motion.span
                  className="w-5 h-0.5 bg-brand-ink block mb-1"
                  animate={{
                    rotate: mobileMenuOpen ? 45 : 0,
                    y: mobileMenuOpen ? 6 : 0,
                  }}
                  transition={{ duration: 0.2 }}
                />
                <motion.span
                  className="w-5 h-0.5 bg-brand-ink block mb-1"
                  animate={{
                    opacity: mobileMenuOpen ? 0 : 1,
                  }}
                  transition={{ duration: 0.2 }}
                />
                <motion.span
                  className="w-5 h-0.5 bg-brand-ink block"
                  animate={{
                    rotate: mobileMenuOpen ? -45 : 0,
                    y: mobileMenuOpen ? -6 : 0,
                  }}
                  transition={{ duration: 0.2 }}
                />
              </div>
            </motion.button>
          </div>
        </div>

        {/* MOBILE MENU */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="xl:hidden border-t border-brand-hairline bg-white/95 backdrop-blur-sm"
            >
              <div className="px-4 py-6 space-y-2">
                {navItems.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block w-full text-left px-4 py-3 text-base font-medium text-brand-ink-muted hover:text-brand-primary rounded-lg transition-colors duration-150"
                  >
                    {item.label}
                  </Link>
                ))}
                <Link href="/signup" onClick={() => setMobileMenuOpen(false)}>
                  <div className="w-full mt-4 text-center rounded-full bg-brand-primary px-6 py-3 text-base font-semibold text-white">
                    Sign up free
                  </div>
                </Link>
                <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                  <div className="w-full mt-2 text-center rounded-full border border-brand-hairline px-6 py-3 text-base font-medium text-brand-ink">
                    Log in
                  </div>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.header>
  );
}
