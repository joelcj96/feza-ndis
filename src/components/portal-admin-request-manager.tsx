"use client";

import { Icon } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import type { PortalRequestSummary } from "@/lib/portal-types";

type ReplyDraft = {
  subject: string;
  message: string;
  isOpen: boolean;
};

function formatDate(value: string | undefined) {
  if (!value) {
    return "Not yet";
  }

  return new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatRequestKind(kind: string) {
  switch (kind) {
    case "access-request":
      return "New access";
    case "password-reset":
      return "Password help";
    case "email-recovery":
      return "Email recovery";
    default:
      return "Support";
  }
}

function formatRequestSource(source: string) {
  return source === "portal-user" ? "Portal" : "Public portal";
}

export function PortalAdminRequestManager({
  requests,
  totalCount,
  showClearAll = false,
}: {
  requests: PortalRequestSummary[];
  totalCount?: number;
  showClearAll?: boolean;
}) {
  const router = useRouter();
  const resolvedTotalCount = totalCount ?? requests.length;
  const [replyDrafts, setReplyDrafts] = useState<Record<string, ReplyDraft>>(
    Object.fromEntries(
      requests.map((request) => [
        request.id,
        {
          subject: `Re: ${request.subject}`,
          message: "",
          isOpen: false,
        },
      ]),
    ),
  );
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [statusById, setStatusById] = useState<Record<string, { isError: boolean; message: string }>>({});

  useEffect(() => {
    setReplyDrafts(
      Object.fromEntries(
        requests.map((request) => [
          request.id,
          {
            subject: `Re: ${request.subject}`,
            message: "",
            isOpen: false,
          },
        ]),
      ),
    );
  }, [requests]);

  async function handleReply(requestId: string) {
    const draft = replyDrafts[requestId];

    if (!draft) {
      return;
    }

    setBusyKey(`reply:${requestId}`);
    setStatusById((current) => {
      const next = { ...current };
      delete next[requestId];
      return next;
    });

    try {
      const response = await fetch(`/api/portal/admin/requests/${requestId}/reply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          subject: draft.subject,
          message: draft.message,
        }),
      });
      const payload = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(payload.message ?? "We could not send the reply right now.");
      }

      router.refresh();
    } catch (error) {
      setStatusById((current) => ({
        ...current,
        [requestId]: {
          isError: true,
          message: error instanceof Error ? error.message : "Something went wrong. Please try again.",
        },
      }));
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDelete(requestId: string) {
    if (typeof window !== "undefined" && !window.confirm("Delete this request from the admin inbox?")) {
      return;
    }

    setBusyKey(`delete:${requestId}`);
    setStatusById((current) => {
      const next = { ...current };
      delete next[requestId];
      return next;
    });

    try {
      const response = await fetch(`/api/portal/admin/requests/${requestId}`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(payload.message ?? "We could not delete that request right now.");
      }

      router.refresh();
    } catch (error) {
      setStatusById((current) => ({
        ...current,
        [requestId]: {
          isError: true,
          message: error instanceof Error ? error.message : "Something went wrong. Please try again.",
        },
      }));
    } finally {
      setBusyKey(null);
    }
  }

  async function handleClearAll() {
    if (typeof window !== "undefined" && !window.confirm("Clear every request from the admin inbox? This cannot be undone.")) {
      return;
    }

    setBusyKey("clear-all");

    try {
      const response = await fetch("/api/portal/admin/requests", {
        method: "DELETE",
      });
      const payload = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(payload.message ?? "We could not clear the inbox right now.");
      }

      router.push("/portal/admin/inbox");
      router.refresh();
    } catch (error) {
      setStatusById((current) => ({
        ...current,
        __bulk__: {
          isError: true,
          message: error instanceof Error ? error.message : "Something went wrong. Please try again.",
        },
      }));
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="glass-panel rounded-[2.2rem] p-6 sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Inbox</p>
          <h2 className="mt-4 font-serif text-4xl text-[color:var(--foreground)]">Requests, support messages, and recovery follow-up</h2>
        </div>
        <div className="flex flex-col gap-3 sm:items-end">
          <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(14,108,200,0.18)] bg-[rgba(14,108,200,0.1)] px-4 py-2 text-sm font-semibold text-[color:var(--brand-blue)]">
            <Icon name="bell" className="h-4 w-4" />
            <span>{resolvedTotalCount} item{resolvedTotalCount === 1 ? "" : "s"} in inbox</span>
          </div>
          <p className="max-w-xl text-base leading-7 text-[color:var(--ink-soft)] sm:text-right">
            Reply directly from the dashboard or clear completed items once they have been handled.
          </p>
          {showClearAll ? (
            <button
              type="button"
              onClick={() => void handleClearAll()}
              disabled={busyKey === "clear-all" || resolvedTotalCount === 0}
              className="button-secondary justify-center text-rose-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {busyKey === "clear-all" ? "Clearing..." : "Clear Inbox"}
            </button>
          ) : null}
        </div>
      </div>

      <div className="mt-8 grid gap-4">
        {requests.length > 0 ? (
          requests.map((request) => {
            const draft = replyDrafts[request.id] ?? {
              subject: `Re: ${request.subject}`,
              message: "",
              isOpen: false,
            };
            const isReplying = busyKey === `reply:${request.id}`;
            const isDeleting = busyKey === `delete:${request.id}`;
            const status = statusById[request.id];

            return (
              <article key={request.id} className="rounded-[1.6rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="max-w-3xl">
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="text-lg font-semibold text-[color:var(--foreground)]">{request.subject}</p>
                      <span className="inline-flex rounded-full border border-[rgba(14,108,200,0.18)] bg-[rgba(14,108,200,0.1)] px-3 py-1 text-sm font-semibold text-[color:var(--brand-blue)]">
                        {formatRequestKind(request.kind)}
                      </span>
                      <span className="inline-flex rounded-full border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.8)] px-3 py-1 text-sm font-semibold text-[color:var(--foreground)]">
                        {formatRequestSource(request.source)}
                      </span>
                    </div>
                    <div className="mt-3 grid gap-2 text-sm text-[color:var(--ink-soft)]">
                      <p>{request.fullName} • {request.email}</p>
                      <p>{request.phone ?? "No phone provided"}{request.role ? ` • ${request.role}` : ""}{request.clientId ? ` • ${request.clientId}` : ""}</p>
                      <p>Email delivery: {request.notificationStatus}</p>
                      <p>Last admin reply: {formatDate(request.lastAdminReplyAt)}</p>
                    </div>
                    <p className="mt-4 text-base leading-7 text-[color:var(--ink-soft)]">{request.message}</p>
                  </div>

                  <div className="flex w-full flex-col gap-3 sm:w-auto sm:min-w-[16rem]">
                    <button
                      type="button"
                      onClick={() =>
                        setReplyDrafts((current) => ({
                          ...current,
                          [request.id]: {
                            ...draft,
                            isOpen: !draft.isOpen,
                          },
                        }))
                      }
                      className="button-primary justify-center"
                    >
                      {draft.isOpen ? "Close Reply" : "Reply to User"}
                    </button>
                    <a href={`mailto:${request.email}`} className="button-secondary">
                      Open Email App
                    </a>
                    {request.phone ? (
                      <a href={`tel:${request.phone.replace(/\s+/g, "")}`} className="button-secondary">
                        Call User
                      </a>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => void handleDelete(request.id)}
                      disabled={isDeleting}
                      className="button-secondary justify-center text-rose-700 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {isDeleting ? "Deleting..." : "Delete Request"}
                    </button>
                    <div className="rounded-[1.25rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] px-4 py-3 text-sm leading-6 text-[color:var(--ink-soft)]">
                      Received {formatDate(request.createdAt)}
                    </div>
                  </div>
                </div>

                {draft.isOpen ? (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      void handleReply(request.id);
                    }}
                    className="mt-5 grid gap-4 rounded-[1.4rem] border border-[rgba(19,38,32,0.1)] bg-[rgba(255,255,255,0.7)] p-4"
                  >
                    <label className="field-group">
                      <span className="field-label">Reply Subject</span>
                      <input
                        required
                        type="text"
                        value={draft.subject}
                        onChange={(event) =>
                          setReplyDrafts((current) => ({
                            ...current,
                            [request.id]: {
                              ...draft,
                              subject: event.target.value,
                            },
                          }))
                        }
                        className="field-input"
                      />
                    </label>

                    <label className="field-group">
                      <span className="field-label">Reply Message</span>
                      <textarea
                        required
                        value={draft.message}
                        onChange={(event) =>
                          setReplyDrafts((current) => ({
                            ...current,
                            [request.id]: {
                              ...draft,
                              message: event.target.value,
                            },
                          }))
                        }
                        className="field-input"
                        placeholder="Write the admin response that should be emailed to this user."
                      />
                    </label>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-sm leading-6 text-[color:var(--ink-soft)]">
                        This sends an email from the configured FEZA SMTP mailbox.
                      </p>
                      <button type="submit" disabled={isReplying} className="button-primary justify-center disabled:cursor-not-allowed disabled:opacity-70">
                        {isReplying ? "Sending..." : "Send Reply"}
                      </button>
                    </div>
                  </form>
                ) : null}

                {status ? (
                  <p className={`mt-4 text-sm leading-6 ${status.isError ? "text-rose-700" : "text-[color:var(--brand-green)]"}`}>
                    {status.message}
                  </p>
                ) : null}
              </article>
            );
          })
        ) : (
          <div className="rounded-[1.5rem] border border-dashed border-[rgba(19,38,32,0.18)] bg-[rgba(255,255,255,0.42)] p-5 text-base leading-7 text-[color:var(--ink-soft)]">
            No portal requests have been submitted yet.
          </div>
        )}
      </div>

      {statusById.__bulk__ ? (
        <p className={`mt-4 text-sm leading-6 ${statusById.__bulk__.isError ? "text-rose-700" : "text-[color:var(--brand-green)]"}`}>
          {statusById.__bulk__.message}
        </p>
      ) : null}
    </div>
  );
}