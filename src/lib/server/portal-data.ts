import "server-only";

import { ObjectId, type Collection } from "mongodb";

import type {
  PortalAdminBookingRecord,
  PortalAdminClientRecord,
  PortalAdminOverview,
  PortalAdminReportRecord,
  PortalBooking,
  PortalClientSummary,
  PortalDashboardData,
  PortalProgressNote,
  PortalReport,
  PortalReportSummary,
  PortalStaffAssignment,
  PortalUserRole,
} from "@/lib/portal-types";
import { getMongoDatabase } from "@/lib/server/mongodb";

type PortalUserDocument = {
  _id?: ObjectId;
  email: string;
  emailLower: string;
  fullName: string;
  clientId: string;
  role: PortalUserRole;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
};

type PortalDashboardDocument = {
  _id?: ObjectId;
  clientId: string;
  client: PortalClientSummary;
  upcomingBookings: PortalBooking[];
  assignedStaff: PortalStaffAssignment[];
  progressNotes: PortalProgressNote[];
  reports: PortalReport[];
  createdAt: Date;
  updatedAt: Date;
};

let portalUserIndexesPromise: Promise<void> | null = null;
let portalDashboardIndexesPromise: Promise<void> | null = null;

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function normalizeClientId(value: string) {
  return value.trim().toLowerCase();
}

function parseIsoDateTime(value: string, label: string) {
  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    throw new PortalAdminRecordError(400, `${label} must be a valid date and time.`);
  }

  return parsedDate.toISOString();
}

function sanitizeFileName(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "report";
}

function sortAllBookings(bookings: PortalBooking[]) {
  return [...bookings].sort((left, right) => Date.parse(left.startAt) - Date.parse(right.startAt));
}

export class PortalAdminRecordError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "PortalAdminRecordError";
  }
}

async function getPortalUserCollection() {
  const database = await getMongoDatabase();
  const collection = database.collection<PortalUserDocument>("portalUsers");
  await ensurePortalUserIndexes(collection);
  return collection;
}

async function getPortalDashboardCollection() {
  const database = await getMongoDatabase();
  const collection = database.collection<PortalDashboardDocument>("portalDashboards");
  await ensurePortalDashboardIndexes(collection);
  return collection;
}

async function getRequiredPortalDashboard(clientId: string) {
  const collection = await getPortalDashboardCollection();
  const normalizedClientId = normalizeClientId(clientId);
  const dashboard = await collection.findOne({ clientId: normalizedClientId });

  if (!dashboard) {
    throw new PortalAdminRecordError(404, "That client dashboard could not be found.");
  }

  return {
    collection,
    dashboard,
    normalizedClientId,
  };
}

async function ensurePortalUserIndexes(collection: Collection<PortalUserDocument>) {
  if (!portalUserIndexesPromise) {
    portalUserIndexesPromise = Promise.all([
      collection.createIndex({ emailLower: 1 }, { unique: true }),
      collection.createIndex({ clientId: 1 }),
      collection.createIndex({ role: 1 }),
    ])
      .then(() => undefined)
      .catch((error) => {
        portalUserIndexesPromise = null;
        throw error;
      });
  }

  return portalUserIndexesPromise;
}

async function ensurePortalDashboardIndexes(collection: Collection<PortalDashboardDocument>) {
  if (!portalDashboardIndexesPromise) {
    portalDashboardIndexesPromise = Promise.all([
      collection.createIndex({ clientId: 1 }, { unique: true }),
      collection.createIndex({ updatedAt: -1 }),
    ])
      .then(() => undefined)
      .catch((error) => {
        portalDashboardIndexesPromise = null;
        throw error;
      });
  }

  return portalDashboardIndexesPromise;
}

function sortUpcomingBookings(bookings: PortalBooking[]) {
  return [...bookings]
    .filter((booking) => Date.parse(booking.endAt) >= Date.now())
    .sort((left, right) => Date.parse(left.startAt) - Date.parse(right.startAt));
}

