"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import type { PortalAdminBookingRecord, PortalBookingStatus } from "@/lib/portal-types";

type BookingFormState = {
  clientId: string;
  service: string;
  location: string;
  startAt: string;
  endAt: string;
  status: PortalBookingStatus;
  notes: string;
};

function toDateTimeLocalValue(value: string) {
  const parsedDate = new Date(value);
  const adjusted = new Date(parsedDate.getTime() - parsedDate.getTimezoneOffset() * 60000);
  return adjusted.toISOString().slice(0, 16);
}

function buildBookingState(booking: PortalAdminBookingRecord): BookingFormState {
  return {
    clientId: booking.clientId,
    service: booking.service,
    location: booking.location,
    startAt: toDateTimeLocalValue(booking.startAt),
    endAt: toDateTimeLocalValue(booking.endAt),
    status: booking.status,
    notes: booking.notes ?? "",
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

export function PortalAdminBookingManager({
  bookings,
  clientOptions,
}: {
  bookings: PortalAdminBookingRecord[];
  clientOptions: Array<{ clientId: string; label: string }>;
}) {
  const router = useRouter();
  const [createState, setCreateState] = useState<BookingFormState>({
    clientId: clientOptions[0]?.clientId ?? "",
    service: "",
    location: "",
    startAt: "",
    endAt: "",
    status: "scheduled",
    notes: "",
  });
  const [editStateById, setEditStateById] = useState<Record<string, BookingFormState>>(
    Object.fromEntries(bookings.map((booking) => [booking.id, buildBookingState(booking)])),
  );
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [createStatus, setCreateStatus] = useState<{ isError: boolean; message: string } | null>(null);
  const [statusById, setStatusById] = useState<Record<string, { isError: boolean; message: string }>>({});

  useEffect(() => {
    setEditStateById(Object.fromEntries(bookings.map((booking) => [booking.id, buildBookingState(booking)])));
  }, [bookings]);

  async function handleCreate() {
    setBusyKey("create-booking");
    setCreateStatus(null);

    try {
      const response = await fetch(`/api/portal/admin/clients/${createState.clientId}/bookings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          service: createState.service,
          location: createState.location,
          startAt: createState.startAt,
          endAt: createState.endAt,
          status: createState.status,
          notes: createState.notes,
        }),
      });
      const payload = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(payload.message ?? "We could not create that booking right now.");
      }

      setCreateState((current) => ({
        ...current,
        service: "",
        location: "",
        startAt: "",
        endAt: "",
        status: "scheduled",
        notes: "",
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

  async function handleUpdate(bookingId: string) {
    const payload = editStateById[bookingId];

    if (!payload) {
      return;
    }

    setBusyKey(`update-booking:${bookingId}`);
    setStatusById((current) => {
      const next = { ...current };
      delete next[bookingId];
      return next;
    });

    try {
      const response = await fetch(`/api/portal/admin/clients/${payload.clientId}/bookings/${bookingId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          service: payload.service,
          location: payload.location,
          startAt: payload.startAt,
          endAt: payload.endAt,
          status: payload.status,
          notes: payload.notes,
        }),
      });
      const body = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(body.message ?? "We could not update that booking right now.");
      }

      router.refresh();
    } catch (error) {
      setStatusById((current) => ({
        ...current,
        [bookingId]: {
          isError: true,
          message: error instanceof Error ? error.message : "Something went wrong. Please try again.",
        },
      }));
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDelete(booking: PortalAdminBookingRecord) {
    if (typeof window !== "undefined" && !window.confirm("Delete this client booking?")) {
      return;
    }

    setBusyKey(`delete-booking:${booking.id}`);
    setStatusById((current) => {
      const next = { ...current };
      delete next[booking.id];
      return next;
    });

    try {
      const response = await fetch(`/api/portal/admin/clients/${booking.clientId}/bookings/${booking.id}`, {
        method: "DELETE",
      });
      const body = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(body.message ?? "We could not delete that booking right now.");
      }

      router.refresh();
    } catch (error) {
      setStatusById((current) => ({
        ...current,
        [booking.id]: {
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
          <p className="eyebrow">Bookings</p>
          <h2 className="mt-4 font-serif text-4xl text-[color:var(--foreground)]">Manage client bookings</h2>
        </div>
        <p className="max-w-xl text-base leading-7 text-[color:var(--ink-soft)]">
          Create, update, or remove the bookings that appear in the client portal.
        </p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void handleCreate();
        }}
        className="mt-8 grid gap-4 rounded-[1.8rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.6)] p-5 lg:grid-cols-2"
      >
        <label className="field-group lg:col-span-2">
          <span className="field-label">Client</span>
          <select
            value={createState.clientId}
            onChange={(event) => setCreateState((current) => ({ ...current, clientId: event.target.value }))}
            className="field-input"
          >
            {clientOptions.map((option) => (
              <option key={option.clientId} value={option.clientId}>{option.label}</option>
            ))}
          </select>
        </label>

        <label className="field-group">
          <span className="field-label">Service</span>
          <input required type="text" value={createState.service} onChange={(event) => setCreateState((current) => ({ ...current, service: event.target.value }))} className="field-input" />
        </label>
        <label className="field-group">
          <span className="field-label">Location</span>
          <input required type="text" value={createState.location} onChange={(event) => setCreateState((current) => ({ ...current, location: event.target.value }))} className="field-input" />
        </label>
        <label className="field-group">
          <span className="field-label">Start Time</span>
          <input required type="datetime-local" value={createState.startAt} onChange={(event) => setCreateState((current) => ({ ...current, startAt: event.target.value }))} className="field-input" />
        </label>
        <label className="field-group">
          <span className="field-label">End Time</span>
          <input required type="datetime-local" value={createState.endAt} onChange={(event) => setCreateState((current) => ({ ...current, endAt: event.target.value }))} className="field-input" />
        </label>
        <label className="field-group lg:col-span-2">
          <span className="field-label">Status</span>
          <select value={createState.status} onChange={(event) => setCreateState((current) => ({ ...current, status: event.target.value as PortalBookingStatus }))} className="field-input">
            <option value="scheduled">Scheduled</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
          </select>
        </label>
        <label className="field-group lg:col-span-2">
          <span className="field-label">Notes</span>
          <textarea value={createState.notes} onChange={(event) => setCreateState((current) => ({ ...current, notes: event.target.value }))} className="field-input" placeholder="Optional booking notes shown in the client portal." />
        </label>
        <div className="flex flex-col gap-3 lg:col-span-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-6 text-[color:var(--ink-soft)]">Choose the client by name. The client ID stays available in the option label, but you no longer need to type it manually.</p>
          <button type="submit" disabled={busyKey === "create-booking"} className="button-primary justify-center disabled:cursor-not-allowed disabled:opacity-70">
            {busyKey === "create-booking" ? "Creating..." : "Create Booking"}
          </button>
        </div>
        {createStatus ? <p className={`text-sm leading-6 lg:col-span-2 ${createStatus.isError ? "text-rose-700" : "text-[color:var(--brand-green)]"}`}>{createStatus.message}</p> : null}
      </form>

      <div className="mt-8 grid gap-4">
        {bookings.length > 0 ? (
          bookings.map((booking) => {
            const state = editStateById[booking.id] ?? buildBookingState(booking);
            const status = statusById[booking.id];
            const isUpdating = busyKey === `update-booking:${booking.id}`;
            const isDeleting = busyKey === `delete-booking:${booking.id}`;

            return (
              <form
                key={booking.id}
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleUpdate(booking.id);
                }}
                className="rounded-[1.8rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="text-lg font-semibold text-[color:var(--foreground)]">{booking.service}</p>
                      <span className="inline-flex rounded-full border border-[rgba(14,108,200,0.18)] bg-[rgba(14,108,200,0.1)] px-3 py-1 text-sm font-semibold text-[color:var(--brand-blue)]">
                        {booking.clientName}
                      </span>
                    </div>
                    <div className="mt-3 grid gap-2 text-sm text-[color:var(--ink-soft)]">
                      <p>{booking.participantCode} • {booking.clientId}</p>
                      <p>{formatDateTime(booking.startAt)} to {formatDateTime(booking.endAt)}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button type="submit" disabled={isUpdating} className="button-primary justify-center disabled:cursor-not-allowed disabled:opacity-70">{isUpdating ? "Saving..." : "Save Booking"}</button>
                    <button type="button" onClick={() => void handleDelete(booking)} disabled={isDeleting} className="button-secondary justify-center text-rose-700 disabled:cursor-not-allowed disabled:opacity-70">{isDeleting ? "Deleting..." : "Delete Booking"}</button>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 lg:grid-cols-2">
                  <label className="field-group lg:col-span-2">
                    <span className="field-label">Client</span>
                    <input value={`${booking.clientName} • ${booking.clientId}`} className="field-input" disabled />
                  </label>
                  <label className="field-group"><span className="field-label">Service</span><input required type="text" value={state.service} onChange={(event) => setEditStateById((current) => ({ ...current, [booking.id]: { ...state, service: event.target.value } }))} className="field-input" /></label>
                  <label className="field-group"><span className="field-label">Location</span><input required type="text" value={state.location} onChange={(event) => setEditStateById((current) => ({ ...current, [booking.id]: { ...state, location: event.target.value } }))} className="field-input" /></label>
                  <label className="field-group"><span className="field-label">Start Time</span><input required type="datetime-local" value={state.startAt} onChange={(event) => setEditStateById((current) => ({ ...current, [booking.id]: { ...state, startAt: event.target.value } }))} className="field-input" /></label>
                  <label className="field-group"><span className="field-label">End Time</span><input required type="datetime-local" value={state.endAt} onChange={(event) => setEditStateById((current) => ({ ...current, [booking.id]: { ...state, endAt: event.target.value } }))} className="field-input" /></label>
                  <label className="field-group lg:col-span-2">
                    <span className="field-label">Status</span>
                    <select value={state.status} onChange={(event) => setEditStateById((current) => ({ ...current, [booking.id]: { ...state, status: event.target.value as PortalBookingStatus } }))} className="field-input">
                      <option value="scheduled">Scheduled</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="completed">Completed</option>
                    </select>
                  </label>
                  <label className="field-group lg:col-span-2"><span className="field-label">Notes</span><textarea value={state.notes} onChange={(event) => setEditStateById((current) => ({ ...current, [booking.id]: { ...state, notes: event.target.value } }))} className="field-input" /></label>
                </div>

                {status ? <p className={`mt-4 text-sm leading-6 ${status.isError ? "text-rose-700" : "text-[color:var(--brand-green)]"}`}>{status.message}</p> : null}
              </form>
            );
          })
        ) : (
          <div className="rounded-[1.5rem] border border-dashed border-[rgba(19,38,32,0.18)] bg-[rgba(255,255,255,0.42)] p-5 text-base leading-7 text-[color:var(--ink-soft)]">
            No client bookings are available yet.
          </div>
        )}
      </div>
    </div>
  );
}