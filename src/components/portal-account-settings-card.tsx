"use client";

import { useState } from "react";

type AccountSettingsState = {
  currentPassword: string;
  newEmail: string;
  newPassword: string;
  confirmPassword: string;
};

const initialState: AccountSettingsState = {
  currentPassword: "",
  newEmail: "",
  newPassword: "",
  confirmPassword: "",
};

export function PortalAccountSettingsCard({
  currentEmail,
  title = "Update portal login details",
  description = "Staff and clients can update the email and password they use to sign in.",
}: {
  currentEmail: string;
  title?: string;
  description?: string;
}) {
  const [formState, setFormState] = useState(initialState);
  const [displayEmail, setDisplayEmail] = useState(currentEmail);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (formState.newPassword && formState.newPassword !== formState.confirmPassword) {
      setIsError(true);
      setStatus("The new password confirmation does not match.");
      return;
    }

    setIsSubmitting(true);
    setStatus(null);
    setIsError(false);

    try {
      const response = await fetch("/api/portal/account/credentials", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          currentPassword: formState.currentPassword,
          newEmail: formState.newEmail,
          newPassword: formState.newPassword,
        }),
      });

      const payload = (await response.json()) as { message?: string; email?: string };

      if (!response.ok) {
        throw new Error(payload.message ?? "We could not update your portal details right now.");
      }

      if (payload.email) {
        setDisplayEmail(payload.email);
      }

      setStatus(payload.message ?? "Your portal details were updated.");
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
      <p className="eyebrow">Account Settings</p>
      <h2 className="mt-4 font-serif text-3xl text-[color:var(--foreground)]">{title}</h2>
      <p className="mt-4 text-base leading-7 text-[color:var(--ink-soft)]">{description}</p>

      <div className="mt-6 rounded-[1.4rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] px-4 py-4 text-sm leading-7 text-[color:var(--ink-soft)]">
        Current portal email: <span className="font-semibold text-[color:var(--foreground)]">{displayEmail}</span>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 grid gap-5">
        <label className="field-group">
          <span className="field-label">Current Password</span>
          <input
            required
            type="password"
            autoComplete="current-password"
            value={formState.currentPassword}
            onChange={(event) => setFormState((current) => ({ ...current, currentPassword: event.target.value }))}
            className="field-input"
            placeholder="Enter your current password"
          />
        </label>

        <label className="field-group">
          <span className="field-label">New Email Address</span>
          <input
            type="email"
            autoComplete="email"
            value={formState.newEmail}
            onChange={(event) => setFormState((current) => ({ ...current, newEmail: event.target.value }))}
            className="field-input"
            placeholder={displayEmail}
          />
        </label>

        <label className="field-group">
          <span className="field-label">New Password</span>
          <input
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={formState.newPassword}
            onChange={(event) => setFormState((current) => ({ ...current, newPassword: event.target.value }))}
            className="field-input"
            placeholder="Create a new password"
          />
        </label>

        <label className="field-group">
          <span className="field-label">Confirm New Password</span>
          <input
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={formState.confirmPassword}
            onChange={(event) => setFormState((current) => ({ ...current, confirmPassword: event.target.value }))}
            className="field-input"
            placeholder="Repeat the new password"
          />
        </label>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <button type="submit" disabled={isSubmitting} className="button-primary justify-center disabled:cursor-not-allowed disabled:opacity-70">
            {isSubmitting ? "Saving..." : "Save Login Details"}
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