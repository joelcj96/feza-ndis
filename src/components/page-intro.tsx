import type { ReactNode } from "react";

type PageIntroProps = {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
};

export function PageIntro({ eyebrow, title, description, actions }: PageIntroProps) {
  return (
    <section className="relative overflow-hidden px-6 pb-8 pt-24 sm:px-8 sm:pt-28 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <div className="glass-panel rounded-[2.2rem] px-6 py-10 sm:px-10 sm:py-14 lg:px-14">
          <div className="max-w-4xl">
            <p className="eyebrow">{eyebrow}</p>
            <h1 className="mt-5 max-w-[14ch] font-serif text-4xl leading-[0.98] text-[color:var(--foreground)] sm:text-5xl lg:text-6xl">{title}</h1>
            <p className="mt-6 max-w-3xl text-lg leading-8 text-[color:var(--ink-soft)] sm:text-xl">{description}</p>
            {actions ? <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">{actions}</div> : null}
            <div className="mt-8 flex flex-wrap gap-3 text-sm text-[color:var(--ink-soft)]">
              <span className="rounded-full border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.58)] px-4 py-2">7+ years experience</span>
              <span className="rounded-full border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.58)] px-4 py-2">Melbourne based support</span>
              <span className="rounded-full border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.58)] px-4 py-2">Clear communication</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}