function sortProgressNotes(notes: PortalProgressNote[]) {
  return [...notes].sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt));
}

function sortReports(reports: PortalReport[]) {
  return [...reports].sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt));
}

function toReportSummary(report: PortalReport): PortalReportSummary {
  return {
    id: report.id,
    title: report.title,
    periodLabel: report.periodLabel,
    createdAt: report.createdAt,
    summary: report.summary,
    fileName: report.fileName,
  };
}

export async function findPortalUserByEmail(email: string) {
  const collection = await getPortalUserCollection();
  return collection.findOne({ emailLower: normalizeEmail(email) });
}

export async function updatePortalUserLogin(userId: ObjectId | undefined) {
  if (!userId) {
    return;
  }

  const collection = await getPortalUserCollection();
  await collection.updateOne(
    { _id: userId },
    {
      $set: {
        lastLoginAt: new Date(),
        updatedAt: new Date(),
      },
    },
  );
}

export async function getPortalDashboardByClientId(clientId: string): Promise<PortalDashboardData | null> {
  const collection = await getPortalDashboardCollection();
  const document = await collection.findOne({ clientId });

  if (!document) {
    return null;
  }

  const reports = sortReports(document.reports);

  return {
    client: document.client,
    upcomingBookings: sortUpcomingBookings(document.upcomingBookings),
    assignedStaff: document.assignedStaff,
    progressNotes: sortProgressNotes(document.progressNotes),
    reports: reports.map(toReportSummary),
  };
}

export async function getPortalReportByClientId(clientId: string, reportId: string) {
  const collection = await getPortalDashboardCollection();
  const document = await collection.findOne({ clientId });

  if (!document) {
    return null;
  }

  const report = document.reports.find((item) => item.id === reportId);

  if (!report) {
    return null;
  }

  return {
    client: document.client,
    report,
  };
}

export async function getPortalAdminOverview(): Promise<PortalAdminOverview> {
  const [userCollection, dashboardCollection] = await Promise.all([
    getPortalUserCollection(),
    getPortalDashboardCollection(),
  ]);

  const [users, dashboards] = await Promise.all([
    userCollection
      .find(
        {},
        {
          projection: {
            email: 1,
            fullName: 1,
            clientId: 1,
            role: 1,
            lastLoginAt: 1,
          },
        },
      )
      .toArray(),
    dashboardCollection.find({}).toArray(),
  ]);

  const clientUsers = users.filter((user) => user.role === "client");
  const userByClientId = new Map(clientUsers.map((user) => [user.clientId, user]));

  const clients: PortalAdminClientRecord[] = dashboards
    .map((dashboard) => {
      const linkedUser = userByClientId.get(dashboard.clientId);
      const latestProgressNote = sortProgressNotes(dashboard.progressNotes)[0];
      const latestReport = sortReports(dashboard.reports)[0];

      return {
        clientId: dashboard.clientId,
        fullName: dashboard.client.fullName,
        email: linkedUser?.email ?? "No linked login",
        participantCode: dashboard.client.participantCode,
        supportCoordinator: dashboard.client.supportCoordinator,
        nextCheckIn: dashboard.client.nextCheckIn,
        upcomingBookingCount: sortUpcomingBookings(dashboard.upcomingBookings).length,
        latestProgressNoteAt: latestProgressNote?.createdAt,
        latestReportTitle: latestReport?.title,
      };
    })
    .sort((left, right) => left.fullName.localeCompare(right.fullName));

  const upcomingBookingCount = dashboards.reduce(
    (total, dashboard) => total + sortUpcomingBookings(dashboard.upcomingBookings).length,
    0,
  );
  const reportCount = dashboards.reduce((total, dashboard) => total + dashboard.reports.length, 0);

  return {
    stats: {
      clientCount: users.filter((user) => user.role === "client").length,
      staffCount: users.filter((user) => user.role === "staff").length,
      adminCount: users.filter((user) => user.role === "admin").length,
      upcomingBookingCount,
      reportCount,
    },
    clients,
  };
}

