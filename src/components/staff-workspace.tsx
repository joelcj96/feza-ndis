"use client";

import { useEffect, useRef, useState } from "react";

import { PortalAccountSettingsCard } from "@/components/portal-account-settings-card";
import { PortalLogoutButton } from "@/components/portal-logout-button";
import { PortalSupportRequestForm } from "@/components/portal-support-request-form";
import type {
  PortalIncidentSeverity,
  PortalShiftDecision,
  PortalShiftTimesheet,
  PortalStaffDashboardData,
  PortalStaffDashboardStats,
  PortalStaffRecentNote,
  PortalStaffShift,
} from "@/lib/portal-types";

type StaffPendingAction =
  | {
      id: string;
      kind: "decision";
      shiftId: string;
      decision: Extract<PortalShiftDecision, "accepted" | "rejected">;
      capturedAt: string;
      queuedAt: string;
    }
  | {
      id: string;
      kind: "clock";
      shiftId: string;
      action: "in" | "out";
      capturedAt: string;
      queuedAt: string;
    }
  | {
      id: string;
      kind: "progress-note";
      shiftId: string;
      note: string;
      capturedAt: string;
      queuedAt: string;
    }
  | {
      id: string;
      kind: "incident";
      shiftId: string;
      summary: string;
      severity: PortalIncidentSeverity;
      capturedAt: string;
      queuedAt: string;
    };

type IncidentDraft = {
  summary: string;
  severity: PortalIncidentSeverity;
};

type StaffWorkspaceProps = {
  initialData: PortalStaffDashboardData;
  supportEmail: string;
  supportPhone: string;
};

const queueStoragePrefix = "feza-staff-queue";
const scheduleFormatter = new Intl.DateTimeFormat("en-AU", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});
const timestampFormatter = new Intl.DateTimeFormat("en-AU", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

function getQueueStorageKey(email: string) {
  return `${queueStoragePrefix}:${email.trim().toLowerCase()}`;
}

function formatSchedule(startAt: string, endAt: string) {
  return `${scheduleFormatter.format(new Date(startAt))} to ${scheduleFormatter.format(new Date(endAt))}`;
}

function formatTimestamp(value: string) {
  return timestampFormatter.format(new Date(value));
}

function getDecisionPriority(decision: PortalShiftDecision) {
  switch (decision) {
    case "pending":
      return 0;
    case "accepted":
      return 1;
    default:
      return 2;
  }
}

function sortShifts(shifts: PortalStaffShift[]) {
  return [...shifts].sort((left, right) => {
    const priorityDelta = getDecisionPriority(left.decision) - getDecisionPriority(right.decision);

    if (priorityDelta !== 0) {
      return priorityDelta;
    }

    return Date.parse(left.startAt) - Date.parse(right.startAt);
  });
}

function sortRecentNotes(notes: PortalStaffRecentNote[]) {
  return [...notes].sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt));
}

function calculateTimesheetMinutes(timesheet: PortalShiftTimesheet) {
  if (!timesheet.clockInAt || !timesheet.clockOutAt) {
    return undefined;
  }

  const elapsed = Date.parse(timesheet.clockOutAt) - Date.parse(timesheet.clockInAt);

  if (!Number.isFinite(elapsed) || elapsed <= 0) {
    return undefined;
  }

  return Math.round(elapsed / 60000);
}

function calculateStats(shifts: PortalStaffShift[]): PortalStaffDashboardStats {
  return {
    pendingShiftCount: shifts.filter((shift) => shift.decision === "pending").length,
    activeTimesheetCount: shifts.filter((shift) => shift.timesheet.clockInAt && !shift.timesheet.clockOutAt).length,
    completedTimesheetCount: shifts.filter((shift) => shift.timesheet.clockOutAt).length,
    openIncidentCount: shifts.reduce((total, shift) => total + shift.incidentCount, 0),
  };
}

