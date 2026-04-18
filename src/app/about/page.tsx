import type { Metadata } from "next";
import Link from "next/link";

import { AnimatedSection } from "@/components/animated-section";
import { PageIntro } from "@/components/page-intro";
import { SectionHeading } from "@/components/section-heading";
import { SupportPhoto } from "@/components/support-photo";
import { companyStory, metrics, supportPhotography, values } from "@/data/site";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn about FEZA Disability Services, our mission, our values, and our 7+ years of NDIS support experience in Melbourne.",
};

export default function AboutPage() {
  return (
    <>
      <PageIntro
        eyebrow="About FEZA"
        title="A support partner built around dignity, structure, and everyday confidence"
        description="FEZA Disability Services works with participants and families across Melbourne through practical care, thoughtful communication, and routines that make daily life easier to navigate."
        actions={
          <>
            <Link href="/contact#contact-form" className="button-primary">
              Speak With Us
            </Link>
            <Link href="/services" className="button-secondary">
              Explore Services
            </Link>
          </>
        }
      />

      <section className="px-6 py-8 sm:px-8 lg:px-12">
        <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[1.02fr_0.98fr]">
          <AnimatedSection className="glass-panel rounded-[2.4rem] p-6 sm:p-8 lg:p-10">
            <SectionHeading
              eyebrow="Our Story"
              title="Built to provide support that feels personal, practical, and dependable"
              description="Good support reduces stress, strengthens confidence, and makes communication easier for everyone involved."
            />
            <div className="mt-8 space-y-5 text-base leading-8 text-[color:var(--ink-soft)] sm:text-lg">
              {companyStory.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </AnimatedSection>

          <div className="grid gap-5">
            <AnimatedSection delay={0.08}>
              <SupportPhoto
                src={supportPhotography.about.src}
                alt={supportPhotography.about.alt}
                sizes="(min-width: 1024px) 36vw, 100vw"
                className="h-[24rem] rounded-[2.4rem] border border-[rgba(19,38,32,0.12)] shadow-[0_28px_62px_rgba(19,38,32,0.09)]"
              >
                <div className="max-w-sm rounded-[1.5rem] border border-[rgba(255,255,255,0.72)] bg-[rgba(255,250,243,0.78)] p-4 shadow-[0_18px_34px_rgba(19,38,32,0.07)] backdrop-blur-md sm:p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[color:var(--brand-green-deep)]">Professional support</p>
                  <p className="mt-2 text-base leading-7 text-[color:var(--foreground)]">
                    Built on conversation, trust, and practical support that fits real daily routines.
                  </p>
                </div>
              </SupportPhoto>
            </AnimatedSection>

            <AnimatedSection delay={0.12} className="glass-panel rounded-[2.4rem] p-6 sm:p-8">
              <p className="eyebrow">Experience</p>
              <div className="mt-6 grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
                {metrics.map((metric) => (
                  <div key={metric.label} className="rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-5">
                    <p className="font-serif text-4xl text-[color:var(--foreground)]">{metric.value}</p>
                    <p className="mt-2 text-sm leading-6 text-[color:var(--ink-soft)]">{metric.label}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[linear-gradient(135deg,rgba(15,95,82,0.08),rgba(14,108,200,0.06))] p-5 text-base leading-7 text-[color:var(--ink-soft)]">
                More than seven years of practical disability support experience means we understand the importance of clear communication, steady routines, and support plans that work in real life.
              </div>
            </AnimatedSection>
          </div>
        </div>
      </section>

      <section className="px-6 py-12 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <AnimatedSection>
            <SectionHeading
              eyebrow="Mission & Values"
              title="The FEZA standard is simple: be clear, dependable, and respectful"
              description="The values below shape how care is delivered, how communication happens, and how trust is built over time."
              align="center"
            />
          </AnimatedSection>
          <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {values.map((value, index) => (
              <AnimatedSection key={value.title} delay={index * 0.08} className="glass-panel rounded-[2rem] p-6">
                <p className="text-sm font-bold uppercase tracking-[0.18em] text-[color:var(--brand-green-deep)]">0{index + 1}</p>
                <h3 className="mt-4 text-2xl font-semibold text-[color:var(--foreground)]">{value.title}</h3>
                <p className="mt-3 text-base leading-7 text-[color:var(--ink-soft)]">{value.description}</p>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}