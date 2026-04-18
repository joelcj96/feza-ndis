"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import type { PortalAdminShiftRecord, PortalAdminStaffOption, PortalShiftDecision } from "@/lib/portal-types";

type ShiftFormState = {
  staffEmail: string;
  clientId: string;
  service: string;
  location: string;
  startAt: string;
  endAt: string;
  decision: PortalShiftDecision;
};

function toDateTimeLocalValue(value: string) {
  const parsedDate = new Date(value);
  const adjusted = new Date(parsedDate.getTime() - parsedDate.getTimezoneOffset() * 60000);
  return adjusted.toISOString().slice(0, 16);
}

function buildShiftState(shift: PortalAdminShiftRecord): ShiftFormState {
  return {
    staffEmail: shift.staffEmail,
    clientId: shift.clientId,
    service: shift.service,
    location: shift.location,
    startAt: toDateTimeLocalValue(shift.startAt),
    endAt: toDateTimeLocalValue(shift.endAt),
    decision: shift.decision,
  };
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function PortalAdminShiftManager({
  shifts,
  staffOptions,
  clientOptions,
}: {
  shifts: PortalAdminShiftRecord[];
  staffOptions: PortalAdminStaffOption[];
  clientOptions: Array<{ clientId: string; label: string }>;
}) {
  const router = useRouter();
  const [createState, setCreateState] = useState<ShiftFormState>({
    staffEmail: staffOptions[0]?.email ?? "",
    clientId: clientOptions[0]?.clientId ?? "",
    service: "",
    location: "",
    startAt: "",
    endAt: "",
    decision: "pending",
  });
  const [editStateById, setEditStateById] = useState<Record<string, ShiftFormState>>(
    Object.fromEntries(shifts.map((shift) => [shift.id, buildShiftState(shift)])),
  );
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [createStatus, setCreateStatus] = useState<{ isError: boolean; message: string } | null>(null);
  const [statusById, setStatusById] = useState<Record<string, { isError: boolean; message: string }>>({});

  useEffect(() => {
    setCreateState((current) => ({
      ...current,
      staffEmail: current.staffEmail || staffOptions[0]?.email || "",
      clientId: current.clientId || clientOptions[0]?.clientId || "",
    }));
  }, [clientOptions, staffOptions]);

  useEffect(() => {
    setEditStateById(Object.fromEntries(shifts.map((shift) => [shift.id, buildShiftState(shift)])));
  }, [shifts]);

  async function handleCreate() {
    setBusyKey("create");
    setCreateStatus(null);

    try {
      const response = await fetch("/api/portal/admin/shifts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(createState),
      });
      const payload = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(payload.message ?? "We could not create the shift right now.");
      }

      setCreateState((current) => ({
        ...current,
        service: "",
        location: "",
        startAt: "",
        endAt: "",
        decision: "pending",
      }));
      router.refresh();
    } catch (error) {
      setCreateStatus({
        isError: true,
        message: error instanceof Error ? error.message : "Something went wrong. Please try again.",
      });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleUpdate(shiftId: string) {
    const payload = editStateById[shiftId];

    if (!payload) {
      return;
    }

    setBusyKey(`update:${shiftId}`);
    setStatusById((current) => {
      const next = { ...current };
      delete next[shiftId];
      return next;
    });

    try {
      const response = await fetch(`/api/portal/admin/shifts/${shiftId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const body = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(body.message ?? "We could not update that shift right now.");
      }

      router.refresh();
    } catch (error) {
      setStatusById((current) => ({
        ...current,
        [shiftId]: {
          isError: true,
          message: error instanceof Error ? error.message : "Something went wrong. Please try again.",
        },
      }));
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDelete(shiftId: string) {
    if (typeof window !== "undefined" && !window.confirm("Delete this shift assignment?")) {
      return;
    }

    setBusyKey(`delete:${shiftId}`);
    setStatusById((current) => {
      const next = { ...current };
      delete next[shiftId];
      return next;
    });

    try {
      const response = await fetch(`/api/portal/admin/shifts/${shiftId}`, {
        method: "DELETE",
      });
      const body = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(body.message ?? "We could not delete that shift right now.");
      }

      router.refresh();
    } catch (error) {
      setStatusById((current) => ({
        ...current,
        [shiftId]: {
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
          <p className="eyebrow">Scheduling</p>
          <h2 className="mt-4 font-serif text-4xl text-[color:var(--foreground)]">Assign and manage staff shifts</h2>
        </div>
        <p className="max-w-xl text-base leading-7 text-[color:var(--ink-soft)]">
          The admin controls which staff member is scheduled with which client, and can update or remove assignments at any time.
        </p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void handleCreate();
        }}
        className="mt-8 grid gap-4 rounded-[1.8rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.6)] p-5 lg:grid-cols-2"
      >
        <label className="field-group">
          <span className="field-label">Staff Member</span>
          <select
            required
            value={createState.staffEmail}
            onChange={(event) => setCreateState((current) => ({ ...current, staffEmail: event.target.value }))}
            className="field-input"
          >
            {staffOptions.map((option) => (
              <option key={option.email} value={option.email}>
                {`${option.fullName} • ${option.title} • ${option.email}`}
              </option>
            ))}
          </select>
        </label>

        <label className="field-group">
          <span className="field-label">Client</span>
          <select
            required
            value={createState.clientId}
            onChange={(event) => setCreateState((current) => ({ ...current, clientId: event.target.value }))}
            className="field-input"
          >
            {clientOptions.map((option) => (
              <option key={option.clientId} value={option.clientId}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field-group">
          <span className="field-label">Service</span>
          <input
            required
            type="text"
            value={createState.service}
            onChange={(event) => setCreateState((current) => ({ ...current, service: event.target.value }))}
            className="field-input"
            placeholder="Personal care, transport, community outing"
          />
        </label>

        <label className="field-group">
          <span className="field-label">Location</span>
          <input
            required
            type="text"
            value={createState.location}
            onChange={(event) => setCreateState((current) => ({ ...current, location: event.target.value }))}
            className="field-input"
            placeholder="Client home, clinic, community centre"
          />
        </label>

        <label className="field-group">
          <span className="field-label">Start Time</span>
          <input
            required
            type="datetime-local"
            value={createState.startAt}
            onChange={(event) => setCreateState((current) => ({ ...current, startAt: event.target.value }))}
            className="field-input"
          />
        </label>

        <label className="field-group">
          <span className="field-label">End Time</span>
          <input
            required
            type="datetime-local"
            value={createState.endAt}
            onChange={(event) => setCreateState((current) => ({ ...current, endAt: event.target.value }))}
            className="field-input"
          />
        </label>

        <label className="field-group lg:col-span-2">
          <span className="field-label">Decision State</span>
          <select
            value={createState.decision}
            onChange={(event) => setCreateState((current) => ({ ...current, decision: event.target.value as PortalShiftDecision }))}
            className="field-input"
          >
            <option value="pending">Pending</option>
            <option value="accepted">Accepted</option>
            <option value="rejected">Rejected</option>
          </select>
        </label>

        <div className="flex flex-col gap-3 lg:col-span-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-6 text-[color:var(--ink-soft)]">
            Choose the client and staff member by name here. The client ID stays visible in the option label, but you do not need to type it manually.
          </p>
          <button type="submit" disabled={busyKey === "create"} className="button-primary justify-center disabled:cursor-not-allowed disabled:opacity-70">
            {busyKey === "create" ? "Creating..." : "Create Shift"}
          </button>
        </div>

        {createStatus ? (
          <p className={`text-sm leading-6 lg:col-span-2 ${createStatus.isError ? "text-rose-700" : "text-[color:var(--brand-green)]"}`}>
            {createStatus.message}
          </p>
        ) : null}
      </form>

      <div className="mt-8 grid gap-4">
        {shifts.length > 0 ? (
          shifts.map((shift) => {
            const currentState = editStateById[shift.id] ?? buildShiftState(shift);
            const isUpdating = busyKey === `update:${shift.id}`;
            const isDeleting = busyKey === `delete:${shift.id}`;
            const status = statusById[shift.id];

            return (
              <form
                key={shift.id}
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleUpdate(shift.id);
                }}
                className="rounded-[1.8rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <p className="text-lg font-semibold text-[color:var(--foreground)]">{shift.service}</p>
                    <div className="mt-3 grid gap-2 text-sm text-[color:var(--ink-soft)]">
                      <p>{shift.staffName} • {shift.staffEmail}</p>
                      <p>{shift.clientName} • {shift.clientId} • {shift.participantCode}</p>
                      <p>{formatDateTime(shift.startAt)} to {formatDateTime(shift.endAt)}</p>
                      <p>Notes: {shift.progressNoteCount} • Incidents: {shift.incidentCount} • Decision: {shift.decision}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button type="submit" disabled={isUpdating} className="button-primary justify-center disabled:cursor-not-allowed disabled:opacity-70">
                      {isUpdating ? "Saving..." : "Save Shift"}
                    </button>
                    <button type="button" onClick={() => void handleDelete(shift.id)} disabled={isDeleting} className="button-secondary justify-center text-rose-700 disabled:cursor-not-allowed disabled:opacity-70">
                      {isDeleting ? "Deleting..." : "Delete Shift"}
                    </button>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 lg:grid-cols-2">
                  <label className="field-group">
                    <span className="field-label">Staff Member</span>
                    <select
                      required
                      value={currentState.staffEmail}
                      onChange={(event) =>
                        setEditStateById((current) => ({
                          ...current,
                          [shift.id]: {
                            ...currentState,
                            staffEmail: event.target.value,
                          },
                        }))
                      }
                      className="field-input"
                    >
                      {staffOptions.map((option) => (
                        <option key={option.email} value={option.email}>
                          {`${option.fullName} • ${option.title} • ${option.email}`}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="field-group">
                    <span className="field-label">Client</span>
                    <select
                      required
                      value={currentState.clientId}
                      onChange={(event) =>
                        setEditStateById((current) => ({
                          ...current,
                          [shift.id]: {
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
                  </label>

                  <label className="field-group">
                    <span className="field-label">Service</span>
                    <input
                      required
                      type="text"
                      value={currentState.service}
                      onChange={(event) =>
                        setEditStateById((current) => ({
                          ...current,
                          [shift.id]: {
                            ...currentState,
                            service: event.target.value,
                          },
                        }))
                      }
                      className="field-input"
                    />
                  </label>

                  <label className="field-group">
                    <span className="field-label">Location</span>
                    <input
                      required
                      type="text"
                      value={currentState.location}
                      onChange={(event) =>
                        setEditStateById((current) => ({
                          ...current,
                          [shift.id]: {
                            ...currentState,
                            location: event.target.value,
                          },
                        }))
                      }
                      className="field-input"
                    />
                  </label>

                  <label className="field-group">
                    <span className="field-label">Start Time</span>
                    <input
                      required
                      type="datetime-local"
                      value={currentState.startAt}
                      onChange={(event) =>
                        setEditStateById((current) => ({
                          ...current,
                          [shift.id]: {
                            ...currentState,
                            startAt: event.target.value,
                          },
                        }))
                      }
                      className="field-input"
                    />
                  </label>

                  <label className="field-group">
                    <span className="field-label">End Time</span>
                    <input
                      required
                      type="datetime-local"
                      value={currentState.endAt}
                      onChange={(event) =>
                        setEditStateById((current) => ({
                          ...current,
                          [shift.id]: {
                            ...currentState,
                            endAt: event.target.value,
                          },
                        }))
                      }
                      className="field-input"
                    />
                  </label>

                  <label className="field-group lg:col-span-2">
                    <span className="field-label">Decision State</span>
                    <select
                      value={currentState.decision}
                      onChange={(event) =>
                        setEditStateById((current) => ({
                          ...current,
                          [shift.id]: {
                            ...currentState,
                            decision: event.target.value as PortalShiftDecision,
                          },
                        }))
                      }
                      className="field-input"
                    >
                      <option value="pending">Pending</option>
                      <option value="accepted">Accepted</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </label>
                </div>

                {status ? (
                  <p className={`mt-4 text-sm leading-6 ${status.isError ? "text-rose-700" : "text-[color:var(--brand-green)]"}`}>
                    {status.message}
                  </p>
                ) : null}
              </form>
            );
          })
        ) : (
          <div className="rounded-[1.5rem] border border-dashed border-[rgba(19,38,32,0.18)] bg-[rgba(255,255,255,0.42)] p-5 text-base leading-7 text-[color:var(--ink-soft)]">
            No staff shifts have been assigned yet.
          </div>
        )}
      </div>
    </div>
  );
}