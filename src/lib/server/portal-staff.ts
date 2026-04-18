import "server-only";

import { ObjectId, type Collection, type UpdateFilter } from "mongodb";

import type {
  PortalAdminActivityItem,
  PortalAdminShiftRecord,
  PortalAdminStaffOption,
  PortalClientSummary,
  PortalIncidentSeverity,
  PortalShiftDecision,
  PortalShiftTimesheet,
  PortalStaffDashboardData,
  PortalStaffDashboardStats,
  PortalStaffRecentNote,
  PortalStaffShift,
  PortalUserRole,
} from "@/lib/portal-types";
import { getMongoDatabase } from "@/lib/server/mongodb";

type StaffProgressNoteDocument = {
  id: string;
  note: string;
  createdAt: string;
  authorName: string;
};

type StaffIncidentDocument = {
  id: string;
  summary: string;
  severity: PortalIncidentSeverity;
  createdAt: string;
  authorName: string;
  status: "submitted";
};

type StaffShiftDocument = {
  _id?: ObjectId;
  shiftId: string;
  staffEmailLower: string;
  staffName: string;
  staffTitle: string;
  clientId: string;
  clientName: string;
  participantCode: string;
  service: string;
  location: string;
  startAt: string;
  endAt: string;
  decision: PortalShiftDecision;
  decisionAt?: string;
  timesheet: PortalShiftTimesheet;
  progressNotes: StaffProgressNoteDocument[];
  incidents: StaffIncidentDocument[];
  createdAt: Date;
  updatedAt: Date;
};

type PortalStaffDirectoryDocument = {
  _id?: ObjectId;
  email: string;
  emailLower: string;
  fullName: string;
  clientId: string;
  role: PortalUserRole;
};

type PortalDashboardLookupDocument = {
  _id?: ObjectId;
  clientId: string;
  client: PortalClientSummary;
};

let staffShiftIndexesPromise: Promise<void> | null = null;
const adminActivityTimestampFormatter = new Intl.DateTimeFormat("en-AU", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

export class PortalStaffActionError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "PortalStaffActionError";
  }
}

export class PortalAdminShiftError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "PortalAdminShiftError";
  }
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function normalizeClientId(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function normalizeText(value: string) {
  return value.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function toIsoTimestamp(value?: string) {
  if (!value) {
    return new Date().toISOString();
  }

  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    return new Date().toISOString();
  }

  return parsedDate.toISOString();
}

function parseShiftTimestamp(value: string, label: string) {
  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    throw new PortalAdminShiftError(400, `${label} must be a valid date and time.`);
  }

  return parsedDate.toISOString();
}

function formatAdminActivityTimestamp(value: string) {
  return adminActivityTimestampFormatter.format(new Date(value));
}

function getShiftPriority(decision: PortalShiftDecision) {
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
    const priorityDelta = getShiftPriority(left.decision) - getShiftPriority(right.decision);

    if (priorityDelta !== 0) {
      return priorityDelta;
    }

    return Date.parse(left.startAt) - Date.parse(right.startAt);
  });
}

function sortRecentNotes(notes: PortalStaffRecentNote[]) {
  return [...notes].sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt));
}

function sortAdminShiftRecords(shifts: PortalAdminShiftRecord[]) {
  return [...shifts].sort((left, right) => {
    const priorityDelta = getShiftPriority(left.decision) - getShiftPriority(right.decision);

    if (priorityDelta !== 0) {
      return priorityDelta;
    }

    return Date.parse(left.startAt) - Date.parse(right.startAt);
  });
}

function getTimesheetTotalMinutes(timesheet: PortalShiftTimesheet) {
  if (!timesheet.clockInAt || !timesheet.clockOutAt) {
    return undefined;
  }

  const totalMilliseconds = Date.parse(timesheet.clockOutAt) - Date.parse(timesheet.clockInAt);

  if (!Number.isFinite(totalMilliseconds) || totalMilliseconds <= 0) {
    return undefined;
  }

  return Math.round(totalMilliseconds / 60000);
}

