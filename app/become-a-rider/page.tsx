import type { Metadata } from "next";
import { BellRing, Clock, Flame, Gift, LifeBuoy, Wallet } from "lucide-react";
import { LandingPage, type Landing } from "@/components/marketing/LandingPage";

const TITLE = "Become a Riderr · Earn as a dispatch rider in Kano | Riderr";
const DESCRIPTION =
  "Become a Riderr and earn delivering with your bike, car, van or truck. Get delivery requests near you, go online when it suits you, and get paid to your bank account.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/become-a-rider" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/become-a-rider", type: "website", siteName: "Riderr", locale: "en_NG" },
};

const page: Landing = {
  path: "/become-a-rider",
  name: "Become a Riderr",
  eyebrow: "For riders",
  title: "Become a Riderr.",
  highlight: "Earn on your own time.",
  intro:
    "Use your bike, car, van or truck to take delivery jobs from customers and businesses near you. Go online when you want to work, and get paid to your own bank account.",
  primary: { label: "Sign up as a rider", href: "/app/signup/rider" },
  secondary: { label: "Rider log in", href: "/app/login" },
  benefitsTitle: "Why ride with Riderr",
  benefits: [
    { icon: BellRing, title: "Jobs near you", text: "Get delivery requests from customers and businesses close to where you are." },
    { icon: Clock, title: "Your schedule", text: "Go online when it suits you, and offline when it doesn't." },
    { icon: Flame, title: "Hotspot map", text: "See busy areas, so you spend less time waiting for your next job." },
    { icon: Wallet, title: "Track your earnings", text: "See what you've earned and get paid to a bank account in your name." },
    { icon: Gift, title: "Bonuses and referrals", text: "Earn bonuses, and invite other riders with your referral code." },
    { icon: LifeBuoy, title: "Support when you need it", text: "Reach the Riderr team in the app, on WhatsApp or by phone." },
  ],
  stepsTitle: "How to become a Riderr",
  steps: [
    { title: "Sign up", text: "Enter your name as it appears on your NIN, your email, phone and vehicle details." },
    { title: "Confirm your email", text: "Enter the 6-digit code we send you." },
    { title: "Verify your identity", text: "Verify your NIN and take a live selfie in the app." },
    { title: "Upload your vehicle papers", text: "Most riders finish the checks in under 10 minutes." },
    { title: "Get approved and add your bank", text: "Riderr reviews your application, then you add the account your earnings go to." },
    { title: "Go online", text: "Switch on, accept jobs near you and start earning." },
  ],
  needs: {
    title: "What you'll need",
    items: [
      "Your NIN (National Identification Number)",
      "A bike, car, van or truck with its plate number",
      "Your vehicle papers",
      "A bank account in your own name",
      "A phone with an email address and phone number",
    ],
  },
  faqs: [
    {
      q: "Do I need my own vehicle?",
      a: "Yes. You can ride with a bike, car, van or truck. You'll add its plate number and colour when you sign up, and upload its papers during verification.",
    },
    {
      q: "How do I get paid?",
      a: "Your earnings show in the app, and you're paid to the bank account you add. It must be in your own name.",
    },
    {
      q: "How long does verification take?",
      a: "The NIN, selfie and vehicle checks take most riders under 10 minutes. Riderr then reviews your application before you can take jobs.",
    },
    {
      q: "I ride for a logistics company. Do I sign up here?",
      a: "No. Your company adds you from its Riderr dashboard and gives you your login details.",
    },
    {
      q: "Can I choose when I work?",
      a: "Yes. You go online when you want to receive requests and offline when you're done.",
    },
  ],
  closing: {
    title: "Start earning with Riderr",
    text: "Sign up in a few minutes, get verified, and take your first delivery job.",
  },
};

export default function BecomeARiderPage() {
  return <LandingPage page={page} />;
}
