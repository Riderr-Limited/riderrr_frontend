import { Bike, Building2, Code2, Package, type LucideIcon } from "lucide-react";

/** The four kinds of Riderr account. One source of truth for the sign-up chooser, the homepage and the footer. */
export type AccountTypeId = "customer" | "rider" | "business" | "developer";

export interface AccountType {
  id: AccountTypeId;
  /** Short name of the account, e.g. on the "Customer account · Change" pill. */
  label: string;
  /** What the person wants to do, in their words. */
  title: string;
  description: string;
  /** What to have ready, so nobody starts a form they can't finish. */
  needs: string;
  time: string;
  /** Where the sign-up form lives. */
  href: string;
  cta: string;
  icon: LucideIcon;
}

export const ACCOUNT_TYPES: AccountType[] = [
  {
    id: "customer",
    label: "Customer",
    title: "Send packages",
    description: "Book a delivery with an upfront price, then track your rider to the door.",
    needs: "Your name, email and phone number",
    time: "About 1 minute",
    href: "/app/signup",
    cta: "Create a customer account",
    icon: Package,
  },
  {
    id: "rider",
    label: "Rider",
    title: "Deliver and earn",
    description: "Use your bike, car, van or truck to take delivery jobs when it suits you.",
    needs: "Your NIN, vehicle details and plate number",
    time: "About 3 minutes",
    href: "/app/signup/rider",
    cta: "Sign up as a rider",
    icon: Bike,
  },
  {
    id: "business",
    label: "Logistics company",
    title: "Run a logistics company",
    description: "Add your riders, take delivery requests and follow payments in one dashboard.",
    needs: "Your CAC number and business address",
    time: "About 3 minutes",
    href: "/signup/business",
    cta: "Register your company",
    icon: Building2,
  },
  {
    id: "developer",
    label: "Developer",
    title: "Integrate the Riderr API",
    description: "Add Riderr delivery to an online shop or platform with API keys and webhooks.",
    needs: "Your business name and email",
    time: "About 2 minutes",
    href: "/developers/signup",
    cta: "Create a developer account",
    icon: Code2,
  },
];

export function accountType(id: string | null | undefined): AccountType | undefined {
  return ACCOUNT_TYPES.find((t) => t.id === id);
}
