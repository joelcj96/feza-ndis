"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import type { PortalAdminReportRecord } from "@/lib/portal-types";

type ReportFormState = {
  clientId: string;
  title: string;
  periodLabel: string;
  summary: string;
};

function buildReportState(report: PortalAdminReportRecord): ReportFormState {
  return {
    clientId: report.clientId,
    title: report.title,
    periodLabel: report.periodLabel,
    summary: report.summary,
  };
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function PortalAdminReportManager({
  reports,
  clientOptions,
}: {
  reports: PortalAdminReportRecord[];
  clientOptions: Array<{ clientId: string; label: string }>;
}) {
  const router = useRouter();
  const [createState, setCreateState] = useState<ReportFormState>({
    clientId: clientOptions[0]?.clientId ?? "",
    title: "",
    periodLabel: "",
    summary: "",
  });
  const [editStateById, setEditStateById] = useState<Record<string, ReportFormState>>(
    Object.fromEntries(reports.map((report) => [report.id, buildReportState(report)])),
  );
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [createStatus, setCreateStatus] = useState<{ isError: boolean; message: string } | null>(null);
  const [statusById, setStatusById] = useState<Record<string, { isError: boolean; message: string }>>({});

  useEffect(() => {
    setEditStateById(Object.fromEntries(reports.map((report) => [report.id, buildReportState(report)])));
  }, [reports]);

  async function handleCreate() {
    setBusyKey("create-report");
    setCreateStatus(null);

    try {
      const response = await fetch(`/api/portal/admin/clients/${createState.clientId}/reports`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: createState.title,
          periodLabel: createState.periodLabel,
          summary: createState.summary,
        }),
      });
      const payload = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(payload.message ?? "We could not create that report right now.");
      }

      setCreateState((current) => ({
        ...current,
        title: "",
        periodLabel: "",
        summary: "",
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

  async function handleUpdate(reportId: string) {
    const payload = editStateById[reportId];

    if (!payload) {
      return;
    }

    setBusyKey(`update-report:${reportId}`);
    setStatusById((current) => {
      const next = { ...current };
      delete next[reportId];
      return next;
    });

    try {
      const response = await fetch(`/api/portal/admin/clients/${payload.clientId}/reports/${reportId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: payload.title,
          periodLabel: payload.periodLabel,
          summary: payload.summary,
        }),
      });
      const body = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(body.message ?? "We could not update that report right now.");
      }

      router.refresh();
    } catch (error) {
      setStatusById((current) => ({
        ...current,
        [reportId]: {
          isError: true,
          message: error instanceof Error ? error.message : "Something went wrong. Please try again.",
        },
      }));
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDelete(report: PortalAdminReportRecord) {
    if (typeof window !== "undefined" && !window.confirm("Delete this client report?")) {
      return;
    }

    setBusyKey(`delete-report:${report.id}`);
    setStatusById((current) => {
      const next = { ...current };
      delete next[report.id];
      return next;
    });

    try {
      const response = await fetch(`/api/portal/admin/clients/${report.clientId}/reports/${report.id}`, {
        method: "DELETE",
      });
      const body = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(body.message ?? "We could not delete that report right now.");
      }

      router.refresh();
    } catch (error) {
      setStatusById((current) => ({
        ...current,
        [report.id]: {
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
          <p className="eyebrow">Reports</p>
          <h2 className="mt-4 font-serif text-4xl text-[color:var(--foreground)]">Manage client reports</h2>
        </div>
        <p className="max-w-xl text-base leading-7 text-[color:var(--ink-soft)]">
          Create, update, or remove the reports that clients can download from their portal.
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
          <select value={createState.clientId} onChange={(event) => setCreateState((current) => ({ ...current, clientId: event.target.value }))} className="field-input">
            {clientOptions.map((option) => (
              <option key={option.clientId} value={option.clientId}>{option.label}</option>
            ))}
          </select>
        </label>
        <label className="field-group"><span className="field-label">Report Title</span><input required type="text" value={createState.title} onChange={(event) => setCreateState((current) => ({ ...current, title: event.target.value }))} className="field-input" /></label>
        <label className="field-group"><span className="field-label">Period Label</span><input required type="text" value={createState.periodLabel} onChange={(event) => setCreateState((current) => ({ ...current, periodLabel: event.target.value }))} className="field-input" placeholder="April 2026" /></label>
        <label className="field-group lg:col-span-2"><span className="field-label">Summary</span><textarea required value={createState.summary} onChange={(event) => setCreateState((current) => ({ ...current, summary: event.target.value }))} className="field-input" placeholder="Short report summary shown in the client portal and used in the generated PDF." /></label>
        <div className="flex flex-col gap-3 lg:col-span-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-6 text-[color:var(--ink-soft)]">Choose the client by name. The client ID is visible in the option label, but you no longer need to type it manually.</p>
          <button type="submit" disabled={busyKey === "create-report"} className="button-primary justify-center disabled:cursor-not-allowed disabled:opacity-70">{busyKey === "create-report" ? "Creating..." : "Create Report"}</button>
        </div>
        {createStatus ? <p className={`text-sm leading-6 lg:col-span-2 ${createStatus.isError ? "text-rose-700" : "text-[color:var(--brand-green)]"}`}>{createStatus.message}</p> : null}
      </form>

      <div className="mt-8 grid gap-4">
        {reports.length > 0 ? (
          reports.map((report) => {
            const state = editStateById[report.id] ?? buildReportState(report);
            const status = statusById[report.id];
            const isUpdating = busyKey === `update-report:${report.id}`;
            const isDeleting = busyKey === `delete-report:${report.id}`;

            return (
              <form key={report.id} onSubmit={(event) => { event.preventDefault(); void handleUpdate(report.id); }} className="rounded-[1.8rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="text-lg font-semibold text-[color:var(--foreground)]">{report.title}</p>
                      <span className="inline-flex rounded-full border border-[rgba(14,108,200,0.18)] bg-[rgba(14,108,200,0.1)] px-3 py-1 text-sm font-semibold text-[color:var(--brand-blue)]">{report.clientName}</span>
                    </div>
                    <div className="mt-3 grid gap-2 text-sm text-[color:var(--ink-soft)]">
                      <p>{report.participantCode} • {report.clientId}</p>
                      <p>Created {formatDate(report.createdAt)} • {report.periodLabel}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button type="submit" disabled={isUpdating} className="button-primary justify-center disabled:cursor-not-allowed disabled:opacity-70">{isUpdating ? "Saving..." : "Save Report"}</button>
                    <button type="button" onClick={() => void handleDelete(report)} disabled={isDeleting} className="button-secondary justify-center text-rose-700 disabled:cursor-not-allowed disabled:opacity-70">{isDeleting ? "Deleting..." : "Delete Report"}</button>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 lg:grid-cols-2">
                  <label className="field-group lg:col-span-2"><span className="field-label">Client</span><input value={`${report.clientName} • ${report.clientId}`} className="field-input" disabled /></label>
                  <label className="field-group"><span className="field-label">Report Title</span><input required type="text" value={state.title} onChange={(event) => setEditStateById((current) => ({ ...current, [report.id]: { ...state, title: event.target.value } }))} className="field-input" /></label>
                  <label className="field-group"><span className="field-label">Period Label</span><input required type="text" value={state.periodLabel} onChange={(event) => setEditStateById((current) => ({ ...current, [report.id]: { ...state, periodLabel: event.target.value } }))} className="field-input" /></label>
                  <label className="field-group lg:col-span-2"><span className="field-label">Summary</span><textarea required value={state.summary} onChange={(event) => setEditStateById((current) => ({ ...current, [report.id]: { ...state, summary: event.target.value } }))} className="field-input" /></label>
                </div>

                {status ? <p className={`mt-4 text-sm leading-6 ${status.isError ? "text-rose-700" : "text-[color:var(--brand-green)]"}`}>{status.message}</p> : null}
              </form>
            );
          })
        ) : (
          <div className="rounded-[1.5rem] border border-dashed border-[rgba(19,38,32,0.18)] bg-[rgba(255,255,255,0.42)] p-5 text-base leading-7 text-[color:var(--ink-soft)]">
            No client reports are available yet.
          </div>
        )}
      </div>
    </div>
  );
}