"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type AdminAccountRole = "client" | "staff";

type AdminAccountFormState = {
  fullName: string;
  email: string;
  password: string;
  role: AdminAccountRole;
  clientId: string;
};

function buildInitialState(role: AdminAccountRole, defaultClientId: string): AdminAccountFormState {
  return {
    fullName: "",
    email: "",
    password: "",
    role,
    clientId: role === "client" ? defaultClientId : "",
  };
}

export function PortalAdminAccountForm({
  clientOptions,
}: {
  clientOptions: Array<{ clientId: string; label: string }>;
}) {
  const router = useRouter();
  const defaultClientId = clientOptions[0]?.clientId ?? "";
  const [formState, setFormState] = useState<AdminAccountFormState>(() => buildInitialState("client", defaultClientId));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setStatus(null);
    setIsError(false);

    try {
      const response = await fetch("/api/portal/admin/accounts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formState),
      });

      const payload = (await response.json()) as {
        message?: string;
        email?: string;
        role?: string;
        clientId?: string;
      };

      if (!response.ok) {
        throw new Error(payload.message ?? "We could not create the portal login right now.");
      }

      setStatus(
        payload.message
          ? `${payload.message} ${payload.role === "client" ? "Client" : "Staff"} login ${payload.email ?? ""} linked to ${payload.clientId ?? ""}.`.trim()
          : "Portal login created successfully.",
      );
      setFormState((current) => buildInitialState(current.role, defaultClientId));
      router.refresh();
    } catch (error) {
      setIsError(true);
      setStatus(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="glass-panel rounded-[2.4rem] p-6 sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Account Provisioning</p>
          <h2 className="mt-4 font-serif text-4xl text-[color:var(--foreground)]">Create client and staff logins</h2>
        </div>
        <p className="max-w-xl text-base leading-7 text-[color:var(--ink-soft)]">
          Create secure portal logins for clients and staff directly from the admin dashboard. Client accounts must be linked to an existing client ID.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 grid gap-5 lg:grid-cols-2">
        <label className="field-group lg:col-span-1">
          <span className="field-label">Full Name</span>
          <input
            required
            type="text"
            value={formState.fullName}
            onChange={(event) => setFormState((current) => ({ ...current, fullName: event.target.value }))}
            className="field-input"
            placeholder="Participant or staff member name"
          />
        </label>

        <label className="field-group lg:col-span-1">
          <span className="field-label">Email Address</span>
          <input
            required
            type="email"
            autoComplete="email"
            value={formState.email}
            onChange={(event) => setFormState((current) => ({ ...current, email: event.target.value }))}
            className="field-input"
            placeholder="login@email.com"
          />
        </label>

        <label className="field-group lg:col-span-1">
          <span className="field-label">Temporary Password</span>
          <input
            required
            type="text"
            minLength={8}
            value={formState.password}
            onChange={(event) => setFormState((current) => ({ ...current, password: event.target.value }))}
            className="field-input"
            placeholder="Temporary password to share securely"
          />
        </label>

        <label className="field-group lg:col-span-1">
          <span className="field-label">Role</span>
          <select
            value={formState.role}
            onChange={(event) =>
              setFormState((current) => {
                const nextRole = event.target.value as AdminAccountRole;

                return {
                  ...current,
                  role: nextRole,
                  clientId: nextRole === "client" ? current.clientId || defaultClientId : "",
                };
              })
            }
            className="field-input"
          >
            <option value="client">Client</option>
            <option value="staff">Staff</option>
          </select>
        </label>

        {formState.role === "client" ? (
          <label className="field-group lg:col-span-2">
            <span className="field-label">Client</span>
            <select
              required
              value={formState.clientId}
              onChange={(event) => setFormState((current) => ({ ...current, clientId: event.target.value }))}
              className="field-input"
            >
              {clientOptions.map((option) => (
                <option key={option.clientId} value={option.clientId}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label className="field-group lg:col-span-2">
            <span className="field-label">Staff ID</span>
            <input
              type="text"
              value={formState.clientId}
              onChange={(event) => setFormState((current) => ({ ...current, clientId: event.target.value }))}
              className="field-input"
              placeholder="Optional. Leave blank to auto-generate for staff"
            />
          </label>
        )}

        <div className="rounded-[1.4rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] px-4 py-4 text-sm leading-7 text-[color:var(--ink-soft)] lg:col-span-2">
          Client logins now use a name-based selector with the client ID shown beside each option. Staff logins can leave the staff ID blank and one will be generated automatically.
        </div>

        <div className="flex flex-col gap-4 lg:col-span-2 sm:flex-row sm:items-end sm:justify-between">
          <button type="submit" disabled={isSubmitting} className="button-primary justify-center disabled:cursor-not-allowed disabled:opacity-70">
            {isSubmitting ? "Creating..." : "Create Portal Login"}
          </button>
          <p
            aria-live="polite"
            className={`min-h-6 w-full text-sm leading-6 sm:max-w-xl sm:text-right ${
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