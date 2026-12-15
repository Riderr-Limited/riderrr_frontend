import Image from "next/image";
import Link from "next/link";
import { FaWhatsapp } from "react-icons/fa";
import { WHATSAPP_DELIVERY_URL } from "@/lib/site";
import { MOCKUPS } from "./mockups";

/**
 * Split hero: white on the left, a blue panel with a diagonal edge on the right holding the app.
 * Below lg the diagonal is dropped: the copy sits on white and the app on a blue block under it.
 */
export default function Hero() {
  const img = MOCKUPS.heroPhones;
  return (
    <section className="relative overflow-hidden bg-white">
      {/* Diagonal blue panel (desktop only) */}
      <div
        aria-hidden
        className="absolute inset-y-0 right-0 hidden w-[46%] bg-rb-blue [clip-path:polygon(18%_0,100%_0,100%_100%,0_100%)] lg:block"
      />
      {/* Yellow square from the logo, on the panel's edge */}
      <div aria-hidden className="absolute right-[38%] top-40 hidden h-14 w-14 rounded-xl bg-rb-yellow lg:block" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:items-start px-4 pb-16 pt-24 sm:px-6 sm:pt-28 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10 lg:px-8 lg:pb-16 lg:pt-28">
        <div className="lg:pt-14">
          <h1 className="text-[2.5rem] font-bold leading-[1.05] tracking-[-0.03em] text-rb-ink sm:text-5xl lg:text-[3.25rem] xl:text-[3.5rem]">
            Send packages across Kano. <span className="text-rb-blue">Track them to the door.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-rb-body sm:text-lg">
            Book a verified rider, see the price before you confirm, and follow your package live on the map from pickup to drop-off.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/send-a-package"
              className="inline-flex w-full items-center justify-center rounded-xl bg-rb-blue px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-rb-blue/25 transition-colors hover:bg-rb-blue-dark sm:w-auto"
            >
              Send a package
            </Link>
            <a
              href={WHATSAPP_DELIVERY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-rb-whatsapp px-7 py-3.5 text-base font-semibold text-white transition-colors hover:bg-rb-whatsapp-dark sm:w-auto"
            >
              <FaWhatsapp className="h-5 w-5" aria-hidden />
              Order on WhatsApp
            </a>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-md rounded-[2rem] bg-rb-blue px-6 py-8 lg:max-w-none lg:bg-transparent lg:p-0">
          <Image
            src={img.src}
            alt={img.alt}
            width={img.width}
            height={img.height}
            priority
            sizes="(min-width: 1024px) 440px, 90vw"
            className="mx-auto h-auto w-full max-w-[440px] drop-shadow-2xl"
          />
        </div>
      </div>
    </section>
  );
}
