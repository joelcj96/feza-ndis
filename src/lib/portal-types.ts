export type PortalUserRole = "client" | "staff" | "admin";

export type PortalRequestKind = "access-request" | "password-reset" | "email-recovery" | "support";

export type PortalRequestSource = "public" | "portal-user";

export type PortalShiftDecision = "pending" | "accepted" | "rejected";

export type PortalIncidentSeverity = "low" | "medium" | "high";

export type PortalSession = {
  userId: string;
  clientId: string;
  role: PortalUserRole;
  fullName: string;
  email: string;
};

export type PortalBookingStatus = "confirmed" | "scheduled" | "completed";

export type PortalBooking = {
  id: string;
  service: string;
  startAt: string;
  endAt: string;
  location: string;
  status: PortalBookingStatus;
  notes?: string;
};

export type PortalStaffAssignment = {
  id: string;
  name: string;
  title: string;
  phone: string;
  email: string;
  initials: string;
};

export type PortalProgressNote = {
  id: string;
  title: string;
  summary: string;
  author: string;
  createdAt: string;
};

export type PortalReportSection = {
  heading: string;
  body: string;
};

export type PortalReport = {
  id: string;
  title: string;
  periodLabel: string;
  createdAt: string;
  summary: string;
  fileName: string;
  sections: PortalReportSection[];
};

export type PortalReportSummary = Omit<PortalReport, "sections">;

export type PortalClientSummary = {
  fullName: string;
  participantCode: string;
  supportCoordinator: string;
  supportEmail: string;
  supportPhone: string;
  nextCheckIn: string;
};

export type PortalDashboardData = {
  client: PortalClientSummary;
  upcomingBookings: PortalBooking[];
  assignedStaff: PortalStaffAssignment[];
  progressNotes: PortalProgressNote[];
  reports: PortalReportSummary[];
};

export type PortalShiftTimesheet = {
  clockInAt?: string;
  clockOutAt?: string;
  lastUpdatedAt?: string;
  totalMinutes?: number;
};

export type PortalStaffShift = {
  id: string;
  clientId: string;
  clientName: string;
  participantCode: string;
  service: string;
  location: string;
  startAt: string;
  endAt: string;
  decision: PortalShiftDecision;
  timesheet: PortalShiftTimesheet;
  progressNoteCount: number;
  latestProgressNoteAt?: string;
  incidentCount: number;
  latestIncidentSeverity?: PortalIncidentSeverity;
};

export type PortalStaffRecentNote = {
  id: string;
  shiftId: string;
  clientName: string;
  note: string;
  createdAt: string;
  authorName: string;
};

export type PortalStaffDashboardStats = {
  pendingShiftCount: number;
  activeTimesheetCount: number;
  completedTimesheetCount: number;
  openIncidentCount: number;
};

export type PortalStaffDashboardData = {
  staff: {
    fullName: string;
    email: string;
    title: string;
  };
  shifts: PortalStaffShift[];
  recentNotes: PortalStaffRecentNote[];
  stats: PortalStaffDashboardStats;
};

export type PortalAdminClientRecord = {
  clientId: string;
  fullName: string;
  email: string;
  participantCode: string;
  supportCoordinator: string;
  nextCheckIn: string;
  upcomingBookingCount: number;
  latestProgressNoteAt?: string;
  latestReportTitle?: string;
};

export type PortalAdminOverview = {
  stats: {
    clientCount: number;
    staffCount: number;
    adminCount: number;
    upcomingBookingCount: number;
    reportCount: number;
  };
  clients: PortalAdminClientRecord[];
};

export type PortalManagedAccountSummary = {
  id: string;
  fullName: string;
  email: string;
  clientId: string;
  role: Exclude<PortalUserRole, "admin">;
  lastLoginAt?: string;
  createdAt: string;
};

export type PortalAdminShiftRecord = {
  id: string;
  staffEmail: string;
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
  progressNoteCount: number;
  latestProgressNoteAt?: string;
  incidentCount: number;
  latestIncidentSeverity?: PortalIncidentSeverity;
  createdAt: string;
  updatedAt: string;
};

export type PortalAdminBookingRecord = PortalBooking & {
  clientId: string;
  clientName: string;
  participantCode: string;
};

export type PortalAdminReportRecord = PortalReportSummary & {
  clientId: string;
  clientName: string;
  participantCode: string;
};

export type PortalAdminStaffOption = {
  email: string;
  fullName: string;
  title: string;
};

export type PortalAdminActivityItem = {
  id: string;
  kind: "request" | "reply" | "delete" | "shift" | "staff-decision" | "timesheet" | "progress-note" | "incident" | "account";
  title: string;
  description: string;
  createdAt: string;
};

export type PortalRequestSummary = {
  id: string;
  kind: PortalRequestKind;
  source: PortalRequestSource;
  fullName: string;
  email: string;
  phone?: string;
  role?: PortalUserRole;
  clientId?: string;
  subject: string;
  message: string;
  notificationStatus: "pending" | "sent" | "failed";
  lastAdminReplyAt?: string;
  createdAt: string;
};