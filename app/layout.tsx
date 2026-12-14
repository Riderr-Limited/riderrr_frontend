import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ToastProvider";
import { AuthProvider } from "@/contexts/AuthContext";
import { PwaProvider } from "@/components/pwa/PwaProvider";
import { GOOGLE_MAPS_API_KEY } from "@/lib/app/maps-key";
import { COMPANY_NAME } from "@/lib/site";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#175acc",
};

const DESCRIPTION =
  "Riderr is a Nigerian last-mile delivery platform, built in Kano. Send packages with upfront prices and live tracking, deliver and earn as a rider, run your logistics company from one dashboard, or connect your online shop with the Riderr API.";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.riderr.ng"),
  title: "Riderr - Fast, Reliable Logistics Simplified",
  description: DESCRIPTION,
  keywords: [
    "delivery service Kano",
    "last-mile delivery Nigeria",
    "logistics platform",
    "dispatch rider",
    "send a package",
    "dispatch rider Kano",
    "package delivery app",
    "logistics company dashboard",
    "delivery API Nigeria",
    "real-time tracking",
  ],
  authors: [{ name: COMPANY_NAME }],
  openGraph: {
    title: "Riderr - Fast, Reliable Logistics Simplified",
    description:
      "Local deliveries made easy to request, manage and track. Built in Kano for customers, riders, logistics companies and online shops.",
    type: "website",
    locale: "en_NG",
    siteName: "Riderr",
    url: "https://www.riderr.ng",
  },
  twitter: {
    card: "summary_large_image",
    title: "Riderr - Fast, Reliable Logistics Simplified",
    description: "Local deliveries made easy to request, manage and track. Built in Kano.",
  },
  robots: "index, follow",
  applicationName: "Riderr",
  appleWebApp: {
    capable: true,
    title: "Riderr",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
  // Set NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION on Vercel to verify the site in Google Search Console.
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <script
          async
          defer
          src={`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_MAPS_API_KEY)}&libraries=places`}
        ></script>
      </head>
      <body
        className={`${inter.variable} font-sans antialiased`}
      >
        <AuthProvider>
          <ToastProvider>
            <main className="">{children}</main>
            <PwaProvider />
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
