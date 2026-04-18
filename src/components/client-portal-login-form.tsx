"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type LoginFormState = {
  email: string;
  password: string;
};

const initialState: LoginFormState = {
  email: "",
  password: "",
};

export function ClientPortalLoginForm() {
  const router = useRouter();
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
      const response = await fetch("/api/portal/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formState),
      });

      const payload = (await response.json()) as { message?: string; redirectTo?: string };

      if (!response.ok) {
        throw new Error(payload.message ?? "We could not sign you in right now.");
      }

      setStatus(payload.message ?? "Signed in successfully.");
      router.push(payload.redirectTo ?? "/portal");
      router.refresh();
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
        <p className="text-[0.78rem] font-bold uppercase tracking-[0.28em] text-[color:var(--brand-green-deep)]">Portal Sign In</p>
        <h2 className="mt-3 font-serif text-3xl text-[color:var(--foreground)]">Access your secure FEZA portal</h2>
        <p className="mt-3 text-base leading-7 text-[color:var(--ink-soft)]">
          Use the email address and password provided to you by FEZA.
        </p>
      </div>

      <div className="mt-6 grid gap-5">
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
          <span className="field-label">Password</span>
          <input
            required
            type="password"
            autoComplete="current-password"
            minLength={8}
            value={formState.password}
            onChange={(event) => setFormState((current) => ({ ...current, password: event.target.value }))}
            className="field-input"
            placeholder="Enter your password"
          />
        </label>
      </div>

      <div className="mt-6 rounded-[1.4rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] px-4 py-4 text-sm leading-7 text-[color:var(--ink-soft)]">
        Access is configured directly by FEZA. If you need new access, password help, or email recovery, use the request form on this page and the FEZA admin team will receive it.
      </div>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <button type="submit" disabled={isSubmitting} className="button-primary justify-center disabled:cursor-not-allowed disabled:opacity-70">
          {isSubmitting ? "Signing In..." : "Sign In"}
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