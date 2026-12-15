import Image from "next/image";
import { MOCKUPS } from "./mockups";
import { cn } from "@/lib/utils";
import { TESTIMONIALS } from "./placeholders";

type T = (typeof TESTIMONIALS)[number];

/** A small chat bubble with an avatar. On desktop the bubble's flat corner points at the phone. */
function Bubble({ t, side, className }: { t: T; side: "left" | "right"; className?: string }) {
  return (
    <figure className={cn("flex max-w-[19rem] items-start gap-3", className)}>
      <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rb-blue text-sm font-bold text-white ring-4 ring-white">
        {t.name.charAt(0)}
      </span>
      <div
        className={cn(
          "rounded-2xl border border-black/5 bg-white px-4 py-3 shadow-lg shadow-rb-blue/[0.08]",
          side === "left" ? "lg:rounded-tr-md" : "lg:rounded-tl-md",
        )}
      >
        {/* TODO: placeholder testimonial, see components/home/placeholders.ts */}
        <blockquote className="text-sm leading-relaxed text-rb-ink">{t.quote}</blockquote>
        <figcaption className="mt-2 text-xs text-rb-body">
          <span className="font-semibold text-rb-ink">{t.name}</span> · {t.detail}
        </figcaption>
      </div>
    </figure>
  );
}

// Horizontal nudges for each bubble on desktop, so they curve around the phone.
const LEFT_OFFSETS = ["lg:mr-16", "lg:mr-0", "lg:mr-16"];
const RIGHT_OFFSETS = ["lg:ml-16", "lg:ml-0", "lg:ml-16"];

/** Phone in the middle with testimonial bubbles around it. On small screens the bubbles stack under the phone. */
export default function Testimonials() {
  const left = TESTIMONIALS.slice(0, 3);
  const right = TESTIMONIALS.slice(3, 6);
  return (
    <section className="overflow-hidden bg-white py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-[-0.02em] text-rb-ink sm:text-4xl">What our customers say</h2>
          <p className="mt-4 text-base leading-relaxed text-rb-body sm:text-lg">
            People and businesses across Kano use Riderr to send, track and receive their packages.
          </p>
        </div>

        <div className="relative mt-14 grid items-center gap-6 lg:mt-16 lg:grid-cols-[1fr_auto_1fr] lg:gap-8">
          <div aria-hidden className="absolute left-1/2 top-[200px] h-[320px] w-[320px] -translate-x-1/2 rounded-full bg-rb-yellow/40 lg:top-1/2 lg:h-[440px] lg:w-[440px] lg:-translate-y-1/2" />

          <div className="relative order-2 grid gap-5 sm:grid-cols-2 lg:order-1 lg:grid-cols-1 lg:gap-12">
            {left.map((t, i) => (
              <Bubble key={i} t={t} side="left" className={cn("lg:ml-auto lg:flex-row-reverse", LEFT_OFFSETS[i])} />
            ))}
          </div>

          <div className="relative order-1 flex justify-center lg:order-2">
            <Image
              src={MOCKUPS.tracking.src}
              alt={MOCKUPS.tracking.alt}
              width={MOCKUPS.tracking.width}
              height={MOCKUPS.tracking.height}
              sizes="260px"
              className="h-auto w-[230px] drop-shadow-xl sm:w-[260px]"
            />
          </div>

          <div className="relative order-3 grid gap-5 sm:grid-cols-2 lg:grid-cols-1 lg:gap-12">
            {right.map((t, i) => (
              <Bubble key={i} t={t} side="right" className={RIGHT_OFFSETS[i]} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
