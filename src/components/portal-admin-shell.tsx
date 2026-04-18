"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { Icon } from "@/components/icons";
import { PortalLogoutButton } from "@/components/portal-logout-button";

const adminNavItems = [
  { href: "/portal/admin", label: "Overview" },
  { href: "/portal/admin/inbox", label: "Inbox" },
  { href: "/portal/admin/scheduling", label: "Scheduling" },
  { href: "/portal/admin/clients", label: "Clients" },
  { href: "/portal/admin/records", label: "Records" },
  { href: "/portal/admin/accounts", label: "Accounts" },
  { href: "/portal/admin/activity", label: "Activity" },
];

function isActivePath(pathname: string, href: string) {
  if (href === "/portal/admin") {
    return pathname === href;
  }

  return pathname.startsWith(href);
}

export function PortalAdminShell({
  fullName,
  inboxCount,
  children,
}: {
  fullName: string;
  inboxCount: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const currentSection = adminNavItems.find((item) => isActivePath(pathname, item.href))?.label ?? "Overview";
  const inboxBadgeLabel = inboxCount > 99 ? "99+" : String(inboxCount);

  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [isMenuOpen]);

  return (
    <div className="px-4 pb-10 pt-4 sm:px-6 lg:px-8 lg:pt-6">
      <header className="sticky top-4 z-50 mx-auto max-w-7xl rounded-[1.75rem] border border-[rgba(19,38,32,0.14)] bg-[rgba(255,253,248,0.94)] px-4 py-3 shadow-[0_18px_45px_rgba(19,38,32,0.08)] backdrop-blur-xl lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <Link href="/portal/admin" className="min-w-0 flex-1">
            <p className="text-[0.68rem] font-bold uppercase tracking-[0.24em] text-[color:var(--brand-green-deep)]">FEZA Admin</p>
            <p className="mt-1 truncate text-base font-semibold text-[color:var(--foreground)]">{currentSection}</p>
          </Link>
          <button
            type="button"
            onClick={() => setIsMenuOpen((current) => !current)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-[0.95rem] border border-[rgba(19,38,32,0.14)] bg-[rgba(255,253,248,0.96)] text-[color:var(--foreground)]"
            aria-expanded={isMenuOpen}
            aria-controls="portal-admin-mobile-nav"
            aria-label="Toggle admin navigation"
          >
            <div className="flex flex-col gap-1.5">
              <span className={`h-0.5 w-5 rounded-full bg-current transition ${isMenuOpen ? "translate-y-2 rotate-45" : ""}`} />
              <span className={`h-0.5 w-5 rounded-full bg-current transition ${isMenuOpen ? "opacity-0" : ""}`} />
              <span className={`h-0.5 w-5 rounded-full bg-current transition ${isMenuOpen ? "-translate-y-2 -rotate-45" : ""}`} />
            </div>
          </button>
        </div>
      </header>

      {isMenuOpen ? (
        <div className="fixed inset-0 z-[60] bg-[rgba(10,18,15,0.38)] lg:hidden" onClick={() => setIsMenuOpen(false)}>
          <aside
            id="portal-admin-mobile-nav"
            className="ml-auto flex h-full w-[min(20rem,88vw)] flex-col border-l border-[rgba(19,38,32,0.12)] bg-[rgba(255,253,248,0.98)] px-5 py-6 shadow-[-18px_0_40px_rgba(19,38,32,0.14)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div>
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.24em] text-[color:var(--brand-green-deep)]">FEZA Admin</p>
              <p className="mt-2 text-xl font-semibold text-[color:var(--foreground)]">{fullName}</p>
            </div>
            <nav className="mt-6 grid gap-2" aria-label="Admin navigation">
              {adminNavItems.map((item) => {
                const isActive = isActivePath(pathname, item.href);
                const isInbox = item.href === "/portal/admin/inbox";

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`rounded-[1rem] px-4 py-3 text-base font-medium transition ${
                      isActive
                        ? "bg-[rgba(15,95,82,0.12)] text-[color:var(--brand-green-deep)]"
                        : "bg-[rgba(255,251,243,0.78)] text-[color:var(--foreground)] hover:bg-white"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-3">
                        {isInbox ? <Icon name="bell" className="h-4 w-4" /> : null}
                        <span>{item.label}</span>
                      </span>
                      {isInbox && inboxCount > 0 ? (
                        <span className="inline-flex min-w-7 items-center justify-center rounded-full bg-[color:var(--brand-green)] px-2 py-0.5 text-xs font-bold text-white">
                          {inboxBadgeLabel}
                        </span>
                      ) : null}
                    </span>
                  </Link>
                );
              })}
            </nav>
            <div className="mt-auto grid gap-3 pt-6">
              <Link href="/" className="button-secondary justify-center">
                Website
              </Link>
              <PortalLogoutButton />
            </div>
          </aside>
        </div>
      ) : null}

      <div className="mx-auto mt-4 max-w-7xl lg:mt-0 lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)] lg:gap-6">
        <aside className="hidden lg:block">
          <div className="sticky top-6 flex h-[calc(100vh-3rem)] flex-col rounded-[2rem] border border-[rgba(19,38,32,0.14)] bg-[rgba(255,253,248,0.94)] p-5 shadow-[0_18px_45px_rgba(19,38,32,0.08)] backdrop-blur-xl">
            <Link href="/portal/admin" className="rounded-[1.4rem] border border-[rgba(19,38,32,0.1)] bg-[rgba(255,255,255,0.78)] px-4 py-4">
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.24em] text-[color:var(--brand-green-deep)]">FEZA Admin</p>
              <p className="mt-2 text-xl font-semibold text-[color:var(--foreground)]">Operations Dashboard</p>
            </Link>

            <div className="mt-5 rounded-[1.4rem] border border-[rgba(19,38,32,0.1)] bg-[rgba(255,255,255,0.72)] px-4 py-4 text-sm leading-6 text-[color:var(--ink-soft)]">
              Signed in as <span className="font-semibold text-[color:var(--foreground)]">{fullName}</span>
            </div>

            <nav className="mt-5 grid gap-2" aria-label="Admin navigation">
              {adminNavItems.map((item) => {
                const isActive = isActivePath(pathname, item.href);
                const isInbox = item.href === "/portal/admin/inbox";

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`rounded-[1rem] px-4 py-3 text-sm font-medium transition ${
                      isActive
                        ? "bg-[rgba(15,95,82,0.12)] text-[color:var(--brand-green-deep)]"
                        : "text-[color:var(--foreground)] hover:bg-[rgba(15,95,82,0.05)]"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-3">
                        {isInbox ? <Icon name="bell" className="h-4 w-4" /> : null}
                        <span>{item.label}</span>
                      </span>
                      {isInbox && inboxCount > 0 ? (
                        <span className="inline-flex min-w-7 items-center justify-center rounded-full bg-[color:var(--brand-green)] px-2 py-0.5 text-[0.7rem] font-bold text-white">
                          {inboxBadgeLabel}
                        </span>
                      ) : null}
                    </span>
                  </Link>
                );
              })}
            </nav>

            <div className="mt-auto grid gap-3 pt-6">
              <Link href="/" className="button-secondary justify-center">
                Website
              </Link>
              <PortalLogoutButton />
            </div>
          </div>
        </aside>

        <main className="min-w-0 pt-4 lg:pt-0">{children}</main>
      </div>
    </div>
  );
}