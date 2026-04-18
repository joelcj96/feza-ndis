"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { navigation } from "@/data/site";

export function SiteHeader() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const isAdminPortal = pathname.startsWith("/portal/admin");

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (isAdminPortal) {
    return null;
  }

  return (
    <header className="sticky top-0 z-50 border-b border-[rgba(19,38,32,0.08)] bg-[rgba(248,245,239,0.88)] px-4 py-3 backdrop-blur-xl sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="flex items-center justify-between gap-3 rounded-[1.5rem] border border-[rgba(19,38,32,0.1)] bg-[rgba(255,253,248,0.92)] px-4 py-3 shadow-[0_10px_24px_rgba(19,38,32,0.04)] sm:px-5 lg:grid lg:grid-cols-[auto_1fr_auto] lg:items-center lg:gap-6">
          <Link href="/" className="min-w-0" onClick={() => setIsOpen(false)}>
            <div className="flex items-center gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.95rem] bg-[color:var(--brand-green)] text-sm font-bold text-[#fff7ee] sm:h-12 sm:w-12">
                FZ
              </div>
              <div className="min-w-0 max-w-[13rem] sm:max-w-none">
                <p className="text-[0.68rem] font-bold uppercase tracking-[0.24em] text-[color:var(--brand-green-deep)]">Melbourne NDIS Provider</p>
                <p className="mt-1 text-base font-semibold leading-tight text-[color:var(--foreground)] sm:text-lg">FEZA Disability Services</p>
              </div>
            </div>
          </Link>

          <nav className="hidden items-center justify-center gap-2 lg:flex" aria-label="Primary">
            {navigation.map((item) => {
              const isActive = item.href === "/portal/login" ? pathname.startsWith("/portal") : pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-[0.9rem] px-4 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-[rgba(15,95,82,0.12)] text-[color:var(--brand-green-deep)]"
                      : "text-[color:var(--foreground)] hover:bg-[rgba(15,95,82,0.05)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:block">
            <Link href="/contact#contact-form" className="button-primary">
              Start Support
            </Link>
          </div>

          <button
            type="button"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.95rem] border border-[rgba(19,38,32,0.14)] bg-[rgba(255,253,248,0.96)] text-[color:var(--foreground)] lg:hidden"
            onClick={() => setIsOpen((current) => !current)}
            aria-expanded={isOpen}
            aria-controls="mobile-navigation"
            aria-label="Toggle navigation"
          >
            <span className="sr-only">Open menu</span>
            <div className="flex flex-col gap-1.5">
              <span className={`h-0.5 w-5 rounded-full bg-current transition ${isOpen ? "translate-y-2 rotate-45" : ""}`} />
              <span className={`h-0.5 w-5 rounded-full bg-current transition ${isOpen ? "opacity-0" : ""}`} />
              <span className={`h-0.5 w-5 rounded-full bg-current transition ${isOpen ? "-translate-y-2 -rotate-45" : ""}`} />
            </div>
          </button>
        </div>

        <AnimatePresence>
          {isOpen ? (
            <motion.nav
              id="mobile-navigation"
              aria-label="Mobile"
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="glass-panel mt-3 overflow-hidden rounded-[1.5rem] px-4 py-4 lg:hidden"
            >
              <div className="flex flex-col gap-2">
                {navigation.map((item) => {
                  const isActive = item.href === "/portal/login" ? pathname.startsWith("/portal") : pathname === item.href;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsOpen(false)}
                      className={`rounded-[1rem] px-4 py-3.5 text-base font-medium transition ${
                        isActive
                          ? "bg-[rgba(15,95,82,0.12)] text-[color:var(--brand-green-deep)]"
                          : "bg-[rgba(255,251,243,0.78)] text-[color:var(--foreground)] hover:bg-white"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
                <Link href="/contact#contact-form" onClick={() => setIsOpen(false)} className="button-primary mt-2 justify-center">
                  Start Support
                </Link>
              </div>
            </motion.nav>
          ) : null}
        </AnimatePresence>
      </div>
    </header>
  );
}