export async function getPortalAdminBookingRecords(limit = 60): Promise<PortalAdminBookingRecord[]> {
  const collection = await getPortalDashboardCollection();
  const dashboards = await collection.find({}).toArray();

  return dashboards
    .flatMap((dashboard) =>
      sortAllBookings(dashboard.upcomingBookings).map((booking) => ({
        ...booking,
        clientId: dashboard.clientId,
        clientName: dashboard.client.fullName,
        participantCode: dashboard.client.participantCode,
      })),
    )
    .sort((left, right) => Date.parse(left.startAt) - Date.parse(right.startAt))
    .slice(0, limit);
}

export async function createPortalBookingByAdmin(payload: {
  clientId: string;
  service: string;
  startAt: string;
  endAt: string;
  location: string;
  status: PortalBooking["status"];
  notes?: string;
}) {
  const { collection, dashboard, normalizedClientId } = await getRequiredPortalDashboard(payload.clientId);
  const startAt = parseIsoDateTime(payload.startAt, "Booking start");
  const endAt = parseIsoDateTime(payload.endAt, "Booking end");

  if (Date.parse(endAt) <= Date.parse(startAt)) {
    throw new PortalAdminRecordError(400, "Booking end must be later than the booking start.");
  }

  const booking: PortalBooking = {
    id: `booking-${crypto.randomUUID()}`,
    service: payload.service.trim(),
    startAt,
    endAt,
    location: payload.location.trim(),
    status: payload.status,
    notes: payload.notes?.trim() || undefined,
  };

  await collection.updateOne(
    { clientId: normalizedClientId },
    {
      $set: {
        upcomingBookings: sortAllBookings([...dashboard.upcomingBookings, booking]),
        updatedAt: new Date(),
      },
    },
  );

  return {
    ...booking,
    clientId: normalizedClientId,
    clientName: dashboard.client.fullName,
    participantCode: dashboard.client.participantCode,
  } satisfies PortalAdminBookingRecord;
}

export async function updatePortalBookingByAdmin(
  clientId: string,
  bookingId: string,
  payload: {
    service: string;
    startAt: string;
    endAt: string;
    location: string;
    status: PortalBooking["status"];
    notes?: string;
  },
) {
  const { collection, dashboard, normalizedClientId } = await getRequiredPortalDashboard(clientId);
  const existingBooking = dashboard.upcomingBookings.find((booking) => booking.id === bookingId);

  if (!existingBooking) {
    throw new PortalAdminRecordError(404, "That booking could not be found.");
  }

  const startAt = parseIsoDateTime(payload.startAt, "Booking start");
  const endAt = parseIsoDateTime(payload.endAt, "Booking end");

  if (Date.parse(endAt) <= Date.parse(startAt)) {
    throw new PortalAdminRecordError(400, "Booking end must be later than the booking start.");
  }

  const updatedBooking: PortalBooking = {
    ...existingBooking,
    service: payload.service.trim(),
    startAt,
    endAt,
    location: payload.location.trim(),
    status: payload.status,
    notes: payload.notes?.trim() || undefined,
  };

  await collection.updateOne(
    { clientId: normalizedClientId },
    {
      $set: {
        upcomingBookings: sortAllBookings(
          dashboard.upcomingBookings.map((booking) => (booking.id === bookingId ? updatedBooking : booking)),
        ),
        updatedAt: new Date(),
      },
    },
  );

  return {
    ...updatedBooking,
    clientId: normalizedClientId,
    clientName: dashboard.client.fullName,
    participantCode: dashboard.client.participantCode,
  } satisfies PortalAdminBookingRecord;
}

