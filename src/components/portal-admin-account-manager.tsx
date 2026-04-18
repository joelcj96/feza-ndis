"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { PortalManagedAccountSummary } from "@/lib/portal-types";

type AccountFormState = {
  fullName: string;
  email: string;
  clientId: string;
  newPassword: string;
};

function buildInitialState(account: PortalManagedAccountSummary): AccountFormState {
  return {
    fullName: account.fullName,
    email: account.email,
    clientId: account.clientId,
    newPassword: "",
  };
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function PortalAdminAccountManager({
  accounts,
  clientOptions,
}: {
  accounts: PortalManagedAccountSummary[];
  clientOptions: Array<{ clientId: string; label: string }>;
}) {
  const router = useRouter();
  const [formState, setFormState] = useState<Record<string, AccountFormState>>(
    Object.fromEntries(accounts.map((account) => [account.id, buildInitialState(account)])),
  );
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [statusById, setStatusById] = useState<Record<string, { isError: boolean; message: string }>>({});

  async function handleSubmit(accountId: string) {
    const currentState = formState[accountId];

    if (!currentState) {
      return;
    }

    setSubmittingId(accountId);
    setStatusById((current) => {
      const next = { ...current };
      delete next[accountId];
      return next;
    });

    try {
      const response = await fetch(`/api/portal/admin/accounts/${accountId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(currentState),
      });

      const payload = (await response.json()) as { message?: string; email?: string; fullName?: string; clientId?: string };

      if (!response.ok) {
        throw new Error(payload.message ?? "We could not update that portal account right now.");
      }

      setFormState((current) => ({
        ...current,
        [accountId]: {
          fullName: payload.fullName ?? currentState.fullName,
          email: payload.email ?? currentState.email,
          clientId: payload.clientId ?? currentState.clientId,
          newPassword: "",
        },
      }));
      setStatusById((current) => ({
        ...current,
        [accountId]: {
          isError: false,
          message: payload.message ?? "Portal account updated successfully.",
        },
      }));
      router.refresh();
    } catch (error) {
      setStatusById((current) => ({
        ...current,
        [accountId]: {
          isError: true,
          message: error instanceof Error ? error.message : "Something went wrong. Please try again.",
        },
      }));
    } finally {
      setSubmittingId(null);
    }
  }

  return (
    <div className="glass-panel rounded-[2.4rem] p-6 sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Account Recovery</p>
          <h2 className="mt-4 font-serif text-4xl text-[color:var(--foreground)]">Edit portal logins and reset passwords</h2>
        </div>
        <p className="max-w-xl text-base leading-7 text-[color:var(--ink-soft)]">
          Use this section when a staff member or client forgets their email or password. Update the login details here, then share the corrected email or temporary password securely.
        </p>
      </div>

      <div className="mt-8 grid gap-4">
        {accounts.length > 0 ? (
          accounts.map((account) => {
            const currentState = formState[account.id] ?? buildInitialState(account);
            const status = statusById[account.id];
            const isSubmitting = submittingId === account.id;

            return (
              <form
                key={account.id}
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleSubmit(account.id);
                }}
                className="rounded-[1.8rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="text-lg font-semibold text-[color:var(--foreground)]">{currentState.fullName}</p>
                      <span className="inline-flex rounded-full border border-[rgba(14,108,200,0.18)] bg-[rgba(14,108,200,0.1)] px-3 py-1 text-sm font-semibold capitalize text-[color:var(--brand-blue)]">
                        {account.role}
                      </span>
                    </div>
                    <div className="mt-3 grid gap-2 text-sm text-[color:var(--ink-soft)]">
                      <p>Created {formatDate(account.createdAt)}</p>
                      <p>Last login: {account.lastLoginAt ? formatDate(account.lastLoginAt) : "Never recorded"}</p>
                    </div>
                  </div>
                  <button type="submit" disabled={isSubmitting} className="button-primary justify-center disabled:cursor-not-allowed disabled:opacity-70">
                    {isSubmitting ? "Saving..." : "Save Changes"}
                  </button>
                </div>

                <div className="mt-5 grid gap-4 lg:grid-cols-2">
                  <label className="field-group">
                    <span className="field-label">Full Name</span>
                    <input
                      required
                      type="text"
                      value={currentState.fullName}
                      onChange={(event) =>
                        setFormState((current) => ({
                          ...current,
                          [account.id]: {
                            ...currentState,
                            fullName: event.target.value,
                          },
                        }))
                      }
                      className="field-input"
                    />
                  </label>

                  <label className="field-group">
                    <span className="field-label">Email Address</span>
                    <input
                      required
                      type="email"
                      value={currentState.email}
                      onChange={(event) =>
                        setFormState((current) => ({
                          ...current,
                          [account.id]: {
                            ...currentState,
                            email: event.target.value,
                          },
                        }))
                      }
                      className="field-input"
                    />
                  </label>

                  <label className="field-group">
                    <span className="field-label">{account.role === "client" ? "Client" : "Staff ID"}</span>
                    {account.role === "client" ? (
                      <select
                        required
                        value={currentState.clientId}
                        onChange={(event) =>
                          setFormState((current) => ({
                            ...current,
                            [account.id]: {
                              ...currentState,
                              clientId: event.target.value,
                            },
                          }))
                        }
                        className="field-input"
                      >
                        {clientOptions.map((option) => (
                          <option key={option.clientId} value={option.clientId}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        required
                        type="text"
                        value={currentState.clientId}
                        onChange={(event) =>
                          setFormState((current) => ({
                            ...current,
                            [account.id]: {
                              ...currentState,
                              clientId: event.target.value,
                            },
                          }))
                        }
                        className="field-input"
                      />
                    )}
                  </label>

                  <label className="field-group">
                    <span className="field-label">Temporary Password</span>
                    <input
                      type="text"
                      minLength={8}
                      value={currentState.newPassword}
                      onChange={(event) =>
                        setFormState((current) => ({
                          ...current,
                          [account.id]: {
                            ...currentState,
                            newPassword: event.target.value,
                          },
                        }))
                      }
                      className="field-input"
                      placeholder="Leave blank to keep the current password"
                    />
                  </label>
                </div>

                <p className="mt-4 text-sm leading-6 text-[color:var(--ink-soft)]">
                  {account.role === "client"
                    ? "Update the linked client by name, adjust the email, or enter a temporary password if they need a manual reset."
                    : "Update the email or staff ID, or enter a temporary password if they need a manual reset."}
                </p>

                {status ? (
                  <p
                    aria-live="polite"
                    className={`mt-3 text-sm leading-6 ${status.isError ? "text-rose-700" : "text-[color:var(--brand-green)]"}`}
                  >
                    {status.message}
                  </p>
                ) : null}
              </form>
            );
          })
        ) : (
          <div className="rounded-[1.5rem] border border-dashed border-[rgba(19,38,32,0.18)] bg-[rgba(255,255,255,0.42)] p-5 text-base leading-7 text-[color:var(--ink-soft)]">
            No client or staff portal accounts are available yet.
          </div>
        )}
      </div>
    </div>
  );
}