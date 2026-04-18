"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { contactDetails, navigation } from "@/data/site";

export function SiteFooter() {
  const pathname = usePathname();

  if (pathname.startsWith("/portal/admin")) {
    return null;
  }

  return (
    <footer className="px-6 pb-8 pt-12 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <div className="glass-panel rounded-[2rem] px-6 py-10 sm:px-8 lg:px-10">
          <div className="grid gap-10 lg:grid-cols-[1.25fr_0.8fr_1fr]">
            <div className="max-w-md">
              <p className="text-[0.78rem] font-bold uppercase tracking-[0.28em] text-[color:var(--brand-green-deep)]">FEZA Disability Services</p>
              <h2 className="mt-4 font-serif text-4xl leading-tight text-[color:var(--foreground)]">Steady support, clear communication, and care that feels human.</h2>
              <p className="mt-4 text-base leading-7 text-[color:var(--ink-soft)]">
                Melbourne-based disability support with a calm, reliable, and person-centred approach.
              </p>
              <div className="mt-6 inline-flex rounded-full border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.56)] px-4 py-2 text-sm font-medium text-[color:var(--foreground)]">
                7+ years of practical NDIS experience
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold uppercase tracking-[0.24em] text-[color:var(--brand-green-deep)]">Navigation</h3>
              <div className="mt-5 flex flex-col gap-3">
                {navigation.map((item) => (
                  <Link key={item.href} href={item.href} className="text-base font-medium text-[color:var(--foreground)] transition hover:text-[color:var(--brand-green)]">
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold uppercase tracking-[0.24em] text-[color:var(--brand-green-deep)]">Contact</h3>
              <div className="mt-5 flex flex-col gap-4 text-base text-[color:var(--ink-soft)]">
                {contactDetails.map((item) =>
                  item.href ? (
                    <a key={item.label} href={item.href} className="transition hover:text-[color:var(--brand-green)]">
                      <span className="block text-sm uppercase tracking-[0.18em] text-[color:var(--brand-green-deep)]">{item.label}</span>
                      <span className="mt-1 block font-medium">{item.value}</span>
                    </a>
                  ) : (
                    <div key={item.label}>
                      <span className="block text-sm uppercase tracking-[0.18em] text-[color:var(--brand-green-deep)]">{item.label}</span>
                      <span className="mt-1 block font-medium">{item.value}</span>
                    </div>
                  ),
                )}
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-[rgba(19,38,32,0.1)] pt-6 text-sm text-[color:var(--ink-soft)] sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} FEZA Disability Services. All rights reserved.</p>
            <p>Built for accessibility, clarity, and responsive support enquiries.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}