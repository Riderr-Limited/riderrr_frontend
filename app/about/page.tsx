"use client";

import { motion } from "motion/react";
import Link from "next/link";
import {
  BadgeCheck,
  Bike,
  Building2,
  Eye,
  Gauge,
  HeartHandshake,
  Lightbulb,
  Package,
  ShieldCheck,
  Store,
  Truck,
  UserCog,
  Users,
} from "lucide-react";
import Navbar from "@/components/navbar";
import Footer from "@/components/layout/Footer";
import { Traction } from "@/components/Traction";

// Content follows the RIDERR company description (December 2026).

const problems = [
  "Businesses struggle to find delivery options that are dependable and affordable.",
  "Customers have little or no visibility once a package leaves the shop.",
  "Independent riders and small logistics firms find it hard to get steady demand.",
  "Logistics companies run riders and orders through calls, chats and paper records.",
  "Rider and fleet capacity sits idle while demand goes unserved elsewhere.",
];

const users = [
  { icon: Package, title: "Customers", text: "Request deliveries, see the price, pay and track the rider." },
  { icon: Store, title: "Businesses and merchants", text: "Send one-off or bulk deliveries and manage them from one place, or connect an online shop through our API." },
  { icon: Building2, title: "Logistics companies", text: "Onboard and verify riders, receive delivery requests, coordinate dispatch and monitor performance from a web dashboard." },
  { icon: Bike, title: "Riders", text: "Receive and accept jobs, navigate to pickup and drop-off, update the status, and see their history and earnings." },
  { icon: Truck, title: "Fleet owners", text: "Add vehicles and delivery capacity to the network through partner companies." },
  { icon: UserCog, title: "The Riderr team", text: "Oversees onboarding, partner verification, operations, support and disputes." },
];

const values = [
  { icon: BadgeCheck, title: "Reliability", text: "Every delivery is handled by riders and partners who have been verified." },
  { icon: Eye, title: "Transparency", text: "Upfront prices and live tracking, so nobody is left guessing." },
  { icon: Lightbulb, title: "Innovation", text: "Technology that replaces calls, chats and notebooks with one shared system." },
  { icon: ShieldCheck, title: "Trust", text: "We collect only what deliveries need, never sell personal data, and leave card details to payment providers." },
  { icon: Gauge, title: "Speed", text: "Requests reach nearby available riders quickly, so packages keep moving." },
  { icon: HeartHandshake, title: "Community", text: "Riders, logistics companies and businesses grow together on one network." },
];

const team = [
  { name: "Auwalu Muhammad Izziddin", role: "Co-founder and CEO; full-stack engineering and web platform" },
  { name: "Imam Malik Sani", role: "CTO; backend engineering" },
  { name: "Usman Masud Aliyu", role: "Mobile applications" },
  { name: "Abdulhafiz Salisu Bello", role: "Product design" },
  { name: "Ahmad Babangida", role: "Team member" },
];

const roadmap = [
  { title: "Merchant integration", text: "The Merchant API and developer portal, then plugins for popular e-commerce platforms." },
  { title: "WhatsApp access", text: "Request and track deliveries on WhatsApp, in English and Hausa, without installing an app." },
  { title: "Business tools", text: "Stronger dispatch visibility, fleet management, analytics, bulk operations and records." },
  { title: "Trust and payments", text: "Partner onboarding and KYC, proof of delivery, wallet and earnings, settlement and dispute handling." },
  { title: "More cities", text: "Growing from Kano to other Nigerian cities." },
];

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("");
}

const fade = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  transition: { duration: 0.6 },
  viewport: { once: true },
};

