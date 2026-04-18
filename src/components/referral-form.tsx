"use client";

import { useState } from "react";

type ReferralFormState = {
  participantName: string;
  ndisNumber: string;
  requiredServices: string;
  contactDetails: string;
  companyWebsite: string;
};

const initialState: ReferralFormState = {
  participantName: "",
  ndisNumber: "",
  requiredServices: "",
  contactDetails: "",
  companyWebsite: "",
};

export function ReferralForm() {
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
      const response = await fetch("/api/referral", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formState),
      });

      const payload = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(payload.message ?? "Unable to submit the referral right now.");
      }

      setStatus(payload.message ?? "Referral submitted.");
      setFormState(initialState);
    } catch (error) {
      setIsError(true);
      setStatus(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="glass-panel relative rounded-[2.25rem] p-6 sm:p-8">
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
        <p className="text-[0.78rem] font-bold uppercase tracking-[0.28em] text-[color:var(--brand-green-deep)]">Participant Referral</p>
        <h2 className="mt-3 font-serif text-3xl text-[color:var(--foreground)]">Send FEZA a clear referral brief</h2>
        <p className="mt-3 text-base leading-7 text-[color:var(--ink-soft)]">
          Include the participant details, requested support, and who FEZA should contact first.
        </p>
      </div>

      <div className="mt-6 grid gap-5">
        <label className="field-group">
          <span className="field-label">Participant Name</span>
          <input
            required
            type="text"
            value={formState.participantName}
            onChange={(event) => setFormState((current) => ({ ...current, participantName: event.target.value }))}
            className="field-input"
            placeholder="Participant full name"
          />
        </label>

        <label className="field-group">
          <span className="field-label">NDIS Number</span>
          <input
            required
            type="text"
            value={formState.ndisNumber}
            onChange={(event) => setFormState((current) => ({ ...current, ndisNumber: event.target.value }))}
            className="field-input"
            placeholder="NDIS participant number"
          />
        </label>

        <label className="field-group">
          <span className="field-label">Required Services</span>
          <textarea
            required
            rows={5}
            value={formState.requiredServices}
            onChange={(event) => setFormState((current) => ({ ...current, requiredServices: event.target.value }))}
            className="field-input resize-none"
            placeholder="Describe the support being requested"
          />
        </label>

        <label className="field-group">
          <span className="field-label">Contact Details</span>
          <textarea
            required
            rows={4}
            value={formState.contactDetails}
            onChange={(event) => setFormState((current) => ({ ...current, contactDetails: event.target.value }))}
            className="field-input resize-none"
            placeholder="Referrer or family contact details"
          />
        </label>
      </div>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <button type="submit" disabled={isSubmitting} className="button-primary justify-center disabled:cursor-not-allowed disabled:opacity-70">
          {isSubmitting ? "Submitting..." : "Submit Referral"}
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