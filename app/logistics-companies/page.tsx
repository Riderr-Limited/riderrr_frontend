import type { Metadata } from "next";
import { Activity, ClipboardList, Inbox, ShoppingBag, Users, Wallet } from "lucide-react";
import { LandingPage, type Landing } from "@/components/marketing/LandingPage";

const TITLE = "For logistics companies · Get delivery requests and manage riders | Riderr";
const DESCRIPTION =
  "Register your logistics company on Riderr. Receive delivery requests from customers and businesses, manage your riders, track deliveries live and follow payments from one dashboard.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/logistics-companies" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/logistics-companies", type: "website", siteName: "Riderr", locale: "en_NG" },
};

const page: Landing = {
  path: "/logistics-companies",
  name: "For logistics companies",
  eyebrow: "For logistics companies and fleet owners",
  title: "More deliveries for your riders,",
  highlight: "one dashboard for everything.",
  intro:
    "Riderr isn't a courier with its own fleet. We bring delivery requests to logistics companies like yours, and replace calls, chats and paper records with one web dashboard.",
  primary: { label: "Register your company", href: "/signup/business" },
  secondary: { label: "Log in to your dashboard", href: "/login" },
  benefitsTitle: "What your company gets",
  benefits: [
    { icon: Inbox, title: "Delivery requests", text: "Receive requests from customers and businesses near you." },
    { icon: Users, title: "Rider management", text: "Add and verify your riders, and see who's online right now." },
    { icon: Activity, title: "Live deliveries", text: "Follow active and completed deliveries, and each rider's performance." },
    { icon: ShoppingBag, title: "Errands and pay on delivery", text: "Assign riders to errands and handle pay-on-delivery orders to settlement." },
    { icon: Wallet, title: "Payments", text: "Earnings, settlements and payment history, paid out to your company bank account." },
    { icon: ClipboardList, title: "Records", text: "Keep manual records for jobs your riders take outside the app." },
  ],
  stepsTitle: "How to join",
  steps: [
    { title: "Register your company", text: "Add your company name, CAC number, address and your login details." },
    { title: "Confirm your email", text: "Enter the 6-digit code we send you to open your dashboard." },
    { title: "Add your bank account", text: "Tell us where your payouts should go." },
    { title: "Add your riders", text: "Your riders get their own logins and start receiving jobs." },
  ],
  needs: {
    title: "What you'll need",
    items: [
      "Your CAC registration number",
      "Your business address, state, city and LGA",
      "A company phone number",
      "Your own email and phone number for the login",
      "Your company bank account for payouts",
    ],
  },
  faqs: [
    {
      q: "Does Riderr compete with logistics companies?",
      a: "No. Riderr doesn't run its own fleet. We're the technology that brings delivery requests to partners like you and helps you run them.",
    },
    {
      q: "How do our riders use Riderr?",
      a: "You add them from your dashboard. They log in with the details you give them and receive jobs in the Riderr app. They don't need to sign up themselves.",
    },
    {
      q: "How does my company get paid?",
      a: "Payments for completed deliveries are tracked in your dashboard and settled to your company bank account. Riderr's commission is set out in the partner terms you accept when you register.",
    },
    {
      q: "I own vehicles but not a logistics company. Can I join?",
      a: "Fleet owners add their vehicles and capacity to the network through a partner logistics company.",
    },
  ],
  closing: {
    title: "Bring your riders onto Riderr",
    text: "Registration takes about three minutes. You'll need your CAC number and business address.",
  },
};

export default function LogisticsCompaniesPage() {
  return <LandingPage page={page} />;
}
