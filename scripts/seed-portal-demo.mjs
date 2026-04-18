import bcrypt from "bcryptjs";
import { MongoClient } from "mongodb";

const mongoUri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB_NAME || "fezaWebsite";

if (!mongoUri) {
  console.error("MONGODB_URI must be set before running the portal seed script.");
  process.exit(1);
}

const demoEmail = (process.env.PORTAL_DEMO_EMAIL || "client.demo@feza.local").trim().toLowerCase();
const demoPassword = process.env.PORTAL_DEMO_PASSWORD || "PortalDemo123!";
const staffEmail = (process.env.PORTAL_STAFF_DEMO_EMAIL || "amelia.hart@feza.example").trim().toLowerCase();
const staffPassword = process.env.PORTAL_STAFF_DEMO_PASSWORD || "StaffDemo123!";
const clientId = "client-demo-001";
const fullName = "Jordan Lee";
const staffClientId = "staff-demo-001";
const staffFullName = "Amelia Hart";
const staffTitle = "Lead Support Worker";
const now = new Date();

function createIsoDate(offsetDays, hour, minute) {
  const date = new Date(now);
  date.setUTCDate(date.getUTCDate() + offsetDays);
  date.setUTCHours(hour, minute, 0, 0);
  return date.toISOString();
}

const dashboardDocument = {
  clientId,
  client: {
    fullName,
    participantCode: "NDIS-4587291",
    supportCoordinator: "Grace Ruganiza",
    supportEmail: "fezandis@gmail.com",
    supportPhone: "+6046775859443",
    nextCheckIn: createIsoDate(10, 1, 0),
  },
  upcomingBookings: [
    {
      id: "booking-001",
      service: "Personal Care Morning Routine",
      startAt: createIsoDate(2, 8, 30),
      endAt: createIsoDate(2, 10, 0),
      location: "Client home visit",
      status: "confirmed",
      notes: "Includes mobility support, breakfast preparation, and medication reminders.",
    },
    {
      id: "booking-002",
      service: "Community Participation Outing",
      startAt: createIsoDate(5, 11, 0),
      endAt: createIsoDate(5, 14, 0),
      location: "Local community centre",
      status: "scheduled",
      notes: "Planned community activity and social engagement support.",
    },
    {
      id: "booking-003",
      service: "Transport Assistance Appointment",
      startAt: createIsoDate(8, 9, 30),
      endAt: createIsoDate(8, 11, 0),
      location: "Allied health clinic",
      status: "confirmed",
      notes: "Clinic arrival support and safe return home.",
    },
  ],
  assignedStaff: [
    {
      id: "staff-001",
      name: "Grace Ruganiza",
      title: "Support Coordinator",
      phone: "+6046775859443",
      email: "fezandis@gmail.com",
      initials: "GR",
    },
    {
      id: "staff-002",
      name: "Amelia Hart",
      title: "Lead Support Worker",
      phone: "+61400011223",
      email: "amelia.hart@feza.example",
      initials: "AH",
    },
  ],
  progressNotes: [
    {
      id: "note-001",
      title: "Morning routine support completed",
      summary:
        "Jordan engaged well with the planned routine, completed personal care tasks with minimal prompting, and requested continued support with meal preparation on weekday mornings.",
      author: "Amelia Hart",
      createdAt: createIsoDate(-2, 4, 0),
    },
    {
      id: "note-002",
      title: "Community access confidence building",
      summary:
        "Community participation session focused on confidence using public access spaces. Jordan navigated the venue with increased independence and responded positively to travel planning prompts.",
      author: "Grace Ruganiza",
      createdAt: createIsoDate(-6, 3, 30),
    },
  ],
  reports: [
    {
      id: "report-2026-q1",
      title: "Quarterly Support Summary",
      periodLabel: "January 2026 to March 2026",
      createdAt: createIsoDate(-4, 1, 0),
      summary:
        "This report summarises Jordan's recent support delivery, attendance, daily living progress, and community participation outcomes during the most recent quarter.",
      fileName: "feza-quarterly-support-summary-q1-2026.pdf",
      sections: [
        {
          heading: "Attendance and Service Delivery",
          body:
            "Support sessions were delivered consistently across personal care, transport assistance, and community participation. Attendance remained strong, with scheduling adjustments communicated promptly between FEZA staff and the family.",
        },
        {
          heading: "Participant Progress",
          body:
            "Jordan demonstrated improved confidence completing morning routines with reduced prompting and showed stronger participation during community-based activities. Travel preparation and public engagement goals remain active and continue to show positive progress.",
        },
        {
          heading: "Next Focus Areas",
          body:
            "FEZA will continue supporting routine stability, community access confidence, and practical daily living independence while maintaining close communication with the support coordinator and family contacts.",
        },
      ],
    },
  ],
  createdAt: now,
  updatedAt: now,
};

