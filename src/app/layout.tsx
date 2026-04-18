import type { Metadata } from "next";
import { Cormorant_Garamond, Space_Grotesk } from "next/font/google";

import { AmbientBackground } from "@/components/ambient-background";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-serif",
  weight: ["500", "600", "700"],
});

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: "FEZA Disability Services",
    template: "%s | FEZA Disability Services",
  },
  description:
    "FEZA Disability Services is a Melbourne-based NDIS provider delivering professional, person-centred support with more than seven years of experience.",
  keywords: [
    "NDIS provider Melbourne",
    "disability services Melbourne",
    "personal care NDIS",
    "community participation support",
    "transport assistance Melbourne",
  ],
  openGraph: {
    title: "FEZA Disability Services",
    description:
      "Empowering independence through quality care with person-centred NDIS support in Melbourne.",
    siteName: "FEZA Disability Services",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${cormorant.variable}`}>
      <body className="text-[color:var(--foreground)] antialiased">
        <AmbientBackground />
        <div className="relative flex min-h-screen flex-col">
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