function toStaffShift(document: StaffShiftDocument): PortalStaffShift {
  const latestIncident = [...document.incidents].sort(
    (left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt),
  )[0];
  const latestProgressNote = [...document.progressNotes].sort(
    (left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt),
  )[0];

  return {
    id: document.shiftId,
    clientId: document.clientId,
    clientName: document.clientName,
    participantCode: document.participantCode,
    service: document.service,
    location: document.location,
    startAt: document.startAt,
    endAt: document.endAt,
    decision: document.decision,
    timesheet: {
      ...document.timesheet,
      totalMinutes: getTimesheetTotalMinutes(document.timesheet),
    },
    progressNoteCount: document.progressNotes.length,
    latestProgressNoteAt: latestProgressNote?.createdAt,
    incidentCount: document.incidents.length,
    latestIncidentSeverity: latestIncident?.severity,
  };
}

function toAdminShiftRecord(document: StaffShiftDocument): PortalAdminShiftRecord {
  const shift = toStaffShift(document);

  return {
    id: shift.id,
    staffEmail: document.staffEmailLower,
    staffName: document.staffName,
    staffTitle: document.staffTitle,
    clientId: shift.clientId,
    clientName: shift.clientName,
    participantCode: shift.participantCode,
    service: shift.service,
    location: shift.location,
    startAt: shift.startAt,
    endAt: shift.endAt,
    decision: shift.decision,
    decisionAt: document.decisionAt,
    timesheet: shift.timesheet,
    progressNoteCount: shift.progressNoteCount,
    latestProgressNoteAt: shift.latestProgressNoteAt,
    incidentCount: shift.incidentCount,
    latestIncidentSeverity: shift.latestIncidentSeverity,
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
  };
}

function toRecentNote(document: StaffProgressNoteDocument, clientName: string, shiftId: string): PortalStaffRecentNote {
  return {
    id: document.id,
    shiftId,
    clientName,
    note: document.note,
    createdAt: document.createdAt,
    authorName: document.authorName,
  };
}

function getDashboardStats(shifts: PortalStaffShift[]): PortalStaffDashboardStats {
  return {
    pendingShiftCount: shifts.filter((shift) => shift.decision === "pending").length,
    activeTimesheetCount: shifts.filter(
      (shift) => shift.timesheet.clockInAt && !shift.timesheet.clockOutAt,
    ).length,
    completedTimesheetCount: shifts.filter((shift) => shift.timesheet.clockOutAt).length,
    openIncidentCount: shifts.reduce((total, shift) => total + shift.incidentCount, 0),
  };
}

async function getStaffShiftCollection() {
  const database = await getMongoDatabase();
  const collection = database.collection<StaffShiftDocument>("portalStaffShifts");
  await ensureStaffShiftIndexes(collection);
  return collection;
}

async function getPortalUserCollection() {
  const database = await getMongoDatabase();
  return database.collection<PortalStaffDirectoryDocument>("portalUsers");
}

async function getPortalDashboardCollection() {
  const database = await getMongoDatabase();
  return database.collection<PortalDashboardLookupDocument>("portalDashboards");
}

async function ensureStaffShiftIndexes(collection: Collection<StaffShiftDocument>) {
  if (!staffShiftIndexesPromise) {
    staffShiftIndexesPromise = Promise.all([
      collection.createIndex({ shiftId: 1 }, { unique: true }),
      collection.createIndex({ staffEmailLower: 1, startAt: 1 }),
      collection.createIndex({ decision: 1, startAt: 1 }),
    ])
      .then(() => undefined)
      .catch((error) => {
        staffShiftIndexesPromise = null;
        throw error;
      });
  }

  return staffShiftIndexesPromise;
}

async function getRequiredShift(email: string, shiftId: string) {
  const collection = await getStaffShiftCollection();
  const staffEmailLower = normalizeEmail(email);
  const shift = await collection.findOne({ shiftId, staffEmailLower });

  if (!shift) {
    throw new PortalStaffActionError(404, "Staff shift was not found.");
  }

  return {
    collection,
    staffEmailLower,
    shift,
  };
}