function rebuildDashboard(
  dashboard: PortalStaffDashboardData,
  shifts: PortalStaffShift[],
  recentNotes: PortalStaffRecentNote[],
) {
  const sortedShifts = sortShifts(shifts);
  const sortedNotes = sortRecentNotes(recentNotes).slice(0, 8);

  return {
    ...dashboard,
    shifts: sortedShifts,
    recentNotes: sortedNotes,
    stats: calculateStats(sortedShifts),
  };
}

function updateShift(
  dashboard: PortalStaffDashboardData,
  shiftId: string,
  updater: (shift: PortalStaffShift) => PortalStaffShift,
) {
  const nextShifts = dashboard.shifts.map((shift) => (shift.id === shiftId ? updater(shift) : shift));
  return rebuildDashboard(dashboard, nextShifts, dashboard.recentNotes);
}

function applyOptimisticAction(dashboard: PortalStaffDashboardData, action: StaffPendingAction) {
  switch (action.kind) {
    case "decision":
      return updateShift(dashboard, action.shiftId, (shift) => ({
        ...shift,
        decision: action.decision,
      }));
    case "clock":
      return updateShift(dashboard, action.shiftId, (shift) => {
        const timesheet = {
          ...shift.timesheet,
          lastUpdatedAt: action.capturedAt,
          ...(action.action === "in"
            ? { clockInAt: shift.timesheet.clockInAt ?? action.capturedAt }
            : { clockOutAt: shift.timesheet.clockOutAt ?? action.capturedAt }),
        };

        return {
          ...shift,
          timesheet: {
            ...timesheet,
            totalMinutes: calculateTimesheetMinutes(timesheet),
          },
        };
      });
    case "progress-note": {
      const recentNote: PortalStaffRecentNote = {
        id: action.id,
        shiftId: action.shiftId,
        clientName: dashboard.shifts.find((shift) => shift.id === action.shiftId)?.clientName ?? "Client",
        note: action.note,
        createdAt: action.capturedAt,
        authorName: dashboard.staff.fullName,
      };

      const nextDashboard = updateShift(dashboard, action.shiftId, (shift) => ({
        ...shift,
        progressNoteCount: shift.progressNoteCount + 1,
        latestProgressNoteAt: action.capturedAt,
      }));

      return rebuildDashboard(nextDashboard, nextDashboard.shifts, [recentNote, ...nextDashboard.recentNotes]);
    }
    case "incident":
      return updateShift(dashboard, action.shiftId, (shift) => ({
        ...shift,
        incidentCount: shift.incidentCount + 1,
        latestIncidentSeverity: action.severity,
      }));
  }
}

function applyQueuedActions(dashboard: PortalStaffDashboardData, queuedActions: StaffPendingAction[]) {
  return queuedActions.reduce((currentDashboard, action) => applyOptimisticAction(currentDashboard, action), dashboard);
}

function getDecisionBadgeClass(decision: PortalShiftDecision) {
  switch (decision) {
    case "accepted":
    return "border-[rgba(15,95,82,0.18)] bg-[rgba(15,95,82,0.1)] text-[color:var(--brand-green-deep)]";
    case "rejected":
    return "border-[rgba(190,85,71,0.18)] bg-[rgba(190,85,71,0.1)] text-[rgb(140,55,42)]";
    default:
    return "border-[rgba(14,108,200,0.18)] bg-[rgba(14,108,200,0.1)] text-[color:var(--brand-blue)]";
  }
}

function getIncidentSeverityClass(severity?: PortalIncidentSeverity) {
  switch (severity) {
    case "high":
    return "text-[rgb(140,55,42)]";
    case "medium":
    return "text-[color:var(--brand-gold)]";
    default:
    return "text-[color:var(--ink-soft)]";
  }
}

function getShiftTimeLabel(timesheet: PortalShiftTimesheet) {
  if (timesheet.clockInAt && timesheet.clockOutAt) {
    return `Clocked out ${formatTimestamp(timesheet.clockOutAt)}`;
  }

  if (timesheet.clockInAt) {
    return `Clocked in ${formatTimestamp(timesheet.clockInAt)}`;
  }

  return "Not clocked in yet";
}