export default function AboutPage() {
  return (
    <div>
      <Navbar />

      {/* Hero */}
      <section className="pt-40 pb-20 bg-brand-canvas-soft">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <p className="mb-4 text-sm font-semibold text-brand-primary">About RIDERR</p>
            <h1 className="text-5xl md:text-6xl font-bold tracking-[-0.03em] text-brand-ink mb-6">
              Fast, reliable logistics, <span className="text-brand-primary">simplified.</span>
            </h1>
            <p className="text-lg md:text-xl text-brand-ink-muted leading-relaxed">
              RIDERR is a Nigerian logistics technology platform for last-mile delivery. It started in Kano and connects people
              and businesses who need things delivered with independent riders, logistics companies and fleet owners, all
              through one network.
            </p>
          </motion.div>
        </div>
      </section>

      {/* What we are */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-6 grid gap-12 lg:grid-cols-2 lg:items-start">
          <motion.div {...fade}>
            <h2 className="text-3xl md:text-4xl font-bold tracking-[-0.02em] text-brand-ink">Not a courier. The network behind the couriers.</h2>
            <div className="mt-5 space-y-4 text-lg leading-relaxed text-brand-ink-muted">
              <p>
                RIDERR doesn&apos;t run its own fleet. We&apos;re the technology layer that brings delivery demand and delivery
                capacity together.
              </p>
              <p>
                Customers and businesses request deliveries. Riders and logistics partners fulfil them. RIDERR handles the
                matching, dispatch, pricing, tracking and records in between, so a request reaches the right available rider
                quickly and everyone can see what&apos;s happening.
              </p>
            </div>
          </motion.div>
          <motion.div {...fade} className="rounded-xl border border-brand-hairline bg-brand-canvas-soft p-7">
            <h3 className="font-semibold text-brand-ink">The problems we set out to fix</h3>
            <ul className="mt-4 space-y-3">
              {problems.map((p) => (
                <li key={p} className="flex items-start gap-3 text-[15px] text-brand-ink-secondary">
                  <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-primary" />
                  {p}
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </section>

      {/* Story, pilot and recognition */}
      <div className="border-y border-brand-hairline">
        <Traction />
      </div>

      {/* Mission & Vision */}
      <section className="py-20 bg-brand-canvas-soft">
        <div className="max-w-6xl mx-auto px-6 grid md:grid-cols-2 gap-6">
          {[
            {
              title: "Our mission",
              text: "To simplify logistics by connecting businesses with reliable delivery partners, and to support fast, secure and transparent deliveries.",
            },
            {
              title: "Our vision",
              text: "To become a leading African logistics platform, empowering businesses and riders through technology that makes delivery seamless, affordable and accessible.",
            },
          ].map((item, i) => (
            <motion.div
              key={item.title}
              {...fade}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              className="bg-white p-8 rounded-xl border border-brand-hairline"
            >
              <h2 className="text-2xl font-bold tracking-[-0.01em] text-brand-ink mb-3">{item.title}</h2>
              <p className="text-brand-ink-muted leading-relaxed text-lg">{item.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Who uses Riderr */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-6">
          <motion.h2 {...fade} className="text-3xl md:text-4xl font-bold text-center tracking-[-0.02em] text-brand-ink mb-12">
            Who uses RIDERR
          </motion.h2>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {users.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-xl border border-brand-hairline p-6">
                <span className="inline-flex size-11 items-center justify-center rounded-lg bg-brand-primary/10 text-brand-primary">
                  <Icon aria-hidden className="size-5" />
                </span>
                <h3 className="mt-4 text-lg font-bold text-brand-ink">{title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-brand-ink-muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="py-20 bg-brand-canvas-soft">
        <div className="max-w-6xl mx-auto px-6">
          <motion.h2 {...fade} className="text-3xl md:text-4xl font-bold text-center tracking-[-0.02em] text-brand-ink mb-12">
            Our core values
          </motion.h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {values.map(({ icon: Icon, title, text }) => (
              <div key={title} className="bg-white p-6 rounded-xl border border-brand-hairline">
                <span className="inline-flex size-11 items-center justify-center rounded-lg bg-brand-primary text-white">
                  <Icon aria-hidden className="size-5" />
                </span>
                <h3 className="mt-4 text-lg font-bold text-brand-ink">{title}</h3>
                <p className="mt-1.5 text-brand-ink-muted text-[15px] leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-6">
          <motion.div {...fade} className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold tracking-[-0.02em] text-brand-ink">The team</h2>
            <p className="mt-3 text-lg text-brand-ink-muted">Building RIDERR from Kano.</p>
          </motion.div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {team.map((m) => (
              <li key={m.name} className="flex items-center gap-4 rounded-xl border border-brand-hairline p-5">
                <span aria-hidden className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-secondary text-sm font-semibold text-white">
                  {initials(m.name)}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold text-brand-ink">{m.name}</p>
                  <p className="text-sm text-brand-ink-muted">{m.role}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Roadmap */}
      <section className="py-20 bg-brand-canvas-soft">
        <div className="max-w-4xl mx-auto px-6">
          <motion.div {...fade} className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-bold tracking-[-0.02em] text-brand-ink">What we&apos;re working on</h2>
            <p className="mt-3 text-lg text-brand-ink-muted">Our plans for the next stage. Timelines can change.</p>
          </motion.div>
          <ol className="space-y-3">
            {roadmap.map((r, i) => (
              <li key={r.title} className="flex items-start gap-4 rounded-xl border border-brand-hairline bg-white p-5">
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-primary/10 text-sm font-semibold text-brand-primary">
                  {i + 1}
                </span>
                <div>
                  <p className="font-semibold text-brand-ink">{r.title}</p>
                  <p className="mt-0.5 text-[15px] text-brand-ink-muted">{r.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* CTA — the page's single dark band */}
      <section className="py-24 bg-brand-secondary text-white">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <motion.div {...fade}>
            <Users aria-hidden className="mx-auto mb-6 size-10 text-white/70" />
            <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.02em] mb-5">Join the RIDERR network</h2>
            <p className="text-lg text-white/70 mb-9 leading-relaxed">
              Send packages, deliver and earn, bring your logistics company on board, or connect your online shop.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link href="/signup" className="px-7 py-3.5 bg-white text-brand-ink font-semibold rounded-full hover:bg-white/90 transition-colors">
                Create a free account
              </Link>
              <Link href="/#contact" className="px-7 py-3.5 border border-white/30 text-white font-semibold rounded-full hover:bg-white/10 transition-colors">
                Contact us
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
