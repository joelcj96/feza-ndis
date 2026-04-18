import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AnimatedSection } from "@/components/animated-section";
import { ClientPortalLoginForm } from "@/components/client-portal-login-form";
import { PortalAccessRequestForm } from "@/components/portal-access-request-form";
import { contactDetails } from "@/data/site";
import { getPortalHomePathForRole, getPortalSessionFromCookieStore } from "@/lib/server/portal-auth";

export const metadata: Metadata = {
  title: "Portal Login",
};

export default async function PortalLoginPage() {
  const session = await getPortalSessionFromCookieStore();

  if (session) {
    redirect(getPortalHomePathForRole(session.role));
  }

  const supportEmail = contactDetails.find((item) => item.label === "Email")?.href ?? "/contact";
  const supportPhone = contactDetails.find((item) => item.label === "Phone")?.href ?? "/contact";

  return (
    <section className="px-6 pb-16 pt-12 sm:px-8 lg:px-12 lg:pt-16">
      <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[0.98fr_1.02fr] lg:items-start">
        <AnimatedSection className="glass-panel rounded-[2.25rem] p-6 sm:p-8 lg:p-10">
          <p className="eyebrow">FEZA Portal</p>
          <h1 className="mt-5 max-w-[12ch] font-serif text-4xl leading-[0.98] text-[color:var(--foreground)] sm:text-5xl">
            Secure access to your FEZA records and updates.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-[color:var(--ink-soft)]">
            Sign in with the login details supplied by FEZA to view secure portal information. If you need portal access or login help, use the dedicated request form and FEZA will review it directly.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.54)] p-5">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[color:var(--brand-green-deep)]">Private Access</p>
              <p className="mt-3 text-base leading-7 text-[color:var(--ink-soft)]">
                Portal access is provided directly by FEZA and each login is restricted to approved information only.
              </p>
            </div>
            <div className="rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.54)] p-5">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[color:var(--brand-green-deep)]">Need Access?</p>
              <p className="mt-3 text-base leading-7 text-[color:var(--ink-soft)]">
                If you do not already have login details, send FEZA a portal access request and the team can review and respond.
              </p>
            </div>
          </div>

          <div className="mt-8 rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.46)] p-5 text-base leading-7 text-[color:var(--ink-soft)]">
            For urgent support, FEZA can still be reached by email or phone, but portal access and recovery requests can now be sent directly from this page.
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
            <a href={supportEmail} className="button-secondary">
              Email FEZA
            </a>
            <a href={supportPhone} className="button-secondary">
              Call FEZA
            </a>
            <Link href="/contact#contact-form" className="button-secondary">
              General Contact
            </Link>
          </div>
        </AnimatedSection>

        <div className="grid gap-6">
          <AnimatedSection delay={0.08}>
            <ClientPortalLoginForm />
          </AnimatedSection>
          <AnimatedSection delay={0.12}>
            <PortalAccessRequestForm />
          </AnimatedSection>
        </div>
      </div>
    </section>
  );
}