export async function deletePortalBookingByAdmin(clientId: string, bookingId: string) {
  const { collection, dashboard, normalizedClientId } = await getRequiredPortalDashboard(clientId);
  const existingBooking = dashboard.upcomingBookings.find((booking) => booking.id === bookingId);

  if (!existingBooking) {
    throw new PortalAdminRecordError(404, "That booking could not be found.");
  }

  await collection.updateOne(
    { clientId: normalizedClientId },
    {
      $set: {
        upcomingBookings: dashboard.upcomingBookings.filter((booking) => booking.id !== bookingId),
        updatedAt: new Date(),
      },
    },
  );

  return {
    service: existingBooking.service,
    clientName: dashboard.client.fullName,
  };
}

export async function getPortalAdminReportRecords(limit = 60): Promise<PortalAdminReportRecord[]> {
  const collection = await getPortalDashboardCollection();
  const dashboards = await collection.find({}).toArray();

  return dashboards
    .flatMap((dashboard) =>
      sortReports(dashboard.reports).map((report) => ({
        ...toReportSummary(report),
        clientId: dashboard.clientId,
        clientName: dashboard.client.fullName,
        participantCode: dashboard.client.participantCode,
      })),
    )
    .sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt))
    .slice(0, limit);
}

export async function createPortalReportByAdmin(payload: {
  clientId: string;
  title: string;
  periodLabel: string;
  summary: string;
}) {
  const { collection, dashboard, normalizedClientId } = await getRequiredPortalDashboard(payload.clientId);
  const createdAt = new Date().toISOString();
  const fileStem = sanitizeFileName(payload.title);
  const report: PortalReport = {
    id: `report-${crypto.randomUUID()}`,
    title: payload.title.trim(),
    periodLabel: payload.periodLabel.trim(),
    createdAt,
    summary: payload.summary.trim(),
    fileName: `${fileStem}.pdf`,
    sections: [
      {
        heading: "Support Summary",
        body: payload.summary.trim(),
      },
    ],
  };

  await collection.updateOne(
    { clientId: normalizedClientId },
    {
      $set: {
        reports: sortReports([...dashboard.reports, report]),
        updatedAt: new Date(),
      },
    },
  );

  return {
    ...toReportSummary(report),
    clientId: normalizedClientId,
    clientName: dashboard.client.fullName,
    participantCode: dashboard.client.participantCode,
  } satisfies PortalAdminReportRecord;
}

export async function updatePortalReportByAdmin(
  clientId: string,
  reportId: string,
  payload: {
    title: string;
    periodLabel: string;
    summary: string;
  },
) {
  const { collection, dashboard, normalizedClientId } = await getRequiredPortalDashboard(clientId);
  const existingReport = dashboard.reports.find((report) => report.id === reportId);

  if (!existingReport) {
    throw new PortalAdminRecordError(404, "That report could not be found.");
  }

  const updatedReport: PortalReport = {
    ...existingReport,
    title: payload.title.trim(),
    periodLabel: payload.periodLabel.trim(),
    summary: payload.summary.trim(),
    fileName: `${sanitizeFileName(payload.title)}.pdf`,
  };

  await collection.updateOne(
    { clientId: normalizedClientId },
    {
      $set: {
        reports: sortReports(dashboard.reports.map((report) => (report.id === reportId ? updatedReport : report))),
        updatedAt: new Date(),
      },
    },
  );

  return {
    ...toReportSummary(updatedReport),
    clientId: normalizedClientId,
    clientName: dashboard.client.fullName,
    participantCode: dashboard.client.participantCode,
  } satisfies PortalAdminReportRecord;
}

export async function deletePortalReportByAdmin(clientId: string, reportId: string) {
  const { collection, dashboard, normalizedClientId } = await getRequiredPortalDashboard(clientId);
  const existingReport = dashboard.reports.find((report) => report.id === reportId);

  if (!existingReport) {
    throw new PortalAdminRecordError(404, "That report could not be found.");
  }

  await collection.updateOne(
    { clientId: normalizedClientId },
    {
      $set: {
        reports: dashboard.reports.filter((report) => report.id !== reportId),
        updatedAt: new Date(),
      },
    },
  );

  return {
    title: existingReport.title,
    clientName: dashboard.client.fullName,
  };
}