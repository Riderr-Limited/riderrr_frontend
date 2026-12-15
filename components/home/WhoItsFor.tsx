import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Building2, Store, User } from "lucide-react";
import { MOCKUPS } from "./mockups";

const audiences = [
  {
    icon: User,
    title: "Individuals sending packages",
    body: "Send documents, food, gifts or anything else across town. See the price before you book and follow the rider live.",
    href: "/send-a-package",
    cta: "Send a package",
  },
  {
    icon: Store,
    title: "Shops & online vendors",
    body: "Get orders to your buyers without hunting for a dispatch rider. Book in the app or on WhatsApp, or connect your shop with the Riderr API.",
    href: "/delivery-api",
    cta: "See the delivery API",
  },
  {
    icon: Building2,
    title: "Companies needing regular delivery",
    body: "Schedule pickups up to 7 days ahead and keep track of every delivery in one place, whether you send a few a week or many a day.",
    href: "#pricing",
    cta: "See business pricing",
  },
];

/** Three audiences with icons on the left, a photo on the right. */
export default function WhoItsFor() {
  return (
    <section className="bg-white py-20 sm:py-28 lg:pt-40">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2 lg:gap-20 lg:px-8">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-rb-blue">Who it&apos;s for</p>
          <h2 className="mt-3 text-3xl font-bold tracking-[-0.02em] text-rb-ink sm:text-4xl">One delivery app for every kind of sender</h2>

          <ul className="mt-10 space-y-8">
            {audiences.map((a) => (
              <li key={a.title} className="flex gap-5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rb-blue text-white shadow-md shadow-rb-blue/25">
                  <a.icon className="h-6 w-6" aria-hidden />
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-rb-ink">{a.title}</h3>
                  <p className="mt-1.5 leading-relaxed text-rb-body">{a.body}</p>
                  <Link href={a.href} className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-rb-blue hover:underline">
                    {a.cta} <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto flex w-full max-w-md justify-center rounded-[2rem] bg-rb-blue px-6 py-10">
          <div aria-hidden className="absolute -left-3 top-12 h-12 w-12 rounded-xl bg-rb-yellow" />
          <Image
            src={MOCKUPS.welcome.src}
            alt={MOCKUPS.welcome.alt}
            width={MOCKUPS.welcome.width}
            height={MOCKUPS.welcome.height}
            sizes="280px"
            className="h-auto w-[230px] drop-shadow-xl sm:w-[260px]"
          />
        </div>
      </div>
    </section>
  );
}
