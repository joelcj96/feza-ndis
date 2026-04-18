type SectionHeadingProps = {
  eyebrow: string;
  title: string;
  description: string;
  align?: "left" | "center";
};

export function SectionHeading({ eyebrow, title, description, align = "left" }: SectionHeadingProps) {
  const alignment = align === "center" ? "mx-auto text-center" : "text-left";

  return (
    <div className={`max-w-3xl ${alignment}`}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-4 font-serif text-4xl leading-[0.98] text-[color:var(--foreground)] sm:text-5xl">{title}</h2>
      <p className="mt-4 text-lg leading-8 text-[color:var(--ink-soft)]">{description}</p>
    </div>
  );
}