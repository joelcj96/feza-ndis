import { NextResponse } from "next/server";
import { ObjectId, type Collection, type UpdateFilter } from "mongodb";
import { z } from "zod";

import { sendAdminNotificationEmail } from "@/lib/server/admin-notifications";
import { getMongoDatabase } from "@/lib/server/mongodb";

const contactSchema = z
  .object({
    fullName: z.string().trim().min(2, "Please enter a valid full name.").max(100, "Full name is too long."),
    email: z
      .string()
      .trim()
      .email("Please provide a valid email address.")
      .max(254, "Email address is too long.")
      .transform((value) => value.toLowerCase()),
    phone: z
      .string()
      .trim()
      .min(7, "Please provide a valid phone number.")
      .max(24, "Phone number is too long.")
      .refine((value) => /^[+\d()\-\s]+$/.test(value) && value.replace(/\D/g, "").length >= 7, {
        message: "Please provide a valid phone number.",
      }),
    message: z
      .string()
      .trim()
      .min(10, "Please tell us how FEZA can help.")
      .max(2000, "Message is too long.")
      .transform(normalizeMultilineText),
  })
  .strict();

const referralSchema = z
  .object({
    participantName: z
      .string()
      .trim()
      .min(2, "Please enter the participant name.")
      .max(100, "Participant name is too long."),
    ndisNumber: z
      .string()
      .trim()
      .min(6, "Please enter a valid NDIS number.")
      .max(30, "NDIS number is too long.")
      .refine((value) => /^[A-Za-z0-9\s-]+$/.test(value), { message: "Please enter a valid NDIS number." }),
    requiredServices: z
      .string()
      .trim()
      .min(10, "Please describe the required services.")
      .max(2000, "Required services are too long.")
      .transform(normalizeMultilineText),
    contactDetails: z
      .string()
      .trim()
      .min(8, "Please provide complete contact details.")
      .max(1500, "Contact details are too long.")
      .transform(normalizeMultilineText),
  })
  .strict();

type ContactSubmission = z.infer<typeof contactSchema>;
type ReferralSubmission = z.infer<typeof referralSchema>;

type FormKind = "contact" | "referral";
type NotificationStatus = "pending" | "sent" | "failed";
type SpamTrapFieldName = "companyWebsite";

type SubmissionPayloadMap = {
  contact: ContactSubmission;
  referral: ReferralSubmission;
};

type SubmissionDocument = {
  _id?: ObjectId;
  formType: FormKind;
  payload: ContactSubmission | ReferralSubmission;
  source: "website";
  notificationStatus: NotificationStatus;
  notificationError?: string;
  notificationSentAt?: Date;
  createdAt: Date;
  retentionUntil: Date;
};

type RateLimitDocument = {
  _id?: ObjectId;
  key: string;
  formType: FormKind;
  clientKey: string;
  requestCount: number;
  windowStartedAt: Date;
  expiresAt: Date;
  createdAt: Date;
};

type SubmissionDefinition<TPayload> = {
  schema: z.ZodType<TPayload>;
  invalidJsonMessage: string;
  successMessage: string;
  acceptedMessage: string;
  emailSubject: (submissionId: string) => string;
  buildTextBody: (submissionId: string, payload: TPayload, createdAt: Date) => string;
  buildHtmlBody: (submissionId: string, payload: TPayload, createdAt: Date) => string;
  getReplyTo?: (payload: TPayload) => string | undefined;
};

class SubmissionRequestError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "SubmissionRequestError";
  }
}

