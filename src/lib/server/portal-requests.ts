import "server-only";

import { ObjectId, type Collection, type UpdateFilter } from "mongodb";

import type {
  PortalAdminActivityItem,
  PortalRequestKind,
  PortalRequestSource,
  PortalRequestSummary,
  PortalUserRole,
} from "@/lib/portal-types";
import { getMongoDatabase } from "@/lib/server/mongodb";
import { sendAdminNotificationEmail, sendConfiguredEmail } from "@/lib/server/admin-notifications";

type NotificationStatus = "pending" | "sent" | "failed";

type PortalRequestDocument = {
  _id?: ObjectId;
  kind: PortalRequestKind;
  source: PortalRequestSource;
  fullName: string;
  email: string;
  phone?: string;
  role?: PortalUserRole;
  clientId?: string;
  userId?: string;
  subject: string;
  message: string;
  notificationStatus: NotificationStatus;
  notificationError?: string;
  notificationSentAt?: Date;
  lastAdminReplyAt?: Date;
  createdAt: Date;
  updatedAt: Date;
};

let portalRequestIndexesPromise: Promise<void> | null = null;

export class PortalRequestAdminActionError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "PortalRequestAdminActionError";
  }
}

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function normalizeText(value: string) {
  return value.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getPortalRequestLabel(kind: PortalRequestKind) {
  switch (kind) {
    case "access-request":
      return "New portal access request";
    case "password-reset":
      return "Password help request";
    case "email-recovery":
      return "Email recovery request";
    default:
      return "Portal support message";
  }
}

function buildPortalRequestHtml(document: PortalRequestDocument, submissionId: string) {
  const fields = [
    ["Request Type", getPortalRequestLabel(document.kind)],
    ["Source", document.source === "portal-user" ? "Portal user" : "Public portal page"],
    ["Submitted By", document.fullName],
    ["Email", document.email],
    ["Phone", document.phone ?? "Not provided"],
    ["Role", document.role ?? "Not provided"],
    ["Client ID", document.clientId ?? "Not provided"],
    ["Subject", document.subject],
    ["Message", document.message],
  ];

  const rows = fields
    .map(
      ([label, value]) =>
        `<tr><td style="padding:12px 16px;font-weight:600;color:#0f172a;border-top:1px solid #e2e8f0;vertical-align:top;">${escapeHtml(
          label,
        )}</td><td style="padding:12px 16px;color:#334155;border-top:1px solid #e2e8f0;white-space:pre-wrap;">${escapeHtml(
          value,
        )}</td></tr>`,
    )
    .join("");

  return [
    '<div style="font-family:Arial,sans-serif;background:#f8fafc;padding:24px;color:#0f172a;">',
    '<div style="max-width:720px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:18px;overflow:hidden;">',
    '<div style="padding:24px 24px 12px;background:linear-gradient(135deg,#eff6ff,#ecfdf5);">',
    '<h1 style="margin:0;font-size:22px;">FEZA Portal Request</h1>',
    `<p style="margin:12px 0 0;color:#334155;line-height:1.6;">${escapeHtml(getPortalRequestLabel(document.kind))} submitted through the FEZA portal workflow.</p>`,
    '</div>',
    '<div style="padding:0 24px 24px;">',
    '<p style="margin:20px 0 0;color:#475569;line-height:1.6;">',
    `Request ID: <strong>${escapeHtml(submissionId)}</strong><br />`,
    `Submitted At: <strong>${escapeHtml(document.createdAt.toISOString())}</strong>`,
    '</p>',
    '<table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;margin-top:20px;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">',
    rows,
    '</table>',
    '</div>',
    '</div>',
    '</div>',
  ].join("");
}

function buildPortalReplyHtml({
  request,
  subject,
  message,
}: {
  request: PortalRequestDocument;
  subject: string;
  message: string;
}) {
  return [
    '<div style="font-family:Arial,sans-serif;background:#f8fafc;padding:24px;color:#0f172a;">',
    '<div style="max-width:720px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:18px;overflow:hidden;">',
    '<div style="padding:24px;background:linear-gradient(135deg,#eff6ff,#ecfdf5);">',
    `<h1 style="margin:0;font-size:22px;">${escapeHtml(subject)}</h1>`,
    `<p style="margin:12px 0 0;color:#334155;line-height:1.6;">Hello ${escapeHtml(request.fullName)},</p>`,
    '</div>',
    '<div style="padding:24px;color:#334155;line-height:1.7;white-space:pre-wrap;">',
    escapeHtml(message),
    '<p style="margin:24px 0 0;color:#64748b;line-height:1.6;">',
    `Original request: ${escapeHtml(request.subject)}<br />`,
    `Request received: ${escapeHtml(request.createdAt.toISOString())}`,
    '</p>',
    '</div>',
    '</div>',
    '</div>',
  ].join("");
}

async function getPortalRequestCollection() {
  const database = await getMongoDatabase();
  const collection = database.collection<PortalRequestDocument>("portalRequests");
  await ensurePortalRequestIndexes(collection);
  return collection;
}

async function getPortalRequestById(requestId: string) {
  if (!ObjectId.isValid(requestId)) {
    throw new PortalRequestAdminActionError(400, "That portal request could not be found.");
  }

  const collection = await getPortalRequestCollection();
  const objectId = new ObjectId(requestId);
  const request = await collection.findOne({ _id: objectId });

  if (!request) {
    throw new PortalRequestAdminActionError(404, "That portal request could not be found.");
  }

  return {
    collection,
    objectId,
    request,
  };
}

async function ensurePortalRequestIndexes(collection: Collection<PortalRequestDocument>) {
  if (!portalRequestIndexesPromise) {
    portalRequestIndexesPromise = Promise.all([
      collection.createIndex({ createdAt: -1 }),
      collection.createIndex({ kind: 1, createdAt: -1 }),
      collection.createIndex({ email: 1, createdAt: -1 }),
      collection.createIndex({ role: 1, createdAt: -1 }),
      collection.createIndex({ notificationStatus: 1, createdAt: -1 }),
    ])
      .then(() => undefined)
      .catch((error) => {
        portalRequestIndexesPromise = null;
        throw error;
      });
  }

  return portalRequestIndexesPromise;
}

async function updateNotificationStatus(
  collection: Collection<PortalRequestDocument>,
  requestId: ObjectId,
  status: NotificationStatus,
  notificationError?: string,
) {
  const updatedAt = new Date();
  let updateDocument: UpdateFilter<PortalRequestDocument>;

  if (status === "sent") {
    updateDocument = {
      $set: {
        notificationStatus: status,
        notificationSentAt: updatedAt,
        updatedAt,
      },
      $unset: {
        notificationError: true,
      },
    };
  } else {
    updateDocument = {
      $set: {
        notificationStatus: status,
        updatedAt,
      },
      $unset: {
        notificationSentAt: true,
      },
    };

    if (notificationError?.trim()) {
      updateDocument.$set = {
        ...updateDocument.$set,
        notificationError: notificationError.slice(0, 500),
      };
    } else {
      updateDocument.$unset = {
        ...updateDocument.$unset,
        notificationError: true,
      };
    }
  }

  await collection.updateOne(
    { _id: requestId },
    updateDocument,
  );
}

async function sendPortalRequestNotification(document: PortalRequestDocument, submissionId: string) {
  await sendAdminNotificationEmail({
    subject: `${getPortalRequestLabel(document.kind)} [${submissionId}]`,
    text: [
      `${getPortalRequestLabel(document.kind)} submitted through the FEZA portal workflow.`,
      "",
      `Request ID: ${submissionId}`,
      `Submitted At: ${document.createdAt.toISOString()}`,
      `Source: ${document.source === "portal-user" ? "Portal user" : "Public portal page"}`,
      `Submitted By: ${document.fullName}`,
      `Email: ${document.email}`,
      `Phone: ${document.phone ?? "Not provided"}`,
      `Role: ${document.role ?? "Not provided"}`,
      `Client ID: ${document.clientId ?? "Not provided"}`,
      `Subject: ${document.subject}`,
      "",
      "Message:",
      document.message,
    ].join("\n"),
    html: buildPortalRequestHtml(document, submissionId),
    replyTo: document.email,
  });
}

export async function createPortalRequest({
  kind,
  source,
  fullName,
  email,
  phone,
  role,
  clientId,
  userId,
  subject,
  message,
}: {
  kind: PortalRequestKind;
  source: PortalRequestSource;
  fullName: string;
  email: string;
  phone?: string;
  role?: PortalUserRole;
  clientId?: string;
  userId?: string;
  subject: string;
  message: string;
}) {
  const collection = await getPortalRequestCollection();
  const createdAt = new Date();
  const normalizedDocument: PortalRequestDocument = {
    kind,
    source,
    fullName: fullName.trim(),
    email: normalizeEmail(email),
    phone: phone?.trim() || undefined,
    role,
    clientId: clientId?.trim() || undefined,
    userId: userId?.trim() || undefined,
    subject: normalizeText(subject),
    message: normalizeText(message),
    notificationStatus: "pending",
    createdAt,
    updatedAt: createdAt,
  };

  const insertResult = await collection.insertOne(normalizedDocument);
  const submissionId = insertResult.insertedId.toHexString();

  try {
    await sendPortalRequestNotification(normalizedDocument, submissionId);
    await updateNotificationStatus(collection, insertResult.insertedId, "sent");
    return {
      requestId: submissionId,
      notificationStatus: "sent" as const,
    };
  } catch (error) {
    const messageText = error instanceof Error ? error.message : "Admin notification failed.";
    await updateNotificationStatus(collection, insertResult.insertedId, "failed", messageText);
    console.error("[portal-requests] request stored but notification failed.", messageText);
    return {
      requestId: submissionId,
      notificationStatus: "failed" as const,
    };
  }
}

export async function getRecentPortalRequests(limit = 10): Promise<PortalRequestSummary[]> {
  const collection = await getPortalRequestCollection();
  const documents = await collection.find({}).sort({ createdAt: -1 }).limit(limit).toArray();

  return documents.map((document) => ({
    id: document._id?.toHexString() ?? `${document.email}:${document.createdAt.toISOString()}`,
    kind: document.kind,
    source: document.source,
    fullName: document.fullName,
    email: document.email,
    phone: document.phone,
    role: document.role,
    clientId: document.clientId,
    subject: document.subject,
    message: document.message,
    notificationStatus: document.notificationStatus,
    lastAdminReplyAt: document.lastAdminReplyAt?.toISOString(),
    createdAt: document.createdAt.toISOString(),
  }));
}

export async function getPortalRequestCount() {
  const collection = await getPortalRequestCollection();
  return collection.countDocuments({});
}

export async function getUnrepliedPortalRequestCount() {
  const collection = await getPortalRequestCollection();
  return collection.countDocuments({
    lastAdminReplyAt: {
      $exists: false,
    },
  });
}

export async function getPortalRequestsPage(page = 1, pageSize = 10) {
  const collection = await getPortalRequestCollection();
  const totalCount = await collection.countDocuments({});
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  const skip = (currentPage - 1) * pageSize;
  const documents = await collection.find({}).sort({ createdAt: -1 }).skip(skip).limit(pageSize).toArray();

  return {
    requests: documents.map((document) => ({
      id: document._id?.toHexString() ?? `${document.email}:${document.createdAt.toISOString()}`,
      kind: document.kind,
      source: document.source,
      fullName: document.fullName,
      email: document.email,
      phone: document.phone,
      role: document.role,
      clientId: document.clientId,
      subject: document.subject,
      message: document.message,
      notificationStatus: document.notificationStatus,
      lastAdminReplyAt: document.lastAdminReplyAt?.toISOString(),
      createdAt: document.createdAt.toISOString(),
    } satisfies PortalRequestSummary)),
    totalCount,
    totalPages,
    currentPage,
    pageSize,
  };
}

export async function sendPortalRequestReplyByAdmin(
  requestId: string,
  payload: {
    subject: string;
    message: string;
  },
) {
  const { collection, objectId, request } = await getPortalRequestById(requestId);
  const subject = normalizeText(payload.subject);
  const message = normalizeText(payload.message);

  await sendConfiguredEmail({
    to: request.email,
    subject,
    text: [
      `Hello ${request.fullName},`,
      "",
      message,
      "",
      `Original FEZA request: ${request.subject}`,
      `Received: ${request.createdAt.toISOString()}`,
    ].join("\n"),
    html: buildPortalReplyHtml({
      request,
      subject,
      message,
    }),
  });

  const repliedAt = new Date();
  await collection.updateOne(
    { _id: objectId },
    {
      $set: {
        lastAdminReplyAt: repliedAt,
        updatedAt: repliedAt,
      },
    },
  );

  return {
    email: request.email,
    fullName: request.fullName,
    repliedAt: repliedAt.toISOString(),
  };
}

export async function deletePortalRequestByAdmin(requestId: string) {
  const { collection, objectId, request } = await getPortalRequestById(requestId);
  await collection.deleteOne({ _id: objectId });

  return {
    email: request.email,
    fullName: request.fullName,
    subject: request.subject,
  };
}

export async function deleteAllPortalRequestsByAdmin() {
  const collection = await getPortalRequestCollection();
  const totalCount = await collection.countDocuments({});

  if (totalCount === 0) {
    return {
      deletedCount: 0,
    };
  }

  const result = await collection.deleteMany({});

  return {
    deletedCount: result.deletedCount ?? 0,
  };
}

export async function getRecentPortalRequestActivities(limit = 12): Promise<PortalAdminActivityItem[]> {
  const collection = await getPortalRequestCollection();
  const documents = await collection.find({}).sort({ createdAt: -1 }).limit(limit).toArray();

  return documents.map((document) => ({
    id: `request:${document._id?.toHexString() ?? document.createdAt.toISOString()}`,
    kind: "request",
    title: getPortalRequestLabel(document.kind),
    description: `${document.fullName} submitted "${document.subject}" from ${document.source === "portal-user" ? "the portal" : "the public portal page"}.`,
    createdAt: document.createdAt.toISOString(),
  }));
}