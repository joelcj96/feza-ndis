import Link from "next/link";

import { AnimatedSection } from "@/components/animated-section";
import { Icon } from "@/components/icons";
import { SectionHeading } from "@/components/section-heading";
import { SupportPhoto } from "@/components/support-photo";
import {
  contactDetails,
  metrics,
  services,
  supportPhotography,
  testimonials,
  trustBadges,
  whyChooseUsItems,
} from "@/data/site";

export default function Home() {
  return (
    <>
      <section className="relative isolate overflow-hidden px-6 pb-12 pt-24 sm:px-8 sm:pb-14 sm:pt-28 lg:px-12 lg:pt-32">
        <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[1.08fr_0.92fr] lg:items-start">
          <AnimatedSection className="glass-panel rounded-[2.75rem] p-6 sm:p-10 lg:p-12">
            <div className="inline-flex rounded-full border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.56)] px-4 py-2 text-sm font-semibold uppercase tracking-[0.16em] text-[color:var(--brand-green-deep)] shadow-[0_12px_24px_rgba(19,38,32,0.06)]">
              Melbourne based disability support
            </div>
            <p className="mt-8 text-sm font-semibold uppercase tracking-[0.26em] text-[color:var(--brand-green-deep)]">
              Personal care / community access / transport / household support
            </p>
            <h1 className="mt-5 max-w-[12ch] font-serif text-6xl leading-[0.94] text-[color:var(--foreground)] sm:text-7xl">
              Care that feels steady, human, and well organised.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-[color:var(--ink-soft)] sm:text-xl">
              FEZA Disability Services supports participants and families across Melbourne with practical NDIS care delivered through calm routines, reliable communication, and genuine respect.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
              <Link href="/contact#contact-form" className="button-primary">
                Request Support
              </Link>
              <Link href="/referral" className="button-secondary">
                Refer a Participant
              </Link>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {metrics.map((metric) => (
                <div key={metric.label} className="rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.5)] p-5">
                  <p className="font-serif text-4xl text-[color:var(--foreground)]">{metric.value}</p>
                  <p className="mt-2 text-sm leading-6 text-[color:var(--ink-soft)]">{metric.label}</p>
                </div>
              ))}
            </div>
          </AnimatedSection>

          <div className="grid gap-5">
            <AnimatedSection delay={0.08} className="glass-panel rounded-[2.4rem] p-5 sm:p-6">
              <SupportPhoto
                src={supportPhotography.hero.src}
                alt={supportPhotography.hero.alt}
                priority
                sizes="(min-width: 1024px) 38vw, 100vw"
                className="h-[22rem] rounded-[2rem] border border-[rgba(19,38,32,0.12)] shadow-[0_24px_60px_rgba(19,38,32,0.08)] sm:h-[24rem]"
              >
                <div className="max-w-xs rounded-[1.4rem] border border-[rgba(255,255,255,0.7)] bg-[rgba(255,250,243,0.78)] p-4 backdrop-blur-md">
                  <p className="text-[0.76rem] font-bold uppercase tracking-[0.22em] text-[color:var(--brand-green-deep)]">Participant first</p>
                  <p className="mt-2 text-base leading-7 text-[color:var(--foreground)]">
                    Support stays respectful, practical, and shaped around real routines.
                  </p>
                </div>
              </SupportPhoto>
              <div className="mt-5 grid gap-4 md:grid-cols-3">
                {trustBadges.map((item) => (
                  <div key={item.title} className="rounded-[1.4rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.5)] p-4">
                    <p className="text-[0.76rem] font-bold uppercase tracking-[0.22em] text-[color:var(--brand-green-deep)]">{item.title}</p>
                    <p className="mt-3 text-sm leading-6 text-[color:var(--ink-soft)]">{item.description}</p>
                  </div>
                ))}
              </div>
            </AnimatedSection>

            <AnimatedSection delay={0.14} className="rounded-[2.25rem] border border-[rgba(19,38,32,0.14)] bg-[linear-gradient(135deg,rgba(15,95,82,0.96),rgba(14,108,200,0.88))] p-6 text-[#fff7ee] shadow-[0_24px_60px_rgba(15,95,82,0.18)] sm:p-8">
              <p className="text-[0.78rem] font-bold uppercase tracking-[0.28em] text-[rgba(255,247,238,0.7)]">Why FEZA feels different</p>
              <div className="mt-6 grid gap-4">
                {whyChooseUsItems.map((item, index) => (
                  <div key={item.title} className="grid gap-3 rounded-[1.5rem] border border-[rgba(255,247,238,0.16)] bg-[rgba(255,255,255,0.08)] p-4 sm:grid-cols-[auto_1fr] sm:items-start">
                    <div className="flex h-11 w-11 items-center justify-center rounded-[1rem] bg-[rgba(255,255,255,0.12)] text-sm font-bold text-[#fff7ee]">
                      0{index + 1}
                    </div>
                    <div>
                      <p className="text-lg font-semibold text-[#fffdf8]">{item.title}</p>
                      <p className="mt-2 text-sm leading-6 text-[rgba(255,247,238,0.8)]">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </AnimatedSection>
          </div>
        </div>
      </section>

      <section className="px-6 py-12 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <AnimatedSection>
            <SectionHeading
              eyebrow="Services"
              title="Support that is practical enough for daily life"
              description="FEZA combines warm support with clear structure, so care feels dependable for participants, families, and referrers."
            />
          </AnimatedSection>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {services.map((service, index) => (
              <AnimatedSection key={service.key} delay={index * 0.08} className="glass-panel rounded-[2.2rem] p-6 sm:p-7">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-[1.2rem] bg-[linear-gradient(135deg,rgba(15,95,82,0.12),rgba(14,108,200,0.14))] text-[color:var(--foreground)] shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]">
                    <Icon name={service.icon} className="h-7 w-7" />
                  </div>
                  <span className="text-sm font-bold uppercase tracking-[0.18em] text-[color:var(--brand-green-deep)]">0{index + 1}</span>
                </div>
                <SupportPhoto
                  src={service.image}
                  alt={service.imageAlt}
                  sizes="(min-width: 1024px) 45vw, 100vw"
                  className="mt-5 h-52 rounded-[1.6rem] border border-[rgba(19,38,32,0.12)] shadow-[0_18px_36px_rgba(19,38,32,0.07)]"
                />
                <h3 className="mt-5 text-2xl font-semibold text-[color:var(--foreground)]">{service.name}</h3>
                <p className="mt-3 text-base leading-7 text-[color:var(--ink-soft)]">{service.shortDescription}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {service.features.map((feature) => (
                    <span key={feature} className="rounded-full border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] px-3 py-2 text-sm text-[color:var(--foreground)]">
                      {feature}
                    </span>
                  ))}
                </div>
                <Link href="/services" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.14em] text-[color:var(--brand-green-deep)] transition hover:gap-3">
                  Learn more
                  <Icon name="arrow" className="h-4 w-4" />
                </Link>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 py-12 sm:px-8 lg:px-12">
        <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <AnimatedSection>
            <SupportPhoto
              src={supportPhotography.about.src}
              alt={supportPhotography.about.alt}
              sizes="(min-width: 1024px) 42vw, 100vw"
              className="h-[26rem] rounded-[2.4rem] border border-[rgba(19,38,32,0.12)] shadow-[0_28px_70px_rgba(19,38,32,0.08)]"
            >
              <div className="max-w-xs rounded-[1.4rem] border border-[rgba(255,255,255,0.7)] bg-[rgba(255,250,243,0.8)] p-4 backdrop-blur-md">
                <p className="text-[0.76rem] font-bold uppercase tracking-[0.22em] text-[color:var(--brand-green-deep)]">How FEZA works</p>
                <p className="mt-2 text-base leading-7 text-[color:var(--foreground)]">
                  The focus stays on clear routines, dignity, and progress that feels meaningful in everyday life.
                </p>
              </div>
            </SupportPhoto>
          </AnimatedSection>

          <AnimatedSection delay={0.08} className="glass-panel rounded-[2.4rem] p-6 sm:p-8 lg:p-10">
            <SectionHeading
              eyebrow="Why Choose Us"
              title="Support should reduce friction, not add more of it"
              description="FEZA is designed to make the experience feel clearer for participants, families, and referrers from the first conversation onward."
            />
            <div className="mt-8 grid gap-4">
              {whyChooseUsItems.map((item) => (
                <div key={item.title} className="grid gap-4 rounded-[1.6rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.5)] p-5 sm:grid-cols-[auto_1fr] sm:items-start">
                  <div className="flex h-12 w-12 items-center justify-center rounded-[1rem] bg-[linear-gradient(135deg,rgba(15,95,82,0.12),rgba(14,108,200,0.12))] text-[color:var(--foreground)]">
                    <Icon name={item.icon} className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-[color:var(--foreground)]">{item.title}</h3>
                    <p className="mt-2 text-base leading-7 text-[color:var(--ink-soft)]">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
              <Link href="/contact#contact-form" className="button-primary">
                Speak With Our Team
              </Link>
              <Link href="/referral" className="button-secondary">
                Refer a Participant
              </Link>
            </div>
          </AnimatedSection>
        </div>
      </section>

      <section className="px-6 py-12 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl rounded-[2.4rem] border border-[rgba(19,38,32,0.12)] bg-[linear-gradient(135deg,rgba(15,95,82,0.96),rgba(14,108,200,0.88))] px-6 py-10 text-[#fff7ee] shadow-[0_28px_70px_rgba(15,95,82,0.18)] sm:px-8 lg:px-10">
          <AnimatedSection>
            <p className="text-[0.78rem] font-bold uppercase tracking-[0.28em] text-[rgba(255,247,238,0.7)]">Testimonials</p>
            <h2 className="mt-4 max-w-4xl font-serif text-5xl leading-[0.98] text-[#fffdf8]">Confidence comes from calm delivery and dependable follow-through</h2>
            <p className="mt-4 max-w-3xl text-lg leading-8 text-[rgba(255,247,238,0.82)]">
              Representative testimonial copy is shown below to demonstrate the layout and tone. Replace with approved FEZA client testimonials before launch.
            </p>
          </AnimatedSection>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {testimonials.map((item, index) => (
              <AnimatedSection key={item.quote} delay={index * 0.08} className="rounded-[1.75rem] border border-[rgba(255,247,238,0.16)] bg-[rgba(255,255,255,0.08)] p-6">
                <div className="flex gap-1 text-[color:var(--brand-gold)]" aria-hidden>
                  <span>•</span>
                  <span>•</span>
                  <span>•</span>
                  <span>•</span>
                  <span>•</span>
                </div>
                <p className="mt-5 font-serif text-3xl leading-snug text-[#fffdf8]">&quot;{item.quote}&quot;</p>
                <div className="mt-6 border-t border-[rgba(255,247,238,0.14)] pt-4">
                  <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[rgba(255,247,238,0.7)]">{item.source}</p>
                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 pb-16 pt-12 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <AnimatedSection className="glass-panel relative rounded-[2.4rem] px-6 py-10 sm:px-8 lg:px-10">
            <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <p className="eyebrow">Contact</p>
                <h2 className="mt-4 font-serif text-4xl leading-tight text-[color:var(--foreground)] sm:text-5xl">Ready to discuss support or make a referral?</h2>
                <p className="mt-4 text-lg leading-8 text-[color:var(--ink-soft)]">
                  Start with a conversation. FEZA can guide you through available support, next steps, and the referral process.
                </p>
              </div>
              <div className="flex flex-col gap-3 text-base text-[color:var(--ink-soft)]">
                {contactDetails.map((detail) => (
                  <div key={detail.label} className="rounded-[1.4rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.48)] px-5 py-4">
                    <p className="text-sm uppercase tracking-[0.18em] text-[color:var(--brand-green-deep)]">{detail.label}</p>
                    {detail.href ? (
                      <a href={detail.href} className="mt-1 inline-block font-medium text-[color:var(--foreground)] transition hover:text-[color:var(--brand-green)]">
                        {detail.value}
                      </a>
                    ) : (
                      <p className="mt-1 font-medium text-[color:var(--foreground)]">{detail.value}</p>
                    )}
                  </div>
                ))}
                <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
                  <Link href="/contact#contact-form" className="button-primary">
                    Request Support
                  </Link>
                  <Link href="/referral" className="button-secondary">
                    Refer a Participant
                  </Link>
                </div>
              </div>
            </div>
          </AnimatedSection>
        </div>
      </section>
    </>
  );
}