function readQueuedActions(storageKey: string) {
  if (typeof window === "undefined") {
    return [] as StaffPendingAction[];
  }

  try {
    const storedValue = window.localStorage.getItem(storageKey);

    if (!storedValue) {
      return [] as StaffPendingAction[];
    }

    const parsed = JSON.parse(storedValue) as StaffPendingAction[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [] as StaffPendingAction[];
  }
}

function readResponseMessage(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const message = (payload as { message?: unknown }).message;
  return typeof message === "string" ? message : null;
}

export function StaffWorkspace({ initialData, supportEmail, supportPhone }: StaffWorkspaceProps) {
  const [dashboard, setDashboard] = useState(initialData);
  const [pendingActions, setPendingActions] = useState<StaffPendingAction[]>([]);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [incidentDrafts, setIncidentDrafts] = useState<Record<string, IncidentDraft>>({});
  const [isOnline, setIsOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const queueStorageKey = getQueueStorageKey(initialData.staff.email);
  const pendingActionsRef = useRef<StaffPendingAction[]>([]);
  const isSyncingRef = useRef(false);
  const syncPendingActionsRef = useRef<() => Promise<void>>(async () => undefined);

  useEffect(() => {
    pendingActionsRef.current = pendingActions;
  }, [pendingActions]);

  useEffect(() => {
    const storedActions = readQueuedActions(queueStorageKey);

    if (storedActions.length > 0) {
      const queuedDashboard = applyQueuedActions(initialData, storedActions);
      const queuedMessage = `Loaded ${storedActions.length} saved update${storedActions.length === 1 ? "" : "s"} for sync.`;

      queueMicrotask(() => {
        setPendingActions(storedActions);
        setDashboard(queuedDashboard);
        setStatusMessage(queuedMessage);
      });
    }
  }, [initialData, queueStorageKey]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    if (pendingActions.length > 0) {
      window.localStorage.setItem(queueStorageKey, JSON.stringify(pendingActions));
    } else {
      window.localStorage.removeItem(queueStorageKey);
    }
  }, [pendingActions, queueStorageKey]);

  async function refreshDashboard(queuedActions = pendingActionsRef.current) {
    if (!isOnline) {
      return;
    }

    setIsRefreshing(true);

    try {
      const response = await fetch("/api/portal/staff/dashboard", {
        cache: "no-store",
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as unknown;
        throw new Error(readResponseMessage(payload) ?? "Unable to refresh the staff workspace.");
      }

      const payload = (await response.json()) as { dashboard?: PortalStaffDashboardData };

      if (payload.dashboard) {
        setDashboard(applyQueuedActions(payload.dashboard, queuedActions));
      }
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Unable to refresh the staff workspace.");
    } finally {
      setIsRefreshing(false);
    }
  }

  async function sendAction(action: StaffPendingAction) {
    switch (action.kind) {
      case "decision":
        return fetch(`/api/portal/staff/shifts/${action.shiftId}/decision`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            decision: action.decision,
            clientCapturedAt: action.capturedAt,
          }),
        });
      case "clock":
        return fetch(`/api/portal/staff/shifts/${action.shiftId}/clock`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: action.action,
            clientCapturedAt: action.capturedAt,
          }),
        });
      case "progress-note":
        return fetch(`/api/portal/staff/shifts/${action.shiftId}/progress-notes`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            note: action.note,
            clientCapturedAt: action.capturedAt,
            clientActionId: action.id,
          }),
        });
      case "incident":
        return fetch(`/api/portal/staff/shifts/${action.shiftId}/incidents`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            summary: action.summary,
            severity: action.severity,
            clientCapturedAt: action.capturedAt,
            clientActionId: action.id,
          }),
        });
    }
  }

  async function syncPendingActions() {
    if (!isOnline || isSyncingRef.current || pendingActionsRef.current.length === 0) {
      return;
    }

    isSyncingRef.current = true;
    setIsSyncing(true);
    setStatusMessage("Syncing saved staff updates...");

    const snapshot = [...pendingActionsRef.current];
    const remainingActions: StaffPendingAction[] = [];
    let refreshNeeded = false;

    for (let index = 0; index < snapshot.length; index += 1) {
      const action = snapshot[index];

      try {
        const response = await sendAction(action);

        if (!response.ok) {
          const payload = (await response.json().catch(() => null)) as unknown;
          const message = readResponseMessage(payload) ?? "Unable to sync a saved update.";

          if (response.status >= 500 || response.status === 429) {
            remainingActions.push(...snapshot.slice(index));
            setStatusMessage(message);
            break;
          }

          refreshNeeded = true;
          setStatusMessage(message);
          continue;
        }

        refreshNeeded = true;
      } catch {
        remainingActions.push(...snapshot.slice(index));
        setStatusMessage("Still offline. Saved updates will retry automatically.");
        break;
      }
    }

    const queuedDuringSync = pendingActionsRef.current.filter(
      (queuedAction) => !snapshot.some((snapshotAction) => snapshotAction.id === queuedAction.id),
    );
    const nextQueue = [...remainingActions, ...queuedDuringSync];

    setPendingActions(nextQueue);

    if (refreshNeeded) {
      await refreshDashboard(nextQueue);
    }

    if (nextQueue.length === 0) {
      setStatusMessage("All saved staff updates have synced.");
    }

    isSyncingRef.current = false;
    setIsSyncing(false);
  }

  useEffect(() => {
    syncPendingActionsRef.current = syncPendingActions;
  });

  useEffect(() => {
    function handleOnline() {
      setIsOnline(true);
      setStatusMessage("Back online. Syncing saved staff updates.");
    }

    function handleOffline() {
      setIsOnline(false);
      setStatusMessage("Offline mode active. Staff updates will be stored locally.");
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    if (isOnline && pendingActions.length > 0) {
      void syncPendingActionsRef.current();
    }
  }, [isOnline, pendingActions]);

  function queueAction(action: StaffPendingAction) {
    const nextQueue = [...pendingActionsRef.current, action];
    setPendingActions(nextQueue);
    setDashboard((currentDashboard) => applyOptimisticAction(currentDashboard, action));
    setStatusMessage(
      isOnline ? "Saving update..." : "Offline mode active. Update stored locally and will sync later.",
    );
  }

  function createQueuedAtTimestamp() {
    return new Date().toISOString();
  }

  function handleShiftDecision(shiftId: string, decision: Extract<PortalShiftDecision, "accepted" | "rejected">) {
    queueAction({
      id: crypto.randomUUID(),
      kind: "decision",
      shiftId,
      decision,
      capturedAt: createQueuedAtTimestamp(),
      queuedAt: createQueuedAtTimestamp(),
    });
  }

  function handleClockAction(shiftId: string, action: "in" | "out") {
    queueAction({
      id: crypto.randomUUID(),
      kind: "clock",
      shiftId,
      action,
      capturedAt: createQueuedAtTimestamp(),
      queuedAt: createQueuedAtTimestamp(),
    });
  }

  function handleSubmitProgressNote(shiftId: string) {
    const note = noteDrafts[shiftId]?.trim();

    if (!note) {
      setStatusMessage("Enter a progress note before saving.");
      return;
    }

    queueAction({
      id: crypto.randomUUID(),
      kind: "progress-note",
      shiftId,
      note,
      capturedAt: createQueuedAtTimestamp(),
      queuedAt: createQueuedAtTimestamp(),
    });
    setNoteDrafts((currentDrafts) => ({
      ...currentDrafts,
      [shiftId]: "",
    }));
  }

  function handleSubmitIncident(shiftId: string) {
    const incidentDraft = incidentDrafts[shiftId];
    const summary = incidentDraft?.summary?.trim();

    if (!summary) {
      setStatusMessage("Enter an incident summary before submitting.");
      return;
    }

    queueAction({
      id: crypto.randomUUID(),
      kind: "incident",
      shiftId,
      summary,
      severity: incidentDraft?.severity ?? "medium",
      capturedAt: createQueuedAtTimestamp(),
      queuedAt: createQueuedAtTimestamp(),
    });
    setIncidentDrafts((currentDrafts) => ({
      ...currentDrafts,
      [shiftId]: {
        summary: "",
        severity: incidentDraft?.severity ?? "medium",
      },
    }));
  }

  const supportEmailHref = `mailto:${supportEmail}?subject=${encodeURIComponent("FEZA Staff Support")}`;
  const supportPhoneHref = `tel:${supportPhone.replace(/\s+/g, "")}`;

  return (
    <section className="px-6 pb-16 pt-10 sm:px-8 lg:px-12 lg:pt-14">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-[2.6rem] border border-[rgba(19,38,32,0.14)] bg-[linear-gradient(135deg,rgba(15,95,82,0.98),rgba(14,108,200,0.9))] px-6 py-8 text-[#fff7ee] shadow-[0_28px_70px_rgba(15,95,82,0.18)] sm:px-8 lg:px-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-[0.78rem] font-bold uppercase tracking-[0.28em] text-[rgba(255,247,238,0.72)]">Staff Workspace</p>
              <h1 className="mt-5 font-serif text-4xl leading-tight text-[#fffdf8] sm:text-5xl">
                Fast staff actions for {dashboard.staff.fullName}
              </h1>
              <p className="mt-4 text-lg leading-8 text-[rgba(255,247,238,0.82)]">
                Accept or reject shifts, track timesheets, upload progress notes, and report incidents quickly from a simple mobile-friendly workspace.
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 sm:w-auto sm:min-w-[17rem]">
              <a href={supportEmailHref} className="button-primary">
                Contact Support
              </a>
              <a href={supportPhoneHref} className="button-secondary">
                Call FEZA
              </a>
              <PortalLogoutButton />
            </div>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          <div className="glass-panel rounded-[1.75rem] p-6">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[color:var(--brand-green-deep)]">Pending Shifts</p>
            <p className="mt-3 font-serif text-4xl text-[color:var(--foreground)]">{dashboard.stats.pendingShiftCount}</p>
          </div>
          <div className="glass-panel rounded-[1.75rem] p-6">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[color:var(--brand-green-deep)]">Active Timesheets</p>
            <p className="mt-3 font-serif text-4xl text-[color:var(--foreground)]">{dashboard.stats.activeTimesheetCount}</p>
          </div>
          <div className="glass-panel rounded-[1.75rem] p-6">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[color:var(--brand-green-deep)]">Completed Clocks</p>
            <p className="mt-3 font-serif text-4xl text-[color:var(--foreground)]">{dashboard.stats.completedTimesheetCount}</p>
          </div>
          <div className="glass-panel rounded-[1.75rem] p-6">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[color:var(--brand-green-deep)]">Incident Reports</p>
            <p className="mt-3 font-serif text-4xl text-[color:var(--foreground)]">{dashboard.stats.openIncidentCount}</p>
          </div>
        </div>

        <div className="glass-panel rounded-[1.75rem] border border-[rgba(19,38,32,0.12)] p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[color:var(--brand-green-deep)]">Sync Status</p>
              <p className="mt-2 text-base leading-7 text-[color:var(--ink-soft)]">
                {!isOnline
                  ? `Offline mode. ${pendingActions.length} saved update${pendingActions.length === 1 ? "" : "s"} waiting.`
                  : isSyncing
                    ? `Syncing ${pendingActions.length} saved update${pendingActions.length === 1 ? "" : "s"}.`
                    : pendingActions.length > 0
                      ? `${pendingActions.length} saved update${pendingActions.length === 1 ? "" : "s"} waiting to sync.`
                      : "All staff updates are synced."}
              </p>
              {statusMessage ? <p className="mt-2 text-sm text-[color:var(--brand-green-deep)]">{statusMessage}</p> : null}
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={() => void refreshDashboard()}
                disabled={!isOnline || isRefreshing}
                className="button-secondary disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isRefreshing ? "Refreshing..." : "Refresh"}
              </button>
              <button
                type="button"
                onClick={() => void syncPendingActions()}
                disabled={!isOnline || isSyncing || pendingActions.length === 0}
                className="button-primary disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSyncing ? "Syncing..." : "Sync Saved Updates"}
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {dashboard.shifts.length > 0 ? (
            dashboard.shifts.map((shift) => {
              const incidentDraft = incidentDrafts[shift.id] ?? { summary: "", severity: "medium" as PortalIncidentSeverity };
              const isAccepted = shift.decision === "accepted";
              const isPending = shift.decision === "pending";
              const canClockIn = isAccepted && !shift.timesheet.clockInAt;
              const canClockOut = isAccepted && Boolean(shift.timesheet.clockInAt) && !shift.timesheet.clockOutAt;

              return (
                <article key={shift.id} className="glass-panel rounded-[2rem] p-6 sm:p-8">
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div className="max-w-3xl">
                      <div className="flex flex-wrap items-center gap-3">
                        <p className="text-2xl font-semibold text-[color:var(--foreground)]">{shift.service}</p>
                        <span className={`inline-flex rounded-full border px-3 py-1 text-sm font-semibold capitalize ${getDecisionBadgeClass(shift.decision)}`}>
                          {shift.decision}
                        </span>
                      </div>
                      <p className="mt-3 text-base font-medium text-[color:var(--foreground)]">
                        {shift.clientName} • {shift.participantCode}
                      </p>
                      <p className="mt-2 text-base leading-7 text-[color:var(--ink-soft)]">{formatSchedule(shift.startAt, shift.endAt)}</p>
                      <p className="mt-1 text-base text-[color:var(--ink-soft)]">{shift.location}</p>
                    </div>

                    <div className="rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-4 text-sm text-[color:var(--ink-soft)] sm:min-w-[16rem]">
                      <p className="font-semibold uppercase tracking-[0.18em] text-[color:var(--brand-green-deep)]">Timesheet</p>
                      <p className="mt-3">{getShiftTimeLabel(shift.timesheet)}</p>
                      {shift.timesheet.totalMinutes ? (
                        <p className="mt-2 text-[color:var(--ink-soft)]">Tracked {shift.timesheet.totalMinutes} minutes.</p>
                      ) : null}
                      <p className={`mt-3 font-medium ${getIncidentSeverityClass(shift.latestIncidentSeverity)}`}>
                        {shift.incidentCount > 0
                          ? `${shift.incidentCount} incident report${shift.incidentCount === 1 ? "" : "s"} logged.`
                          : "No incident reports logged."}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 grid gap-6 xl:grid-cols-[0.86fr_1.14fr]">
                    <div className="space-y-4">
                      <div className="rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-4">
                        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[color:var(--brand-green-deep)]">Shift Response</p>
                        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                          <button
                            type="button"
                            onClick={() => handleShiftDecision(shift.id, "accepted")}
                            disabled={!isPending}
                            className="button-primary disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            Accept Shift
                          </button>
                          <button
                            type="button"
                            onClick={() => handleShiftDecision(shift.id, "rejected")}
                            disabled={!isPending}
                            className="button-secondary disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            Reject Shift
                          </button>
                        </div>
                      </div>

                      <div className="rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-4">
                        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[color:var(--brand-green-deep)]">Timesheet Tracking</p>
                        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                          <button
                            type="button"
                            onClick={() => handleClockAction(shift.id, "in")}
                            disabled={!canClockIn}
                            className="button-primary disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            Clock In
                          </button>
                          <button
                            type="button"
                            onClick={() => handleClockAction(shift.id, "out")}
                            disabled={!canClockOut}
                            className="button-secondary disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            Clock Out
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-4">
                      <div className="rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-4">
                        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[color:var(--brand-green-deep)]">Progress Notes</p>
                        <p className="mt-2 text-sm leading-6 text-[color:var(--ink-soft)]">
                          Save notes with a timestamp. If you are offline, the note stays on this device and syncs later.
                        </p>
                        <textarea
                          rows={4}
                          value={noteDrafts[shift.id] ?? ""}
                          onChange={(event) =>
                            setNoteDrafts((currentDrafts) => ({
                              ...currentDrafts,
                              [shift.id]: event.target.value,
                            }))
                          }
                          className="field-input mt-4 resize-none"
                          placeholder="Write a quick participant progress update"
                          disabled={!isAccepted}
                        />
                        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-sm text-[color:var(--brand-green-deep)]">
                            {shift.progressNoteCount} note{shift.progressNoteCount === 1 ? "" : "s"} submitted
                            {shift.latestProgressNoteAt ? ` • Last ${formatTimestamp(shift.latestProgressNoteAt)}` : ""}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleSubmitProgressNote(shift.id)}
                            disabled={!isAccepted}
                            className="button-primary disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            Save Note
                          </button>
                        </div>
                      </div>

                      <div className="rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-4">
                        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[color:var(--brand-green-deep)]">Quick Incident Report</p>
                        <div className="mt-4 grid gap-3 sm:grid-cols-[0.8fr_0.2fr]">
                          <textarea
                            rows={3}
                            value={incidentDraft.summary}
                            onChange={(event) =>
                              setIncidentDrafts((currentDrafts) => ({
                                ...currentDrafts,
                                [shift.id]: {
                                  ...incidentDraft,
                                  summary: event.target.value,
                                },
                              }))
                            }
                            className="field-input resize-none"
                            placeholder="Describe the incident briefly"
                          />
                          <select
                            value={incidentDraft.severity}
                            onChange={(event) =>
                              setIncidentDrafts((currentDrafts) => ({
                                ...currentDrafts,
                                [shift.id]: {
                                  ...incidentDraft,
                                  severity: event.target.value as PortalIncidentSeverity,
                                },
                              }))
                            }
                            className="field-input"
                          >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                          </select>
                        </div>
                        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-sm text-[color:var(--brand-green-deep)]">Tap once to save locally and sync when connected.</p>
                          <button type="button" onClick={() => handleSubmitIncident(shift.id)} className="button-secondary">
                            Report Incident
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="glass-panel rounded-[2rem] p-6 sm:p-8 text-base leading-7 text-[color:var(--ink-soft)]">
              No staff shifts are available yet. Seed demo staff data or assign shifts in MongoDB to start using this workspace.
            </div>
          )}
        </div>

        <div className="glass-panel rounded-[2rem] p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">Recent Notes</p>
              <h2 className="mt-4 font-serif text-3xl text-[color:var(--foreground)]">Latest saved updates</h2>
            </div>
          </div>

          <div className="mt-8 grid gap-4">
            {dashboard.recentNotes.length > 0 ? (
              dashboard.recentNotes.map((note) => (
                <article key={note.id} className="rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-5">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-lg font-semibold text-[color:var(--foreground)]">{note.clientName}</p>
                    <p className="text-sm text-[color:var(--brand-green-deep)]">{formatTimestamp(note.createdAt)}</p>
                  </div>
                  <p className="mt-2 text-sm uppercase tracking-[0.18em] text-[color:var(--brand-green-deep)]">Recorded by {note.authorName}</p>
                  <p className="mt-4 text-base leading-7 text-[color:var(--ink-soft)]">{note.note}</p>
                </article>
              ))
            ) : (
              <div className="rounded-[1.5rem] border border-dashed border-[rgba(19,38,32,0.18)] bg-[rgba(255,255,255,0.42)] p-5 text-base leading-7 text-[color:var(--ink-soft)]">
                Progress notes will appear here after they are saved.
              </div>
            )}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <PortalSupportRequestForm
            title="Send a secure request to FEZA admin"
            description="Staff support requests, password help, and email recovery messages are sent directly to the FEZA admin inbox."
            supportEmail={supportEmail}
            supportPhone={supportPhone}
          />

          <PortalAccountSettingsCard
            currentEmail={dashboard.staff.email}
            title="Change your portal email or password"
            description="Update the login details you use for the FEZA staff workspace so they are easier to remember."
          />
        </div>
      </div>
    </section>
  );
}