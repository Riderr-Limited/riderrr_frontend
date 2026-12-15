/** The public address of the site, used for canonical URLs, the sitemap and structured data. */
export const SITE_URL = "https://www.riderr.ng";

/** Store listings for the Riderr mobile app (one app for customers and riders). */
export const APP_STORE_URL = "https://apps.apple.com/ng/app/riderr-ng/id6836405434";
export const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.usman260.rider";

/** The registered company behind Riderr. */
export const COMPANY_NAME = "Riderr Mobility Technologies Limited";
export const COMPANY_ADDRESS = "Nigeria";

export const CONTACT_EMAIL = "contact@riderr.ng";

/** `display` is how the number is written on the page, `tel` is the dialable form. */
export interface PhoneNumber {
  display: string;
  tel: string;
}

/** General enquiries. */
export const CONTACT_PHONES: PhoneNumber[] = [
  { display: "0704 399 5559", tel: "+2347043995559" },
  { display: "0913 633 5556", tel: "+2349136335556" },
];

/** Customer support line. */
export const SUPPORT_PHONE: PhoneNumber = { display: "+234 802 669 7610", tel: "+2348026697610" };

/** WhatsApp number that takes delivery requests. */
export const WHATSAPP_DELIVERY: PhoneNumber = { display: "+234 904 323 8328", tel: "+2349043238328" };
export const WHATSAPP_DELIVERY_URL = `https://wa.me/2349043238328?text=${encodeURIComponent("Hi Riderr, I'd like to send a delivery.")}`;
