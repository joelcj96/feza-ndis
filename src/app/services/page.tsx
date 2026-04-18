import type { Metadata } from "next";
import Link from "next/link";

import { AnimatedSection } from "@/components/animated-section";
import { Icon } from "@/components/icons";
import { PageIntro } from "@/components/page-intro";
import { SectionHeading } from "@/components/section-heading";
import { SupportPhoto } from "@/components/support-photo";
import { services } from "@/data/site";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Discover FEZA Disability Services support offerings including personal care, community participation, transport assistance, and household support in Melbourne.",
};

export default function ServicesPage() {
  return (
    <>
      <PageIntro
        eyebrow="Services"
        title="Flexible support across care, community access, transport, and home routines"
        description="Each service is tailored around participant goals and delivered with a reliable approach that feels practical day to day."
        actions={
          <>
            <Link href="/contact#contact-form" className="button-primary">
              Request Support
            </Link>
            <Link href="/referral" className="button-secondary">
              Submit Referral
            </Link>
          </>
        }
      />

      <section className="px-6 py-8 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <AnimatedSection>
            <SectionHeading
              eyebrow="Support Areas"
              title="A service mix built around comfort, confidence, and movement through daily life"
              description="FEZA supports the routines people rely on most, while keeping planning and communication clear for everyone involved."
            />
          </AnimatedSection>

          <div className="mt-10 grid gap-6">
            {services.map((service, index) => (
              <AnimatedSection key={service.key} delay={index * 0.08} className="glass-panel overflow-hidden rounded-[2.4rem]">
                <div className={`grid gap-0 ${index % 2 === 0 ? "lg:grid-cols-[0.95fr_1.05fr]" : "lg:grid-cols-[1.05fr_0.95fr]"}`}>
                  <SupportPhoto
                    src={service.image}
                    alt={service.imageAlt}
                    sizes="(min-width: 1024px) 40vw, 100vw"
                    className={`min-h-[320px] bg-[linear-gradient(180deg,rgba(255,251,243,0.9),rgba(237,226,208,0.85))] ${index % 2 === 1 ? "lg:order-2" : ""}`}
                  >
                    <div className="inline-flex rounded-full border border-[rgba(255,255,255,0.72)] bg-[rgba(255,250,243,0.82)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--brand-green-deep)] shadow-[0_16px_32px_rgba(19,38,32,0.08)] backdrop-blur-md">
                      {service.name}
                    </div>
                  </SupportPhoto>
                  <div className={`p-6 sm:p-8 lg:p-10 ${index % 2 === 1 ? "lg:order-1" : ""}`}>
                    <div className="flex h-14 w-14 items-center justify-center rounded-[1.15rem] bg-[linear-gradient(135deg,rgba(15,95,82,0.12),rgba(14,108,200,0.14))] text-[color:var(--foreground)] shadow-[0_16px_28px_rgba(19,38,32,0.08)]">
                      <Icon name={service.icon} className="h-7 w-7" />
                    </div>
                    <h2 className="mt-6 font-serif text-4xl text-[color:var(--foreground)]">{service.name}</h2>
                    <p className="mt-4 text-lg leading-8 text-[color:var(--ink-soft)]">{service.description}</p>
                    <ul className="mt-6 grid gap-3">
                      {service.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-3 rounded-[1.2rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] px-4 py-4 text-base text-[color:var(--ink-soft)]">
                          <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[color:var(--brand-gold)]" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 pb-16 pt-10 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl rounded-[2.4rem] border border-[rgba(19,38,32,0.12)] bg-[linear-gradient(135deg,rgba(15,95,82,0.96),rgba(14,108,200,0.88))] px-6 py-10 text-[#fff7ee] shadow-[0_28px_70px_rgba(15,95,82,0.18)] sm:px-8 lg:px-10">
          <AnimatedSection className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-[0.78rem] font-bold uppercase tracking-[0.28em] text-[rgba(255,247,238,0.7)]">Next Step</p>
              <h2 className="mt-4 font-serif text-4xl leading-tight text-[#fffdf8] sm:text-5xl">Not sure which support mix is right?</h2>
              <p className="mt-4 text-lg leading-8 text-[rgba(255,247,238,0.82)]">
                Start with a conversation and FEZA can help map the most relevant services to the participant&apos;s goals and routines.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link href="/contact#contact-form" className="button-secondary">
                Request Support
              </Link>
              <Link href="/referral" className="button-secondary">
                Submit Referral
              </Link>
            </div>
          </AnimatedSection>
        </div>
      </section>
    </>
  );
}