async function getRequiredShiftById(shiftId: string) {
  const collection = await getStaffShiftCollection();
  const shift = await collection.findOne({ shiftId });

  if (!shift) {
    throw new PortalAdminShiftError(404, "That shift could not be found.");
  }

  return {
    collection,
    shift,
  };
}

async function readUpdatedShift(collection: Collection<StaffShiftDocument>, staffEmailLower: string, shiftId: string) {
  const updatedShift = await collection.findOne({ shiftId, staffEmailLower });

  if (!updatedShift) {
    throw new PortalStaffActionError(404, "Staff shift was not found after update.");
  }

  return updatedShift;
}

async function readUpdatedShiftById(collection: Collection<StaffShiftDocument>, shiftId: string) {
  const updatedShift = await collection.findOne({ shiftId });

  if (!updatedShift) {
    throw new PortalAdminShiftError(404, "That shift could not be found after update.");
  }

  return updatedShift;
}

async function getLatestStaffTitleByEmail(emailLower: string) {
  const collection = await getStaffShiftCollection();
  const latestShift = await collection.find({ staffEmailLower: emailLower }).sort({ updatedAt: -1 }).limit(1).next();
  return latestShift?.staffTitle ?? "FEZA Support Worker";
}

async function resolveAdminShiftContext(staffEmail: string, clientId: string) {
  const [userCollection, dashboardCollection] = await Promise.all([
    getPortalUserCollection(),
    getPortalDashboardCollection(),
  ]);

  const normalizedStaffEmail = normalizeEmail(staffEmail);
  const normalizedClientId = normalizeClientId(clientId);

  if (!normalizedClientId) {
    throw new PortalAdminShiftError(400, "Select a client before saving the shift.");
  }

  const [staffUser, dashboard, staffTitle] = await Promise.all([
    userCollection.findOne(
      { emailLower: normalizedStaffEmail, role: "staff" },
      { projection: { email: 1, emailLower: 1, fullName: 1, clientId: 1, role: 1 } },
    ),
    dashboardCollection.findOne(
      { clientId: normalizedClientId },
      { projection: { clientId: 1, client: 1 } },
    ),
    getLatestStaffTitleByEmail(normalizedStaffEmail),
  ]);

  if (!staffUser) {
    throw new PortalAdminShiftError(404, "That staff account could not be found.");
  }

  if (!dashboard) {
    throw new PortalAdminShiftError(404, "That client could not be found.");
  }

  return {
    staffUser,
    dashboard,
    staffTitle,
    normalizedClientId,
    normalizedStaffEmail,
  };
}

export async function getPortalStaffDashboardByEmail(
  email: string,
  fullName: string,
): Promise<PortalStaffDashboardData> {
  const collection = await getStaffShiftCollection();
  const staffEmailLower = normalizeEmail(email);
  const documents = await collection.find({ staffEmailLower }).toArray();
  const shifts = sortShifts(documents.map(toStaffShift));
  const recentNotes = sortRecentNotes(
    documents.flatMap((document) =>
      document.progressNotes.map((note) => toRecentNote(note, document.clientName, document.shiftId)),
    ),
  ).slice(0, 8);

  return {
    staff: {
      fullName,
      email,
      title: documents[0]?.staffTitle ?? "FEZA Support Worker",
    },
    shifts,
    recentNotes,
    stats: getDashboardStats(shifts),
  };
}

