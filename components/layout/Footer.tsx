"use client";

import {
  FaLinkedinIn,
  FaInstagram,
  FaWhatsapp,
} from "react-icons/fa";
import Image from "next/image";
import Link from "next/link";
import { StoreBadges } from "@/components/marketing/AppVisuals";
import {
  COMPANY_ADDRESS,
  COMPANY_NAME,
  CONTACT_EMAIL,
  CONTACT_PHONES,
  SUPPORT_PHONE,
  WHATSAPP_DELIVERY_URL,
} from "@/lib/site";

export default function Footer() {
  return (
    <footer className="w-full bg-brand-canvas-soft text-brand-ink-secondary border-t border-brand-hairline">
      <div className="max-w-7xl mx-auto px-6 py-16">
        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
          {/* Column 1: Brand */}
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <Image
                className="h-9 w-9 rounded-lg"
                width={36}
                height={36}
                alt="Riderr logo"
                src="/logo.png"
              />
              <span className="font-bold text-xl text-brand-ink tracking-[-0.02em]">
                RIDERR
              </span>
            </div>
            <p className="text-brand-ink-muted text-sm leading-relaxed">
              Last-mile delivery in Kano. Riderr connects customers and
              businesses with independent riders and logistics companies.
            </p>
            <address className="not-italic space-y-1 text-sm text-brand-ink-muted">
              <p>
                {COMPANY_NAME}, {COMPANY_ADDRESS}
              </p>
              <p>
                <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-brand-primary transition-colors">{CONTACT_EMAIL}</a>
              </p>
              <p>
                {CONTACT_PHONES.map((p, i) => (
                  <span key={p.tel}>
                    {i > 0 && " · "}
                    <a href={`tel:${p.tel}`} className="hover:text-brand-primary transition-colors">{p.display}</a>
                  </span>
                ))}
              </p>
              <p>
                Support:{" "}
                <a href={`tel:${SUPPORT_PHONE.tel}`} className="hover:text-brand-primary transition-colors">{SUPPORT_PHONE.display}</a>
              </p>
            </address>

            {/* Socials */}
            <div className="flex gap-3">
              <a
                href="https://www.linkedin.com/company/riderr-logistics/"
                aria-label="Riderr on LinkedIn"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 bg-white rounded-lg flex items-center justify-center text-sm text-brand-ink-secondary border border-brand-hairline hover:text-brand-primary hover:border-brand-primary/40 transition-colors"
              >
                <FaLinkedinIn />
              </a>
              <a
                href="https://www.instagram.com/riderr.ng?utm_source=qr&igsh=MTJ0Mjd4aHBlODM0ZQ=="
                aria-label="Riderr on Instagram"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 bg-white rounded-lg flex items-center justify-center text-sm text-brand-ink-secondary border border-brand-hairline hover:text-brand-primary hover:border-brand-primary/40 transition-colors"
              >
                <FaInstagram />
              </a>
              <a
                href={WHATSAPP_DELIVERY_URL}
                aria-label="Send a delivery with Riderr on WhatsApp"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 bg-white rounded-lg flex items-center justify-center text-sm text-brand-ink-secondary border border-brand-hairline hover:text-brand-primary hover:border-brand-primary/40 transition-colors"
              >
                <FaWhatsapp />
              </a>
            </div>
          </div>

          {/* Columns 2-3: by kind of account */}
          {[
            {
              title: "Customers & riders",
              links: [
                { label: "Send a package", href: "/send-a-package" },
                { label: "Send a delivery on WhatsApp", href: WHATSAPP_DELIVERY_URL },
                { label: "Track your deliveries", href: "/app/deliveries" },
                { label: "Create a customer account", href: "/app/signup" },
                { label: "Become a Riderr", href: "/become-a-rider" },
                { label: "Help & FAQs", href: "/#faqs" },
              ],
            },
            {
              title: "Businesses & developers",
              links: [
                { label: "For logistics companies", href: "/logistics-companies" },
                { label: "Register your company", href: "/signup/business" },
                { label: "Company dashboard", href: "/dashboard" },
                { label: "Delivery API", href: "/delivery-api" },
                { label: "Developer portal", href: "/developers" },
                { label: "API docs", href: "/developers/docs" },
              ],
            },
          ].map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-bold mb-5 text-brand-ink">{col.title}</h3>
              <ul className="space-y-3">
                {col.links.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      {...(item.href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}
                      className="text-brand-ink-muted hover:text-brand-primary transition-colors text-sm"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Column 4: Company */}
          <div>
            <h3 className="text-sm font-bold mb-5 text-brand-ink">Company</h3>
            <ul className="space-y-3">
              {[
                { label: "About Us", href: "/about" },
                { label: "How It Works", href: "/#how-it-works" },
                { label: "Log in", href: "/login" },
                { label: "Contact Us", href: "/#contact" },
                { label: "Privacy Policy", href: "/privacy-policy" },
                { label: "Terms & Conditions", href: "/terms-of-service" },
                { label: "Delete My Account", href: "/account-deletion" },
              ].map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="text-brand-ink-muted hover:text-brand-primary transition-colors text-sm"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Download Section */}
        <div className="border-t border-brand-hairline pt-8 pb-2">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h4 className="text-base font-bold mb-1 text-brand-ink">Download the App</h4>
              <p className="text-brand-ink-muted text-sm">
                Available on iOS and Android
              </p>
            </div>
            <StoreBadges size="sm" />
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="w-full border-t border-brand-hairline text-center px-6 py-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-brand-ink-faint">
            © {new Date().getFullYear()} {COMPANY_NAME}. All rights reserved.
          </p>
          <div className="flex items-center gap-6 text-sm text-brand-ink-faint">
            <Link href="/privacy-policy" className="hover:text-brand-primary transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms-of-service" className="hover:text-brand-primary transition-colors">
              Terms of Service
            </Link>
            <Link href="/cookie-policy" className="hover:text-brand-primary transition-colors">
              Cookie Policy
            </Link>
            <Link href="/account-deletion" className="hover:text-brand-primary transition-colors">
              Delete Account
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
