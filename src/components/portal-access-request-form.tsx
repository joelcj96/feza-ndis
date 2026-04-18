"use client";

import { useState } from "react";

type PortalAccessRequestType = "access-request" | "password-reset" | "email-recovery";

type PortalAccessRequestState = {
  fullName: string;
  email: string;
  phone: string;
  requestType: PortalAccessRequestType;
  message: string;
  companyWebsite: string;
};

const initialState: PortalAccessRequestState = {
  fullName: "",
  email: "",
  phone: "",
  requestType: "access-request",
  message: "",
  companyWebsite: "",
};

export function PortalAccessRequestForm() {
  const [formState, setFormState] = useState(initialState);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setStatus(null);
    setIsError(false);

    try {
      const response = await fetch("/api/portal/access-requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formState),
      });

      const payload = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(payload.message ?? "We could not send your request right now.");
      }

      setStatus(payload.message ?? "Your request has been sent.");
      setFormState(initialState);
    } catch (error) {
      setIsError(true);
      setStatus(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="glass-panel rounded-[2.25rem] p-6 sm:p-8">
      <div className="border-b border-[rgba(19,38,32,0.12)] pb-5">
        <p className="text-[0.78rem] font-bold uppercase tracking-[0.28em] text-[color:var(--brand-green-deep)]">Access Or Recovery</p>
        <h2 className="mt-3 font-serif text-3xl text-[color:var(--foreground)]">Request portal help</h2>
        <p className="mt-3 text-base leading-7 text-[color:var(--ink-soft)]">
          FEZA admins receive these requests directly so they can help with new access, forgotten passwords, or forgotten email details.
        </p>
      </div>

      <div className="mt-6 grid gap-5">
        <label className="field-group">
          <span className="field-label">Full Name</span>
          <input
            required
            type="text"
            value={formState.fullName}
            onChange={(event) => setFormState((current) => ({ ...current, fullName: event.target.value }))}
            className="field-input"
            placeholder="Your full name"
          />
        </label>

        <label className="field-group">
          <span className="field-label">Email Address</span>
          <input
            required
            type="email"
            autoComplete="email"
            value={formState.email}
            onChange={(event) => setFormState((current) => ({ ...current, email: event.target.value }))}
            className="field-input"
            placeholder="your@email.com"
          />
        </label>

        <label className="field-group">
          <span className="field-label">Phone Number</span>
          <input
            type="tel"
            autoComplete="tel"
            value={formState.phone}
            onChange={(event) => setFormState((current) => ({ ...current, phone: event.target.value }))}
            className="field-input"
            placeholder="Best number for FEZA to call"
          />
        </label>

        <label className="field-group">
          <span className="field-label">Request Type</span>
          <select
            value={formState.requestType}
            onChange={(event) =>
              setFormState((current) => ({
                ...current,
                requestType: event.target.value as PortalAccessRequestType,
              }))
            }
            className="field-input"
          >
            <option value="access-request">New portal access</option>
            <option value="password-reset">Forgot password</option>
            <option value="email-recovery">Forgot email address</option>
          </select>
        </label>

        <label className="field-group">
          <span className="field-label">Message</span>
          <textarea
            required
            rows={4}
            value={formState.message}
            onChange={(event) => setFormState((current) => ({ ...current, message: event.target.value }))}
            className="field-input resize-none"
            placeholder="Tell FEZA what you need help with"
          />
        </label>

        <label className="hidden" aria-hidden="true">
          <span>Company Website</span>
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={formState.companyWebsite}
            onChange={(event) => setFormState((current) => ({ ...current, companyWebsite: event.target.value }))}
          />
        </label>
      </div>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <button type="submit" disabled={isSubmitting} className="button-primary justify-center disabled:cursor-not-allowed disabled:opacity-70">
          {isSubmitting ? "Sending..." : "Send Request"}
        </button>
        <p
          aria-live="polite"
          className={`min-h-6 w-full text-sm leading-6 sm:max-w-sm sm:text-right ${
            isError ? "text-rose-700" : "text-[color:var(--brand-green)]"
          }`}
        >
          {status}
        </p>
      </div>
    </form>
  );
}