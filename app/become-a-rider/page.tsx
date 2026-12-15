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
  screen: "riderRequest",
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
    { icon: LifeBuoy, title: "Support when you need it", text: "Reach the Riderr team in the app or on our support line." },
  ],
  stepsTitle: "How to become a Riderr",
  steps: [
    { title: "Sign up", text: "Enter your name as it appears on your NIN, your email, phone and vehicle type." },
    { title: "Confirm your email", text: "Enter the 6-digit code we send you." },
    { title: "Verify your NIN and take a selfie", text: "Your NIN is checked with NIMC and your selfie is matched to your NIN photo." },
    { title: "Add your vehicle", text: "Check your plate number and take a clear photo of the vehicle in daylight." },
    { title: "Name two guarantors", text: "Add two people who know you. Each confirms with their own NIN through a link you send them." },
    { title: "Add your bank account", text: "Tell us the account in your name that your earnings go to." },
    { title: "Get approved and go online", text: "Our team reviews your application. Once approved, switch on and accept jobs near you." },
  ],
  needs: {
    title: "What you'll need",
    items: [
      "Your NIN (National Identification Number)",
      "A bike, car, van or truck with its plate number",
      "Two guarantors who have a NIN, with their phone numbers",
      "A bank account in your own name",
      "A smartphone with a camera, an email address and a phone number",
    ],
  },
  faqs: [
    {
      q: "Do I need my own vehicle?",
      a: "Yes. You can ride with a bike, car, van or truck. You'll check its plate number and add a photo of it during verification.",
    },
    {
      q: "How do I get paid?",
      a: "Your earnings show in the app, and you're paid to the bank account you add. It must be in your own name.",
    },
    {
      q: "How long does verification take?",
      a: "The NIN, selfie and vehicle checks take a few minutes in the app. Your guarantors then confirm through the link they're sent, and Riderr reviews your application before you can take jobs.",
    },
    {
      q: "What is a guarantor?",
      a: "Someone who knows you and can vouch for you, such as a family member, employer, or religious or community leader. You add two, with their names, phone numbers and how they know you. Each opens the link you send them and confirms with their own NIN within 72 hours.",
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
