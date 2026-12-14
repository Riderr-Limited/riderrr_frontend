/**
 * Every placeholder on the home page lives here, so it can all be replaced in one place.
 * Nothing in this file is real data: each value is marked TODO and shows "00" or
 * "Placeholder" on the page, so it is obvious it still needs filling in.
 */

// TODO: replace with a real figure. Small floating card under the fare screen in the pricing section.
export const PRICING_STAT = { value: "00+", label: "Deliveries this week" };

// TODO: replace with real figures. Shown on the blue band in the "Kano moves with Riderr" section.
export const BAND_STATS = [
  { value: "00+", label: "Deliveries completed" },
  { value: "00+", label: "Active riders" },
  { value: "00+", label: "Businesses served" },
  { value: "00%", label: "Delivered on time" },
];

// TODO: replace with real prices. Shown on the pricing cards.
export const PRICES = {
  payPerDelivery: { amount: "₦0,000", note: "from, per delivery" },
  business: { amount: "Custom", note: "pricing for regular volume" },
};

// TODO: replace with real customer quotes (with their permission). Keep them short: about 15 words each.
// The first three sit left of the phone, the last three on the right.
export const TESTIMONIALS = [
  { quote: "Placeholder quote. Replace with a real customer's words about sending a package.", name: "Customer name", detail: "Individual" },
  { quote: "Placeholder quote. Replace with a real vendor's words about delivering to buyers.", name: "Customer name", detail: "Shop owner" },
  { quote: "Placeholder quote. Replace with a real customer's words about the price.", name: "Customer name", detail: "Individual" },
  { quote: "Placeholder quote. Replace with a real customer's words about tracking.", name: "Customer name", detail: "Individual" },
  { quote: "Placeholder quote. Replace with a real company's words about regular deliveries.", name: "Customer name", detail: "Company" },
  { quote: "Placeholder quote. Replace with a real vendor's words about ordering on WhatsApp.", name: "Customer name", detail: "Online vendor" },
];
