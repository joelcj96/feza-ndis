import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "Portal",
    template: "%s | FEZA Portal",
  },
  description: "Secure FEZA portal for viewing approved records, updates, reports, and support information.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function PortalLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}