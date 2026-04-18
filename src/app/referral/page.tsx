import type { Metadata } from "next";

import { AnimatedSection } from "@/components/animated-section";
import { PageIntro } from "@/components/page-intro";
import { ReferralForm } from "@/components/referral-form";

export const metadata: Metadata = {
  title: "Referral Form",
  description:
    "Refer a participant to FEZA Disability Services using the online NDIS referral form.",
};

export default function ReferralPage() {
  return (
    <>
      <PageIntro
        eyebrow="Referral Form"
        title="Submit a participant referral quickly and clearly"
        description="Use the referral form below to share participant details, requested services, and the best contact information for follow-up from FEZA."
      />

      <section className="px-6 pb-16 pt-8 sm:px-8 lg:px-12">
        <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[0.92fr_1.08fr]">
          <AnimatedSection className="glass-panel rounded-[2.4rem] p-6 sm:p-8">
            <p className="eyebrow">Referral Process</p>
            <div className="mt-6 grid gap-4 text-base leading-7 text-[color:var(--ink-soft)]">
              <div className="rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-5">
                <p className="text-lg font-semibold text-[color:var(--foreground)]">1. Share participant details</p>
                <p className="mt-2">Provide the participant name, NDIS number, and the support areas being requested.</p>
              </div>
              <div className="rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-5">
                <p className="text-lg font-semibold text-[color:var(--foreground)]">2. Include contact information</p>
                <p className="mt-2">Add the best contact details so our team can respond with clear next steps.</p>
              </div>
              <div className="rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[linear-gradient(135deg,rgba(15,95,82,0.08),rgba(14,108,200,0.06))] p-5">
                <p className="text-lg font-semibold text-[color:var(--foreground)]">3. We follow up promptly</p>
                <p className="mt-2">Once submitted, FEZA reviews the referral and responds with availability and onboarding guidance.</p>
              </div>
            </div>
          </AnimatedSection>

          <AnimatedSection delay={0.08}>
            <ReferralForm />
          </AnimatedSection>
        </div>
      </section>
    </>
  );
}