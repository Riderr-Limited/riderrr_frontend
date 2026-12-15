import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** Every public page, most important first. Add new public pages here. */
const PAGES: { path: string; priority: number; changeFrequency: "weekly" | "monthly" | "yearly" }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/send-a-package", priority: 0.9, changeFrequency: "monthly" },
  { path: "/become-a-rider", priority: 0.9, changeFrequency: "monthly" },
  { path: "/logistics-companies", priority: 0.8, changeFrequency: "monthly" },
  { path: "/delivery-api", priority: 0.8, changeFrequency: "monthly" },
  { path: "/signup", priority: 0.8, changeFrequency: "monthly" },
  { path: "/login", priority: 0.7, changeFrequency: "yearly" },
  { path: "/about", priority: 0.7, changeFrequency: "monthly" },
  { path: "/card", priority: 0.5, changeFrequency: "yearly" },
  { path: "/signup/business", priority: 0.6, changeFrequency: "yearly" },
  { path: "/developers/docs", priority: 0.6, changeFrequency: "monthly" },
  { path: "/privacy-policy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms-of-service", priority: 0.3, changeFrequency: "yearly" },
  { path: "/cookie-policy", priority: 0.2, changeFrequency: "yearly" },
  { path: "/account-deletion", priority: 0.2, changeFrequency: "yearly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return PAGES.map((p) => ({
    url: `${SITE_URL}${p.path === "/" ? "" : p.path}`,
    lastModified,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));
}
