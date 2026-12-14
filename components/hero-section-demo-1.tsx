import Link from "next/link";
import { FaWhatsapp } from "react-icons/fa";
import { PhoneShot, StoreBadges } from "@/components/marketing/AppVisuals";
import { WHATSAPP_DELIVERY, WHATSAPP_DELIVERY_URL } from "@/lib/site";

export default function Hero() {
  return (
    <section className="bg-brand-canvas-soft">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-6 pt-32 pb-20 lg:grid-cols-[1.15fr_1fr] lg:pt-36">
        <div>
          <p className="text-sm font-semibold text-brand-primary">Last-mile delivery in Kano</p>
          <h1 className="mt-4 text-5xl leading-[1.04] font-bold tracking-[-0.03em] text-brand-ink sm:text-6xl">
            Send a package across Kano and track it to the door.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-brand-ink-muted">
            Enter the pickup and drop-off, see the fare before you book, and a nearby rider picks it up. Follow them on the
            map, and call or message them until it arrives.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/app/send"
              className="rounded-full bg-brand-primary px-7 py-3.5 text-center font-semibold text-white transition-colors hover:bg-brand-primary-active"
            >
              Send a package
            </Link>
            <Link
              href="/signup"
              className="rounded-full border border-brand-hairline bg-white px-7 py-3.5 text-center font-semibold text-brand-ink transition-colors hover:border-brand-primary/40"
            >
              Create a free account
            </Link>
          </div>

          <p className="mt-5 text-sm text-brand-ink-muted">
            Prefer WhatsApp?{" "}
            <a
              href={WHATSAPP_DELIVERY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-brand-primary hover:underline"
            >
              <FaWhatsapp aria-hidden />
              Send a delivery on {WHATSAPP_DELIVERY.display}
            </a>
          </p>

          <div className="mt-10 border-t border-brand-hairline pt-6">
            <p className="mb-3 text-sm text-brand-ink-muted">Get the app for customers and riders</p>
            <StoreBadges />
          </div>
        </div>

        <div className="flex justify-center lg:justify-end">
          <PhoneShot screen="customerHome" priority className="w-[270px] sm:w-[300px]" />
        </div>
      </div>
    </section>
  );
}