const submissionDefinitions: { [K in FormKind]: SubmissionDefinition<SubmissionPayloadMap[K]> } = {
  contact: {
    schema: contactSchema,
    invalidJsonMessage: "Please submit valid contact details.",
    successMessage: "Thank you. Your enquiry has been received and our team will be in touch shortly.",
    acceptedMessage:
      "Thank you. Your enquiry has been securely received and FEZA will review it shortly.",
    emailSubject: (submissionId) => `New FEZA contact enquiry [${submissionId}]`,
    buildTextBody: (submissionId, payload, createdAt) =>
      [
        "A new contact enquiry was submitted through the FEZA website.",
        "",
        `Submission ID: ${submissionId}`,
        `Submitted At: ${createdAt.toISOString()}`,
        "",
        `Full Name: ${payload.fullName}`,
        `Email: ${payload.email}`,
        `Phone: ${payload.phone}`,
        "",
        "Message:",
        payload.message,
      ].join("\n"),
    buildHtmlBody: (submissionId, payload, createdAt) =>
      buildNotificationHtml({
        intro: "A new contact enquiry was submitted through the FEZA website.",
        submissionId,
        createdAt,
        fields: [
          ["Full Name", payload.fullName],
          ["Email", payload.email],
          ["Phone", payload.phone],
          ["Message", payload.message],
        ],
      }),
    getReplyTo: (payload) => payload.email,
  },
  referral: {
    schema: referralSchema,
    invalidJsonMessage: "Please submit valid referral details.",
    successMessage: "Referral received. FEZA Disability Services will review the details and follow up soon.",
    acceptedMessage:
      "Referral received. FEZA Disability Services has securely recorded the details and will review them shortly.",
    emailSubject: (submissionId) => `New FEZA referral [${submissionId}]`,
    buildTextBody: (submissionId, payload, createdAt) =>
      [
        "A new participant referral was submitted through the FEZA website.",
        "",
        `Submission ID: ${submissionId}`,
        `Submitted At: ${createdAt.toISOString()}`,
        "",
        `Participant Name: ${payload.participantName}`,
        `NDIS Number: ${payload.ndisNumber}`,
        "",
        "Required Services:",
        payload.requiredServices,
        "",
        "Contact Details:",
        payload.contactDetails,
      ].join("\n"),
    buildHtmlBody: (submissionId, payload, createdAt) =>
      buildNotificationHtml({
        intro: "A new participant referral was submitted through the FEZA website.",
        submissionId,
        createdAt,
        fields: [
          ["Participant Name", payload.participantName],
          ["NDIS Number", payload.ndisNumber],
          ["Required Services", payload.requiredServices],
          ["Contact Details", payload.contactDetails],
        ],
      }),
    getReplyTo: (payload) => extractEmail(payload.contactDetails),
  },
};

const spamTrapFieldName: SpamTrapFieldName = "companyWebsite";

let indexInitializationPromise: Promise<void> | null = null;
let rateLimitIndexInitializationPromise: Promise<void> | null = null;

