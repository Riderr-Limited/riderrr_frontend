import Link from "next/link";
import Image from "next/image";
import { MOCKUPS } from "./mockups";
import { BAND_STATS } from "./placeholders";

/**
 * "Kano moves with Riderr": copy and buttons on the left, the app on a yellow block on the right.
 * Below, a blue band holds a white box of four stats; on desktop the yellow phone block overlaps the band.
 */
export default function StatsSection() {
  return (
    <section className="relative bg-white pt-16 sm:pt-24">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_400px] lg:gap-16 lg:px-8">
        <div className="lg:pb-20 lg:pt-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-rb-blue">Why Riderr</p>
          <h2 className="mt-3 max-w-xl text-3xl font-bold tracking-[-0.02em] text-rb-ink sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
            Kano moves with Riderr
          </h2>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-rb-body sm:text-lg">
            Riderr connects you with independent riders and local logistics companies, so a package can be picked up close to you and
            delivered across the city. You see the price upfront, pay securely online, and handovers can be confirmed with pickup and
            drop-off codes.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/send-a-package"
              className="inline-flex w-full items-center justify-center rounded-xl bg-rb-blue px-6 py-3 font-semibold text-white transition-colors hover:bg-rb-blue-dark sm:w-auto"
            >
              Send a package
            </Link>
            <Link
              href="/become-a-rider"
              className="inline-flex w-full items-center justify-center rounded-xl border border-rb-blue/30 px-6 py-3 font-semibold text-rb-blue transition-colors hover:bg-rb-blue/5 sm:w-auto"
            >
              Become a Riderr
            </Link>
          </div>
        </div>

        {/* Yellow block with the phone (the logo's yellow square on blue). On desktop it runs down over the blue band. */}
        <div className="relative z-10 flex items-start justify-center rounded-[2rem] bg-rb-yellow px-6 pb-10 pt-10 lg:-mb-60 lg:rounded-[1.5rem] lg:pb-14">
          <Image
            src={MOCKUPS.home.src}
            alt={MOCKUPS.home.alt}
            width={MOCKUPS.home.width}
            height={MOCKUPS.home.height}
            sizes="260px"
            className="h-auto w-[230px] drop-shadow-xl sm:w-[260px]"
          />
        </div>
      </div>

      {/* TODO: placeholder stats, see components/home/placeholders.ts */}
      <div className="mt-12 bg-rb-blue lg:mt-0">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
          <dl className="grid grid-cols-2 rounded-2xl bg-white lg:mr-[464px] lg:grid-cols-4">
            {BAND_STATS.map((s, i) => (
              <div
                key={s.label}
                className={[
                  "flex flex-col-reverse border-black/10 px-5 py-6 text-center",
                  // 2x2 grid on mobile, one row with dividers on desktop
                  ["border-b border-r lg:border-0", "border-b lg:border-0 lg:border-l", "border-r lg:border-0 lg:border-l", "lg:border-l"][i],
                ].join(" ")}
              >
                <dt className="mt-1 text-xs text-rb-body sm:text-sm">{s.label}</dt>
                <dd className="text-2xl font-bold tracking-tight text-rb-ink sm:text-3xl">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
