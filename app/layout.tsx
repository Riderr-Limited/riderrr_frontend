import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ToastProvider";
import { AuthProvider } from "@/contexts/AuthContext";
import { PwaProvider } from "@/components/pwa/PwaProvider";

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

export const metadata: Metadata = {
  title: "Riderr - Fast, Reliable Logistics Simplified",
  description:
    "Connect with nearby riders instantly for fast, affordable deliveries. Riderr is the all-in-one platform connecting customers, riders, and logistics companies for seamless delivery management.",
  keywords: [
    "delivery service",
    "logistics platform",
    "rider matching",
    "real-time tracking",
    "on-demand delivery",
    "package delivery",
    "courier service",
    "delivery app",
  ],
  authors: [{ name: "Riderr" }],
  openGraph: {
    title: "Riderr - Fast, Reliable Logistics Simplified",
    description:
      "Connect with nearby riders instantly for fast, affordable deliveries. Real-time tracking, transparent pricing, and verified riders.",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Riderr - Fast, Reliable Logistics Simplified",
    description:
      "Connect with nearby riders instantly for fast, affordable deliveries.",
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
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {/* Only load Google Maps with a key; without one Google draws an error box over every map. */}
        {process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY && (
          <script
            async
            defer
            src={`https://maps.googleapis.com/maps/api/js?key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}&libraries=places`}
          ></script>
        )}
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
