import type { Metadata } from "next";
import { Calculator, CreditCard, FlaskConical, MapPin, Send, Webhook } from "lucide-react";
import { LandingPage, type Landing } from "@/components/marketing/LandingPage";

const TITLE = "Delivery API for online shops in Nigeria | Riderr";
const DESCRIPTION =
  "Add Riderr delivery to your online shop. Show the delivery fee at checkout, send paid orders with one API call and get a webhook at every step. Test for free.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/delivery-api" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/delivery-api", type: "website", siteName: "Riderr", locale: "en_NG" },
};

const page: Landing = {
  path: "/delivery-api",
  name: "Delivery API",
  eyebrow: "For developers and online shops",
  title: "Add Riderr delivery",
  highlight: "to your online shop.",
  intro:
    "Your shoppers see the delivery fee at checkout and pay for their goods and the delivery in one payment. The order flows to Riderr automatically and nearby riders are notified.",
  primary: { label: "Create a developer account", href: "/developers/signup" },
  secondary: { label: "Read the API docs", href: "/developers/docs" },
  benefitsTitle: "Built for your checkout",
  benefits: [
    { icon: Calculator, title: "Fee quotes at checkout", text: "Get the delivery fee for the shopper's address, locked for 24 hours." },
    { icon: CreditCard, title: "One payment", text: "Shoppers pay for goods and delivery together. You keep your share and pay Riderr the delivery fee." },
    { icon: Send, title: "One API call per order", text: "Send a paid order and nearby riders pick it up from your pickup location." },
    { icon: Webhook, title: "Webhooks at every step", text: "Assigned, picked up, delivered, failed or cancelled, sent to your server as it happens." },
    { icon: MapPin, title: "Pickup locations", text: "Save your shop or warehouse addresses once and use them on every order." },
    { icon: FlaskConical, title: "Free test mode", text: "Build against test data: no real riders, no SMS, no charges." },
  ],
  stepsTitle: "How to get started",
  steps: [
    { title: "Create a developer account", text: "Sign up with your business name and email." },
    { title: "Get your test API keys", text: "Confirm your email, then create keys in the developer portal." },
    { title: "Build and test", text: "Quote fees, send test orders and receive webhooks in test mode." },
    { title: "Go live", text: "Riderr approves your business and you switch to live keys." },
  ],
  needs: {
    title: "What you'll need",
    items: [
      "Your business name and email",
      "An online shop or app you can add code to",
      "A server that can receive webhooks",
      "For live orders: your website, business address and CAC number",
    ],
  },
  faqs: [
    {
      q: "What does it cost?",
      a: "Creating an account and testing are free. For live orders, your shopper pays the delivery fee at your checkout and you pay Riderr that fee.",
    },
    {
      q: "Can I test without real deliveries?",
      a: "Yes. Test mode uses test data only, with no real riders, no SMS and no charges.",
    },
    {
      q: "When can I send live orders?",
      a: "Once Riderr approves your business. Filling in your website, address and CAC number when you sign up helps us approve you sooner.",
    },
    {
      q: "Is there a plugin for my e-commerce platform?",
      a: "Not yet. Plugins for popular e-commerce platforms are on our roadmap. For now, connect with the API; the docs walk you through it.",
    },
  ],
  closing: {
    title: "Start building today",
    text: "Create a free developer account and get test API keys in a few minutes.",
  },
};

export default function DeliveryApiPage() {
  return <LandingPage page={page} />;
}