export async function getPortalStaffOptions(): Promise<PortalAdminStaffOption[]> {
  const [userCollection, collection] = await Promise.all([
    getPortalUserCollection(),
    getStaffShiftCollection(),
  ]);

  const [staffUsers, recentShifts] = await Promise.all([
    userCollection
      .find(
        { role: "staff" },
        {
          projection: {
            email: 1,
            emailLower: 1,
            fullName: 1,
          },
        },
      )
      .toArray(),
    collection
      .find({}, { projection: { staffEmailLower: 1, staffTitle: 1, updatedAt: 1 } })
      .sort({ updatedAt: -1 })
      .toArray(),
  ]);

  const titleByEmail = new Map<string, string>();

  for (const shift of recentShifts) {
    if (!titleByEmail.has(shift.staffEmailLower)) {
      titleByEmail.set(shift.staffEmailLower, shift.staffTitle);
    }
  }

  return staffUsers
    .map((user) => ({
      email: user.email,
      fullName: user.fullName,
      title: titleByEmail.get(user.emailLower) ?? "FEZA Support Worker",
    }))
    .sort((left, right) => left.fullName.localeCompare(right.fullName));
}

export async function getPortalAdminShiftRecords(limit = 40): Promise<PortalAdminShiftRecord[]> {
  const collection = await getStaffShiftCollection();
  const documents = await collection.find({}).sort({ startAt: 1 }).limit(limit).toArray();
  return sortAdminShiftRecords(documents.map(toAdminShiftRecord));
}

export async function createPortalShiftByAdmin(payload: {
  staffEmail: string;
  clientId: string;
  service: string;
  location: string;
  startAt: string;
  endAt: string;
  decision: PortalShiftDecision;
}) {
  const collection = await getStaffShiftCollection();
  const startAt = parseShiftTimestamp(payload.startAt, "Shift start");
  const endAt = parseShiftTimestamp(payload.endAt, "Shift end");

  if (Date.parse(endAt) <= Date.parse(startAt)) {
    throw new PortalAdminShiftError(400, "Shift end must be later than the shift start.");
  }

  const { staffUser, dashboard, staffTitle, normalizedClientId, normalizedStaffEmail } = await resolveAdminShiftContext(
    payload.staffEmail,
    payload.clientId,
  );
  const now = new Date();
  const document: StaffShiftDocument = {
    shiftId: `staff-shift-${crypto.randomUUID()}`,
    staffEmailLower: normalizedStaffEmail,
    staffName: staffUser.fullName,
    staffTitle,
    clientId: normalizedClientId,
    clientName: dashboard.client.fullName,
    participantCode: dashboard.client.participantCode,
    service: normalizeText(payload.service),
    location: normalizeText(payload.location),
    startAt,
    endAt,
    decision: payload.decision,
    decisionAt: payload.decision === "pending" ? undefined : now.toISOString(),
    timesheet: {},
    progressNotes: [],
    incidents: [],
    createdAt: now,
    updatedAt: now,
  };

  await collection.insertOne(document);
  return toAdminShiftRecord(document);
}

export async function updatePortalShiftByAdmin(
  shiftId: string,
  payload: {
    staffEmail: string;
    clientId: string;
    service: string;
    location: string;
    startAt: string;
    endAt: string;
    decision: PortalShiftDecision;
  },
) {
  const { collection, shift } = await getRequiredShiftById(shiftId);
  const startAt = parseShiftTimestamp(payload.startAt, "Shift start");
  const endAt = parseShiftTimestamp(payload.endAt, "Shift end");

  if (Date.parse(endAt) <= Date.parse(startAt)) {
    throw new PortalAdminShiftError(400, "Shift end must be later than the shift start.");
  }

  const { staffUser, dashboard, staffTitle, normalizedClientId, normalizedStaffEmail } = await resolveAdminShiftContext(
    payload.staffEmail,
    payload.clientId,
  );
  const updatedAt = new Date();
  const nextDecisionAt = payload.decision === "pending"
    ? undefined
    : payload.decision === shift.decision && shift.decisionAt
      ? shift.decisionAt
      : updatedAt.toISOString();
  const updateDocument: UpdateFilter<StaffShiftDocument> = {
    $set: {
      staffEmailLower: normalizedStaffEmail,
      staffName: staffUser.fullName,
      staffTitle,
      clientId: normalizedClientId,
      clientName: dashboard.client.fullName,
      participantCode: dashboard.client.participantCode,
      service: normalizeText(payload.service),
      location: normalizeText(payload.location),
      startAt,
      endAt,
      decision: payload.decision,
      updatedAt,
    },
  };

  if (nextDecisionAt) {
    updateDocument.$set = {
      ...updateDocument.$set,
      decisionAt: nextDecisionAt,
    };
  } else {
    updateDocument.$unset = {
      decisionAt: true,
    };
  }

  await collection.updateOne({ shiftId }, updateDocument);
  return toAdminShiftRecord(await readUpdatedShiftById(collection, shiftId));
}

