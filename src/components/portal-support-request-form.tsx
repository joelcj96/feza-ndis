"use client";

import { useState } from "react";

type PortalSupportRequestType = "support" | "password-reset" | "email-recovery";

type PortalSupportRequestState = {
  requestType: PortalSupportRequestType;
  subject: string;
  message: string;
  phone: string;
};

const initialState: PortalSupportRequestState = {
  requestType: "support",
  subject: "",
  message: "",
  phone: "",
};

export function PortalSupportRequestForm({
  title = "Send a message to FEZA admin",
  description = "Support, password help, and email recovery requests are sent directly to the FEZA admin team.",
  supportEmail,
  supportPhone,
}: {
  title?: string;
  description?: string;
  supportEmail: string;
  supportPhone: string;
}) {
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
      const response = await fetch("/api/portal/support-requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formState),
      });

      const payload = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(payload.message ?? "We could not send your message right now.");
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
    <div className="glass-panel rounded-[2rem] p-6 sm:p-8">
      <p className="eyebrow">Admin Inbox</p>
      <h2 className="mt-4 font-serif text-3xl text-[color:var(--foreground)]">{title}</h2>
      <p className="mt-4 text-base leading-7 text-[color:var(--ink-soft)]">{description}</p>

      <form onSubmit={handleSubmit} className="mt-6 grid gap-5">
        <label className="field-group">
          <span className="field-label">Request Type</span>
          <select
            value={formState.requestType}
            onChange={(event) =>
              setFormState((current) => ({
                ...current,
                requestType: event.target.value as PortalSupportRequestType,
              }))
            }
            className="field-input"
          >
            <option value="support">General support</option>
            <option value="password-reset">Password help</option>
            <option value="email-recovery">Email recovery</option>
          </select>
        </label>

        <label className="field-group">
          <span className="field-label">Subject</span>
          <input
            required
            type="text"
            value={formState.subject}
            onChange={(event) => setFormState((current) => ({ ...current, subject: event.target.value }))}
            className="field-input"
            placeholder="Short summary for the admin"
          />
        </label>

        <label className="field-group">
          <span className="field-label">Message</span>
          <textarea
            required
            rows={4}
            value={formState.message}
            onChange={(event) => setFormState((current) => ({ ...current, message: event.target.value }))}
            className="field-input resize-none"
            placeholder="Describe what you need help with"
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
            placeholder="Optional callback number"
          />
        </label>

        <div className="rounded-[1.4rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] px-4 py-4 text-sm leading-7 text-[color:var(--ink-soft)]">
          Immediate FEZA contacts: <a href={`mailto:${supportEmail}`} className="font-semibold text-[color:var(--foreground)] underline-offset-4 hover:underline">{supportEmail}</a> and <a href={`tel:${supportPhone.replace(/\s+/g, "")}`} className="font-semibold text-[color:var(--foreground)] underline-offset-4 hover:underline">{supportPhone}</a>.
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <button type="submit" disabled={isSubmitting} className="button-primary justify-center disabled:cursor-not-allowed disabled:opacity-70">
            {isSubmitting ? "Sending..." : "Send To Admin"}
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
    </div>
  );
}