const { createdAt: dashboardCreatedAt, ...dashboardData } = dashboardDocument;

const staffShiftDocuments = [
  {
    shiftId: "staff-shift-001",
    staffEmailLower: staffEmail,
    staffName: staffFullName,
    staffTitle,
    clientId,
    clientName: fullName,
    participantCode: "NDIS-4587291",
    service: "Personal Care Morning Routine",
    location: "Client home visit",
    startAt: createIsoDate(1, 8, 30),
    endAt: createIsoDate(1, 10, 0),
    decision: "pending",
    timesheet: {},
    progressNotes: [],
    incidents: [],
    createdAt: now,
    updatedAt: now,
  },
  {
    shiftId: "staff-shift-002",
    staffEmailLower: staffEmail,
    staffName: staffFullName,
    staffTitle,
    clientId,
    clientName: fullName,
    participantCode: "NDIS-4587291",
    service: "Community Participation Outing",
    location: "Local community centre",
    startAt: createIsoDate(3, 11, 0),
    endAt: createIsoDate(3, 14, 0),
    decision: "accepted",
    timesheet: {},
    progressNotes: [],
    incidents: [],
    createdAt: now,
    updatedAt: now,
  },
  {
    shiftId: "staff-shift-003",
    staffEmailLower: staffEmail,
    staffName: staffFullName,
    staffTitle,
    clientId,
    clientName: fullName,
    participantCode: "NDIS-4587291",
    service: "Transport Assistance Appointment",
    location: "Allied health clinic",
    startAt: createIsoDate(-1, 9, 30),
    endAt: createIsoDate(-1, 11, 0),
    decision: "accepted",
    timesheet: {
      clockInAt: createIsoDate(-1, 9, 29),
      clockOutAt: createIsoDate(-1, 11, 2),
      lastUpdatedAt: createIsoDate(-1, 11, 2),
    },
    progressNotes: [
      {
        id: "staff-note-001",
        note: "Transport support completed on time. Jordan attended the appointment calmly and returned home safely with clear handover provided.",
        createdAt: createIsoDate(-1, 11, 5),
        authorName: staffFullName,
      },
    ],
    incidents: [],
    createdAt: now,
    updatedAt: now,
  },
];

const staffShiftSeedDocuments = staffShiftDocuments.map((staffShiftDocument) => {
  const { createdAt, ...staffShiftData } = staffShiftDocument;

  return {
    createdAt,
    staffShiftData,
  };
});

const client = new MongoClient(mongoUri, {
  maxPoolSize: 5,
  retryWrites: true,
});

try {
  await client.connect();

  const database = client.db(databaseName);
  const users = database.collection("portalUsers");
  const dashboards = database.collection("portalDashboards");
  const staffShifts = database.collection("portalStaffShifts");
  const passwordHash = await bcrypt.hash(demoPassword, 12);
  const staffPasswordHash = await bcrypt.hash(staffPassword, 12);

  await users.updateOne(
    { emailLower: demoEmail },
    {
      $set: {
        email: demoEmail,
        emailLower: demoEmail,
        fullName,
        clientId,
        role: "client",
        passwordHash,
        updatedAt: now,
      },
      $setOnInsert: {
        createdAt: now,
      },
    },
    { upsert: true },
  );

  await dashboards.updateOne(
    { clientId },
    {
      $set: {
        ...dashboardData,
        updatedAt: now,
      },
      $setOnInsert: {
        createdAt: dashboardCreatedAt,
      },
    },
    { upsert: true },
  );

  await users.updateOne(
    { emailLower: staffEmail },
    {
      $set: {
        email: staffEmail,
        emailLower: staffEmail,
        fullName: staffFullName,
        clientId: staffClientId,
        role: "staff",
        passwordHash: staffPasswordHash,
        updatedAt: now,
      },
      $setOnInsert: {
        createdAt: now,
      },
    },
    { upsert: true },
  );

  for (const { createdAt, staffShiftData } of staffShiftSeedDocuments) {
    await staffShifts.updateOne(
      { shiftId: staffShiftData.shiftId },
      {
        $set: {
          ...staffShiftData,
          updatedAt: now,
        },
        $setOnInsert: {
          createdAt,
        },
      },
      { upsert: true },
    );
  }

  console.log("Portal demo client and staff data seeded successfully.");
  console.log(`Client email: ${demoEmail}`);
  console.log(`Client password: ${demoPassword}`);
  console.log(`Staff email: ${staffEmail}`);
  console.log(`Staff password: ${staffPassword}`);
  console.log("Change demo credentials before using this in any non-development environment.");
} catch (error) {
  console.error("Portal seed failed.", error);
  process.exitCode = 1;
} finally {
  await client.close();
}