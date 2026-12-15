import Image from "next/image";
import { APP_STORE_URL, PLAY_STORE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

/**
 * Screens from the Riderr mobile app, cropped from our App Store screenshots
 * (public/images/app). Replace a file there to update it everywhere it's used.
 */
export const APP_SCREENS = {
  customerHome: { src: "/images/app/customer-home.webp", alt: "The Riderr app's home screen: send a package and see recent deliveries in Kano" },
  customerTracking: { src: "/images/app/customer-tracking.webp", alt: "Tracking a rider on the map in the Riderr app, with call and message buttons" },
  riderRequest: { src: "/images/app/rider-request.webp", alt: "A delivery request in the Riderr rider app showing the route, time and price" },
  riderOnline: { src: "/images/app/rider-online.webp", alt: "The Riderr rider app switched online and waiting for requests" },
  riderNavigation: { src: "/images/app/rider-navigation.webp", alt: "A rider navigating to the drop-off in the Riderr app" },
} as const;

export type AppScreen = keyof typeof APP_SCREENS;

/** One app screen in a plain phone outline. */
export function PhoneShot({ screen, className, priority }: { screen: AppScreen; className?: string; priority?: boolean }) {
  const s = APP_SCREENS[screen];
  return (
    <div className={cn("w-[260px] rounded-[2.4rem] bg-brand-ink p-2 shadow-elevated", className)}>
      <Image
        src={s.src}
        alt={s.alt}
        width={720}
        height={1565}
        sizes="(min-width: 1024px) 300px, 260px"
        priority={priority}
        className="h-auto w-full rounded-[2rem]"
      />
    </div>
  );
}

/** App Store and Google Play badges, linked to the live listings. */
export function StoreBadges({ className, size = "md" }: { className?: string; size?: "sm" | "md" }) {
  const w = size === "sm" ? 130 : 150;
  const h = size === "sm" ? 42 : 48;
  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary">
        <Image src="/app-store.svg" alt="Download Riderr on the App Store" width={w} height={h} />
      </a>
      <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary">
        <Image src="/google-play.svg" alt="Get Riderr on Google Play" width={w} height={h} />
      </a>
    </div>
  );
}