function normalizeMultilineText(value: string) {
  return value.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function buildNotificationHtml({
  intro,
  submissionId,
  createdAt,
  fields,
}: {
  intro: string;
  submissionId: string;
  createdAt: Date;
  fields: Array<[label: string, value: string]>;
}) {
  const renderedFields = fields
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
    '<h1 style="margin:0;font-size:22px;">FEZA Website Submission</h1>',
    `  <p style="margin:12px 0 0;color:#334155;line-height:1.6;">${escapeHtml(intro)}</p>`,
    '</div>',
    '<div style="padding:0 24px 24px;">',
    '<p style="margin:20px 0 0;color:#475569;line-height:1.6;">',
    `Submission ID: <strong>${escapeHtml(submissionId)}</strong><br />`,
    `Submitted At: <strong>${escapeHtml(createdAt.toISOString())}</strong>`,
    '</p>',
    '<table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;margin-top:20px;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">',
    renderedFields,
    '</table>',
    '</div>',
    '</div>',
    '</div>',
  ].join("");
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function extractEmail(value: string) {
  const match = value.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  return match?.[0]?.toLowerCase();
}

function parsePositiveIntegerEnv(name: string, fallback: number) {
  const rawValue = process.env[name];

  if (!rawValue) {
    return fallback;
  }

  const parsedValue = Number.parseInt(rawValue, 10);

  if (!Number.isInteger(parsedValue) || parsedValue <= 0) {
    throw new Error(`${name} must be a positive integer.`);
  }

  return parsedValue;
}

function getRetentionUntil(createdAt: Date) {
  const retentionDays = parsePositiveIntegerEnv("FORM_DATA_RETENTION_DAYS", 365);
  const retentionUntil = new Date(createdAt);
  retentionUntil.setUTCDate(retentionUntil.getUTCDate() + retentionDays);
  return retentionUntil;
}

async function getSubmissionCollection() {
  const database = await getMongoDatabase();
  const collection = database.collection<SubmissionDocument>("formSubmissions");
  await ensureIndexes(collection);
  return collection;
}

async function getRateLimitCollection() {
  const database = await getMongoDatabase();
  const collection = database.collection<RateLimitDocument>("formRateLimits");
  await ensureRateLimitIndexes(collection);
  return collection;
}

async function ensureIndexes(collection: Collection<SubmissionDocument>) {
  if (!indexInitializationPromise) {
    indexInitializationPromise = Promise.all([
      collection.createIndex({ formType: 1, createdAt: -1 }),
      collection.createIndex({ notificationStatus: 1, createdAt: -1 }),
      collection.createIndex({ retentionUntil: 1 }, { expireAfterSeconds: 0 }),
    ])
      .then(() => undefined)
      .catch((error) => {
        indexInitializationPromise = null;
        throw error;
      });
  }

  return indexInitializationPromise;
}

async function ensureRateLimitIndexes(collection: Collection<RateLimitDocument>) {
  if (!rateLimitIndexInitializationPromise) {
    rateLimitIndexInitializationPromise = Promise.all([
      collection.createIndex({ key: 1 }, { unique: true }),
      collection.createIndex({ formType: 1, windowStartedAt: -1 }),
      collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ])
      .then(() => undefined)
      .catch((error) => {
        rateLimitIndexInitializationPromise = null;
        throw error;
      });
  }

  return rateLimitIndexInitializationPromise;
}

async function getRequestBody(request: Request, invalidJsonMessage: string) {
  const contentType = request.headers.get("content-type")?.toLowerCase() || "";

  if (!contentType.includes("application/json")) {
    throw new SubmissionRequestError(415, "Please submit the form in JSON format.");
  }

  try {
    const payload = (await request.json()) as unknown;

    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw new SubmissionRequestError(400, invalidJsonMessage);
    }

    return payload as Record<string, unknown>;
  } catch {
    throw new SubmissionRequestError(400, invalidJsonMessage);
  }
}

function getRateLimitConfiguration() {
  return {
    maxRequests: parsePositiveIntegerEnv("FORM_RATE_LIMIT_MAX_REQUESTS", 5),
    windowMinutes: parsePositiveIntegerEnv("FORM_RATE_LIMIT_WINDOW_MINUTES", 30),
  };
}

function getClientIpAddress(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for");

  if (forwardedFor) {
    const firstForwardedIp = forwardedFor
      .split(",")
      .map((value) => value.trim())
      .find(Boolean);

    if (firstForwardedIp) {
      return firstForwardedIp;
    }
  }

  const directIpHeaders = ["cf-connecting-ip", "x-real-ip", "x-client-ip"];

  for (const headerName of directIpHeaders) {
    const value = request.headers.get(headerName)?.trim();

    if (value) {
      return value;
    }
  }

  return "unknown";
}

function getClientKey(request: Request) {
  const ipAddress = getClientIpAddress(request).slice(0, 120);
  const userAgent = request.headers.get("user-agent")?.trim().slice(0, 160) || "unknown";

  if (ipAddress !== "unknown") {
    return `ip:${ipAddress}`;
  }

  return `ua:${userAgent}`;
}

async function enforceRateLimit(kind: FormKind, request: Request, createdAt: Date) {
  const { maxRequests, windowMinutes } = getRateLimitConfiguration();
  const windowMilliseconds = windowMinutes * 60 * 1000;
  const windowStartedAt = new Date(Math.floor(createdAt.getTime() / windowMilliseconds) * windowMilliseconds);
  const expiresAt = new Date(windowStartedAt.getTime() + windowMilliseconds * 2);
  const clientKey = getClientKey(request);
  const rateLimitKey = `${kind}:${clientKey}:${windowStartedAt.getTime()}`;
  const collection = await getRateLimitCollection();

  const rateLimitRecord = await collection.findOneAndUpdate(
    { key: rateLimitKey },
    {
      $setOnInsert: {
        key: rateLimitKey,
        formType: kind,
        clientKey,
        windowStartedAt,
        expiresAt,
        createdAt,
      },
      $inc: {
        requestCount: 1,
      },
    },
    {
      upsert: true,
      returnDocument: "after",
    },
  );

  if ((rateLimitRecord?.requestCount ?? 0) > maxRequests) {
    throw new SubmissionRequestError(
      429,
      "Too many form submissions were received from this connection. Please wait a little while and try again.",
    );
  }
}

