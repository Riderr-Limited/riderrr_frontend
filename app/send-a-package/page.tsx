import type { Metadata } from "next";
import { CalendarClock, KeyRound, MapPinned, MessageCircle, ReceiptText, ShoppingBag } from "lucide-react";
import { LandingPage, type Landing } from "@/components/marketing/LandingPage";

const TITLE = "Send a package in Kano · Book a dispatch rider | Riderr";
const DESCRIPTION =
  "Send a package with Riderr: see the price upfront, pay by card, transfer, OPay or USSD, and track your dispatch rider live from pickup to drop-off. Errands and pay on delivery too.";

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
    { icon: ShoppingBag, title: "Errands and pay on delivery", text: "Send a rider to buy something, or have the rider collect payment for goods at the door." },
    { icon: MessageCircle, title: "Chat with your rider", text: "Message the rider about directions, landmarks or timing." },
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
    ],
  },
  faqs: [
    {
      q: "How much does it cost to send a package?",
      a: "The price is calculated from the distance between pickup and drop-off and from what you're sending. You see the exact price before you book.",
    },
    {
      q: "How do I pay?",
      a: "Online on a secure checkout page by card, bank transfer, OPay or USSD. For pay-on-delivery orders, the rider collects payment for the goods from the recipient.",
    },
    {
      q: "Where can I send packages?",
      a: "Riderr started in Kano and works with riders and logistics companies there. We're expanding to other Nigerian cities.",
    },
    {
      q: "Do I need to download an app?",
      a: "No. You can send a package from your browser at riderr.ng/app and install it to your home screen. The same account works in the Riderr mobile app.",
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
