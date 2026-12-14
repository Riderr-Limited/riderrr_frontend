/**
 * Riderr app screenshots in phone frames, used on the home page (public/images/home/app).
 * All are 676x1376 except the two-phone hero shot. Replace a file to update it on the page.
 */
export const MOCKUPS = {
  heroPhones: {
    src: "/images/home/app/hero-phones.png",
    width: 1061,
    height: 1436,
    alt: "The Riderr app: sending a package from the home screen, and tracking the rider on the way",
  },
  home: { src: "/images/home/app/home.png", width: 676, height: 1376, alt: "The Riderr app home screen with recent deliveries in Kano" },
  welcome: { src: "/images/home/app/welcome.png", width: 676, height: 1376, alt: "The Riderr app welcome screen: create an account or sign in" },
  fare: { src: "/images/home/app/fare.png", width: 676, height: 1376, alt: "The fare and payment screen in the Riderr app, showing the estimated fare before you confirm" },
  tracking: { src: "/images/home/app/tracking.png", width: 676, height: 1376, alt: "Tracking a rider on the map in the Riderr app, with call and message buttons" },
} as const;