export async function deletePortalShiftByAdmin(shiftId: string) {
  const { collection, shift } = await getRequiredShiftById(shiftId);
  await collection.deleteOne({ shiftId });

  return {
    staffName: shift.staffName,
    clientName: shift.clientName,
    service: shift.service,
  };
}

export async function getRecentPortalStaffActivities(limit = 20): Promise<PortalAdminActivityItem[]> {
  const collection = await getStaffShiftCollection();
  const documents = await collection.find({}).sort({ updatedAt: -1 }).limit(limit * 2).toArray();
  const activities = documents.flatMap<PortalAdminActivityItem>((document) => {
    const baseId = document._id?.toHexString() ?? document.shiftId;
    const items: PortalAdminActivityItem[] = [
      {
        id: `shift:${baseId}:created`,
        kind: "shift",
        title: `Shift assigned to ${document.staffName}`,
        description: `${document.service} for ${document.clientName} on ${formatAdminActivityTimestamp(document.startAt)}.`,
        createdAt: document.createdAt.toISOString(),
      },
    ];

    if (document.decisionAt) {
      items.push({
        id: `shift:${baseId}:decision`,
        kind: "staff-decision",
        title: `${document.staffName} ${document.decision}`,
        description: `${document.clientName} shift marked ${document.decision}.`,
        createdAt: document.decisionAt,
      });
    }

    if (document.timesheet.clockInAt) {
      items.push({
        id: `shift:${baseId}:clock-in`,
        kind: "timesheet",
        title: `${document.staffName} clocked in`,
        description: `${document.clientName} at ${formatAdminActivityTimestamp(document.timesheet.clockInAt)}.`,
        createdAt: document.timesheet.clockInAt,
      });
    }

    if (document.timesheet.clockOutAt) {
      items.push({
        id: `shift:${baseId}:clock-out`,
        kind: "timesheet",
        title: `${document.staffName} clocked out`,
        description: `${document.clientName} at ${formatAdminActivityTimestamp(document.timesheet.clockOutAt)}.`,
        createdAt: document.timesheet.clockOutAt,
      });
    }

    for (const note of document.progressNotes) {
      items.push({
        id: `shift:${baseId}:note:${note.id}`,
        kind: "progress-note",
        title: `Progress note added for ${document.clientName}`,
        description: `${note.authorName} submitted a progress update for ${document.service}.`,
        createdAt: note.createdAt,
      });
    }

    for (const incident of document.incidents) {
      items.push({
        id: `shift:${baseId}:incident:${incident.id}`,
        kind: "incident",
        title: `Incident reported for ${document.clientName}`,
        description: `${incident.authorName} logged a ${incident.severity} severity incident.`,
        createdAt: incident.createdAt,
      });
    }

    return items;
  });

  return activities
    .sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt))
    .slice(0, limit);
}

export async function setStaffShiftDecisionByEmail(
  email: string,
  shiftId: string,
  decision: Extract<PortalShiftDecision, "accepted" | "rejected">,
  clientCapturedAt?: string,
) {
  const { collection, staffEmailLower, shift } = await getRequiredShift(email, shiftId);

  if (shift.decision === decision) {
    return toStaffShift(shift);
  }

  await collection.updateOne(
    { shiftId, staffEmailLower },
    {
      $set: {
        decision,
        decisionAt: toIsoTimestamp(clientCapturedAt),
        updatedAt: new Date(),
      },
    },
  );

  return toStaffShift(await readUpdatedShift(collection, staffEmailLower, shiftId));
}

