import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ subsets: ["latin"], variable: "--font-geist-sans", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Ask Revantage", template: "%s | Ask Revantage" },
  description: "A Revantage internal knowledge assistant powered by Microsoft Copilot Studio.",
  applicationName: "Ask Revantage",
  icons: { icon: "/favicon.png", apple: "/favicon.png" },
  openGraph: {
    type: "website",
    title: "Ask Revantage",
    description: "One question. One place. One answer.",
    siteName: "Ask Revantage",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Ask Revantage knowledge assistant" }],
  },
  twitter: { card: "summary_large_image", title: "Ask Revantage", description: "One question. One place. One answer.", images: ["/og-image.png"] },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f2ece8" }, { media: "(prefers-color-scheme: dark)", color: "#0b1829" }] };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning><body>{children}</body></html>;
}
