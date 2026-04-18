import type { Metadata } from "next";

import { AnimatedSection } from "@/components/animated-section";
import { ContactForm } from "@/components/contact-form";
import { PageIntro } from "@/components/page-intro";
import { contactDetails } from "@/data/site";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact FEZA Disability Services in Melbourne for NDIS support enquiries, referrals, and general information.",
};

export default function ContactPage() {
  return (
    <>
      <PageIntro
        eyebrow="Contact"
        title="Start a support conversation with the FEZA team"
        description="Reach out for general enquiries, support requests, or questions about how FEZA Disability Services can assist participants and families across Melbourne."
      />

      <section className="px-6 py-8 sm:px-8 lg:px-12">
        <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[0.92fr_1.08fr]">
          <AnimatedSection className="glass-panel rounded-[2.4rem] p-6 sm:p-8">
            <p className="eyebrow">Details</p>
            <div className="mt-6 grid gap-4">
              {contactDetails.map((item) => (
                <div key={item.label} className="rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-5">
                  <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[color:var(--brand-green-deep)]">{item.label}</p>
                  {item.href ? (
                    <a href={item.href} className="mt-2 inline-block text-lg font-semibold text-[color:var(--foreground)] transition hover:text-[color:var(--brand-green)]">
                      {item.value}
                    </a>
                  ) : (
                    <p className="mt-2 text-lg font-semibold text-[color:var(--foreground)]">{item.value}</p>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-6 rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[linear-gradient(135deg,rgba(15,95,82,0.08),rgba(14,108,200,0.06))] p-5 text-base leading-7 text-[color:var(--ink-soft)]">
              FEZA keeps the enquiry process simple, responsive, and easy to navigate for participants, families, and referrers.
            </div>
          </AnimatedSection>

          <AnimatedSection delay={0.08}>
            <ContactForm />
          </AnimatedSection>
        </div>
      </section>

      <section className="px-6 pb-16 pt-8 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <AnimatedSection className="glass-panel overflow-hidden rounded-[2.4rem] p-3">
            <div className="overflow-hidden rounded-[1.9rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.72)]">
              <iframe
                title="FEZA Disability Services Melbourne location"
                src="https://www.google.com/maps?q=Melbourne%20Victoria&output=embed"
                className="h-[420px] w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </AnimatedSection>
        </div>
      </section>
    </>
  );
}