function stripSpamTrapField(payload: Record<string, unknown>) {
  const spamTrapValue = payload[spamTrapFieldName];
  const isSpamTrapTriggered =
    typeof spamTrapValue === "string" ? spamTrapValue.trim().length > 0 : Boolean(spamTrapValue);

  const sanitizedPayload = Object.fromEntries(
    Object.entries(payload).filter(([key]) => key !== spamTrapFieldName),
  );

  return {
    isSpamTrapTriggered,
    sanitizedPayload,
  };
}

function getValidationMessage(error: z.ZodError) {
  const [issue] = error.issues;
  return issue?.message || "Please review the submitted form details and try again.";
}

function createJsonResponse(message: string, status: number) {
  return NextResponse.json(
    { message },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

async function updateNotificationStatus(
  collection: Collection<SubmissionDocument>,
  submissionId: ObjectId,
  status: NotificationStatus,
  notificationError?: string,
) {
  let updateDocument: UpdateFilter<SubmissionDocument>;

  if (status === "sent") {
    updateDocument = {
      $set: {
        notificationStatus: status,
        notificationSentAt: new Date(),
      },
      $unset: {
        notificationError: true,
      },
    };
  } else {
    updateDocument = {
      $set: {
        notificationStatus: status,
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
    { _id: submissionId },
    updateDocument,
  );
}

async function sendAdminNotification<TPayload>(
  definition: SubmissionDefinition<TPayload>,
  submissionId: string,
  payload: TPayload,
  createdAt: Date,
) {
  await sendAdminNotificationEmail({
    subject: definition.emailSubject(submissionId),
    text: definition.buildTextBody(submissionId, payload, createdAt),
    html: definition.buildHtmlBody(submissionId, payload, createdAt),
    replyTo: definition.getReplyTo?.(payload),
  });
}

export async function handleFormSubmission<K extends FormKind>(kind: K, request: Request) {
  const definition = submissionDefinitions[kind];

  try {
    const rawBody = await getRequestBody(request, definition.invalidJsonMessage);
    const createdAt = new Date();
    await enforceRateLimit(kind, request, createdAt);

    const { isSpamTrapTriggered, sanitizedPayload } = stripSpamTrapField(rawBody);

    if (isSpamTrapTriggered) {
      return createJsonResponse(definition.successMessage, 200);
    }

    const payload = definition.schema.parse(sanitizedPayload);
    const collection = await getSubmissionCollection();

    const insertResult = await collection.insertOne({
      formType: kind,
      payload,
      source: "website",
      notificationStatus: "pending",
      createdAt,
      retentionUntil: getRetentionUntil(createdAt),
    });

    const submissionId = insertResult.insertedId.toHexString();

    try {
      await sendAdminNotification(definition, submissionId, payload, createdAt);
      await updateNotificationStatus(collection, insertResult.insertedId, "sent");

      return createJsonResponse(definition.successMessage, 200);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Admin notification failed.";

      await updateNotificationStatus(collection, insertResult.insertedId, "failed", message);

      console.error(`[forms] ${kind} submission stored but notification failed.`, message);
      return createJsonResponse(definition.acceptedMessage, 202);
    }
  } catch (error) {
    if (error instanceof SubmissionRequestError) {
      return createJsonResponse(error.message, error.status);
    }

    if (error instanceof z.ZodError) {
      return createJsonResponse(getValidationMessage(error), 400);
    }

    console.error(`[forms] ${kind} submission failed.`, error);
    return createJsonResponse(
      "We could not process your request right now. Please try again or contact FEZA directly if your matter is urgent.",
      500,
    );
  }
}