export async function clockStaffShiftByEmail(
  email: string,
  shiftId: string,
  action: "in" | "out",
  clientCapturedAt?: string,
) {
  const { collection, staffEmailLower, shift } = await getRequiredShift(email, shiftId);

  if (shift.decision !== "accepted") {
    throw new PortalStaffActionError(400, "You can only clock in or out on an accepted shift.");
  }

  const capturedAt = toIsoTimestamp(clientCapturedAt);

  if (action === "in") {
    if (shift.timesheet.clockInAt) {
      return toStaffShift(shift);
    }

    await collection.updateOne(
      { shiftId, staffEmailLower },
      {
        $set: {
          timesheet: {
            ...shift.timesheet,
            clockInAt: capturedAt,
            lastUpdatedAt: capturedAt,
          },
          updatedAt: new Date(),
        },
      },
    );
  } else {
    if (!shift.timesheet.clockInAt) {
      throw new PortalStaffActionError(400, "Clock in before recording a clock out.");
    }

    if (shift.timesheet.clockOutAt) {
      return toStaffShift(shift);
    }

    await collection.updateOne(
      { shiftId, staffEmailLower },
      {
        $set: {
          timesheet: {
            ...shift.timesheet,
            clockOutAt: capturedAt,
            lastUpdatedAt: capturedAt,
          },
          updatedAt: new Date(),
        },
      },
    );
  }

  return toStaffShift(await readUpdatedShift(collection, staffEmailLower, shiftId));
}

export async function addStaffProgressNoteByEmail(
  email: string,
  staffName: string,
  shiftId: string,
  note: string,
  clientCapturedAt?: string,
  clientActionId?: string,
) {
  const { collection, staffEmailLower, shift } = await getRequiredShift(email, shiftId);

  if (shift.decision !== "accepted") {
    throw new PortalStaffActionError(400, "Accept the shift before adding a progress note.");
  }

  const noteId = clientActionId?.trim() || crypto.randomUUID();

  if (shift.progressNotes.some((existingNote) => existingNote.id === noteId)) {
    const existingNote = shift.progressNotes.find((item) => item.id === noteId)!;

    return {
      shift: toStaffShift(shift),
      recentNote: toRecentNote(existingNote, shift.clientName, shift.shiftId),
    };
  }

  const progressNote: StaffProgressNoteDocument = {
    id: noteId,
    note: normalizeText(note),
    createdAt: toIsoTimestamp(clientCapturedAt),
    authorName: staffName,
  };

  await collection.updateOne(
    { shiftId, staffEmailLower },
    {
      $push: {
        progressNotes: progressNote,
      },
      $set: {
        updatedAt: new Date(),
      },
    },
  );

  const updatedShift = await readUpdatedShift(collection, staffEmailLower, shiftId);

  return {
    shift: toStaffShift(updatedShift),
    recentNote: toRecentNote(progressNote, updatedShift.clientName, updatedShift.shiftId),
  };
}

export async function addStaffIncidentByEmail(
  email: string,
  staffName: string,
  shiftId: string,
  summary: string,
  severity: PortalIncidentSeverity,
  clientCapturedAt?: string,
  clientActionId?: string,
) {
  const { collection, staffEmailLower, shift } = await getRequiredShift(email, shiftId);
  const incidentId = clientActionId?.trim() || crypto.randomUUID();

  if (shift.incidents.some((existingIncident) => existingIncident.id === incidentId)) {
    return toStaffShift(shift);
  }

  const incident: StaffIncidentDocument = {
    id: incidentId,
    summary: normalizeText(summary),
    severity,
    createdAt: toIsoTimestamp(clientCapturedAt),
    authorName: staffName,
    status: "submitted",
  };

  await collection.updateOne(
    { shiftId, staffEmailLower },
    {
      $push: {
        incidents: incident,
      },
      $set: {
        updatedAt: new Date(),
      },
    },
  );

  return toStaffShift(await readUpdatedShift(collection, staffEmailLower, shiftId));
}