"use client";

import { useState } from "react";

type ContactFormState = {
  fullName: string;
  email: string;
  phone: string;
  message: string;
  companyWebsite: string;
};

const initialState: ContactFormState = {
  fullName: "",
  email: "",
  phone: "",
  message: "",
  companyWebsite: "",
};

export function ContactForm() {
  const [formState, setFormState] = useState(initialState);
  const [status, setStatus] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isError, setIsError] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setStatus(null);
    setIsError(false);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formState),
      });

      const payload = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(payload.message ?? "Unable to send your message right now.");
      }

      setStatus(payload.message ?? "Your message has been sent.");
      setFormState(initialState);
    } catch (error) {
      setIsError(true);
      setStatus(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form id="contact-form" onSubmit={handleSubmit} className="glass-panel relative rounded-[2.25rem] p-6 sm:p-8">
      <div aria-hidden="true" className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
        <label>
          Company Website
          <input
            tabIndex={-1}
            autoComplete="off"
            type="text"
            name="companyWebsite"
            value={formState.companyWebsite}
            onChange={(event) =>
              setFormState((current) => ({ ...current, companyWebsite: event.target.value }))
            }
          />
        </label>
      </div>

      <div className="border-b border-[rgba(19,38,32,0.12)] pb-5">
        <p className="text-[0.78rem] font-bold uppercase tracking-[0.28em] text-[color:var(--brand-green-deep)]">Support Enquiry</p>
        <h2 className="mt-3 font-serif text-3xl text-[color:var(--foreground)]">Tell FEZA what support is needed</h2>
        <p className="mt-3 text-base leading-7 text-[color:var(--ink-soft)]">
          Share the basics and the team will respond with practical next steps.
        </p>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <label className="field-group">
          <span className="field-label">Full Name</span>
          <input
            required
            type="text"
            value={formState.fullName}
            onChange={(event) => setFormState((current) => ({ ...current, fullName: event.target.value }))}
            className="field-input"
            placeholder="Your name"
          />
        </label>

        <label className="field-group">
          <span className="field-label">Email Address</span>
          <input
            required
            type="email"
            value={formState.email}
            onChange={(event) => setFormState((current) => ({ ...current, email: event.target.value }))}
            className="field-input"
            placeholder="name@example.com"
          />
        </label>

        <label className="field-group">
          <span className="field-label">Phone Number</span>
          <input
            required
            type="tel"
            value={formState.phone}
            onChange={(event) => setFormState((current) => ({ ...current, phone: event.target.value }))}
            className="field-input"
            placeholder="Best contact number"
          />
        </label>

        <div className="field-group rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[linear-gradient(135deg,rgba(15,95,82,0.08),rgba(14,108,200,0.06))] px-5 py-4 text-sm leading-7 text-[color:var(--ink-soft)]">
          We respond with clear next steps and can guide participants, families, and referrers through the support request process.
        </div>

        <label className="field-group sm:col-span-2">
          <span className="field-label">How can we help?</span>
          <textarea
            required
            rows={6}
            value={formState.message}
            onChange={(event) => setFormState((current) => ({ ...current, message: event.target.value }))}
            className="field-input resize-none"
            placeholder="Tell us about the support you need"
          />
        </label>
      </div>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <button type="submit" disabled={isSubmitting} className="button-primary justify-center disabled:cursor-not-allowed disabled:opacity-70">
          {isSubmitting ? "Sending..." : "Send Enquiry"}
        </button>
        <p
          aria-live="polite"
          className={`min-h-6 w-full text-sm leading-6 sm:max-w-xs sm:text-right ${
            isError ? "text-rose-700" : "text-[color:var(--brand-green)]"
          }`}
        >
          {status}
        </p>
      </div>
    </form>
  );
}