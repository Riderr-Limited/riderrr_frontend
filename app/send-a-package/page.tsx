import type { Metadata } from "next";
import { CalendarClock, KeyRound, MapPinned, MessageCircle, Phone, ReceiptText } from "lucide-react";
import { LandingPage, type Landing } from "@/components/marketing/LandingPage";
import { WHATSAPP_DELIVERY } from "@/lib/site";

const TITLE = "Send a package in Kano · Book a dispatch rider | Riderr";
const DESCRIPTION =
  "Send a package with Riderr: see the price upfront, pay by card, transfer, OPay or USSD, and track your dispatch rider live from pickup to drop-off. On the web or in the Riderr app.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/send-a-package" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/send-a-package", type: "website", siteName: "Riderr", locale: "en_NG" },
};

const page: Landing = {
  path: "/send-a-package",
  name: "Send a package",
  eyebrow: "For customers and businesses",
  title: "Send a package,",
  highlight: "track it to the door.",
  screen: "customerTracking",
  intro:
    "Tell us what's going where. Riderr shows you the price before you book, sends the request to riders near your pickup, and lets you follow the delivery live.",
  primary: { label: "Send a package now", href: "/app/send" },
  secondary: { label: "Create a free account", href: "/app/signup" },
  benefitsTitle: "Why send with Riderr",
  benefits: [
    { icon: ReceiptText, title: "Price upfront", text: "The price is worked out from the distance and shown before you book." },
    { icon: MapPinned, title: "Live tracking", text: "Follow your rider on the map, with a status update at every stage." },
    { icon: KeyRound, title: "Pickup and drop-off codes", text: "Handover codes help your package reach the right person." },
    { icon: CalendarClock, title: "Now or later", text: "Send right away, or schedule the pickup from 30 minutes to 7 days ahead." },
    { icon: Phone, title: "Call or message your rider", text: "Call the rider, or send landmarks and gate numbers in the in-app chat." },
    { icon: MessageCircle, title: "Or send on WhatsApp", text: `Message ${WHATSAPP_DELIVERY.display} with the pickup, drop-off and what you're sending, and we'll arrange it.` },
  ],
  stepsTitle: "How to send a package",
  steps: [
    { title: "Enter the pickup and drop-off", text: "Add the addresses, the recipient's name and phone number, and what you're sending." },
    { title: "See the price and pay", text: "Check the upfront price, then pay securely by card, bank transfer, OPay or USSD." },
    { title: "A nearby rider accepts", text: "Available riders close to your pickup are notified, and one accepts the job." },
    { title: "Track it to the door", text: "Follow the delivery live, confirm the handover and rate your rider." },
  ],
  needs: {
    title: "What you'll need",
    items: [
      "The pickup and drop-off addresses",
      "The recipient's name and phone number",
      "A short description of what you're sending",
      "A card, bank transfer, OPay or USSD to pay",
      "A phone number the rider can call you on",
    ],
  },
  faqs: [
    {
      q: "Can I send a delivery on WhatsApp?",
      a: `Yes. Message us on WhatsApp at ${WHATSAPP_DELIVERY.display} with the pickup and drop-off addresses, the recipient's phone number and what you're sending, and we'll arrange the delivery.`,
    },
    {
      q: "How much does it cost to send a package?",
      a: "The price is calculated from the distance between pickup and drop-off and from what you're sending. You see the exact price before you book.",
    },
    {
      q: "How do I pay?",
      a: "Online on a secure checkout page by card, bank transfer, OPay or USSD, or by transferring to a one-off account number shown in the app. Cash isn't accepted.",
    },
    {
      q: "Where can I send packages?",
      a: "Riderr started in Kano and works with riders and logistics companies there. We're expanding to other Nigerian cities.",
    },
    {
      q: "Do I need to download an app?",
      a: "No. You can send a package from your browser at riderr.ng/app, or get the Riderr app on the App Store or Google Play. The same account works in both.",
    },
    {
      q: "Can a business send lots of deliveries?",
      a: "Yes. Businesses send deliveries from the same account, and online shops can connect their checkout to Riderr with the Delivery API.",
    },
  ],
  closing: {
    title: "Ready to send something?",
    text: "Create a free account in about a minute and book your first delivery.",
  },
};

export default function SendAPackagePage() {
  return <LandingPage page={page} />;
}
