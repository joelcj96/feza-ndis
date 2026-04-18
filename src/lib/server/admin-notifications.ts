import "server-only";

import nodemailer from "nodemailer";

import { getMongoDatabase } from "@/lib/server/mongodb";

type MailerCache = {
  cacheKey: string;
  transporter: nodemailer.Transporter;
};

let mailerCache: MailerCache | undefined;

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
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

function parseBooleanEnv(name: string, fallback: boolean) {
  const rawValue = process.env[name];

  if (!rawValue) {
    return fallback;
  }

  const normalizedValue = rawValue.trim().toLowerCase();

  if (["1", "true", "yes"].includes(normalizedValue)) {
    return true;
  }

  if (["0", "false", "no"].includes(normalizedValue)) {
    return false;
  }

  throw new Error(`${name} must be true or false.`);
}

function getMailerConfiguration() {
  const host = process.env.SMTP_HOST?.trim();
  const port = parsePositiveIntegerEnv("SMTP_PORT", 587);
  const secure = parseBooleanEnv("SMTP_SECURE", port === 465);
  const user = process.env.SMTP_USER?.trim();
  const password = process.env.SMTP_PASSWORD;
  const from = process.env.SMTP_FROM?.trim() || user;

  if (!host || !user || !password || !from) {
    throw new Error("SMTP_HOST, SMTP_USER, SMTP_PASSWORD, and SMTP_FROM must be configured.");
  }

  return { host, port, secure, user, password, from };
}

function getTransporter() {
  const configuration = getMailerConfiguration();
  const cacheKey = [
    configuration.host,
    configuration.port,
    configuration.secure,
    configuration.user,
    configuration.from,
  ].join("|");

  if (!mailerCache || mailerCache.cacheKey !== cacheKey) {
    mailerCache = {
      cacheKey,
      transporter: nodemailer.createTransport({
        host: configuration.host,
        port: configuration.port,
        secure: configuration.secure,
        auth: {
          user: configuration.user,
          pass: configuration.password,
        },
      }),
    };
  }

  return {
    ...configuration,
    transporter: mailerCache.transporter,
  };
}

export async function getAdminNotificationRecipients() {
  const recipients = new Set<string>();
  const configuredRecipients = process.env.ADMIN_NOTIFICATION_EMAIL
    ?.split(/[;,]/)
    .map((value) => value.trim())
    .filter(Boolean);

  for (const recipient of configuredRecipients ?? []) {
    recipients.add(normalizeEmail(recipient));
  }

  if (recipients.size > 0) {
    return Array.from(recipients);
  }

  const database = await getMongoDatabase();
  const adminUsers = await database
    .collection<{ email?: string }>("portalUsers")
    .find({ role: "admin" }, { projection: { email: 1 } })
    .toArray();

  for (const adminUser of adminUsers) {
    if (adminUser.email?.trim()) {
      recipients.add(normalizeEmail(adminUser.email));
    }
  }

  if (recipients.size === 0) {
    throw new Error("ADMIN_NOTIFICATION_EMAIL or at least one admin portal account email must be configured.");
  }

  return Array.from(recipients);
}

export async function sendAdminNotificationEmail({
  subject,
  text,
  html,
  replyTo,
}: {
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}) {
  const recipients = await getAdminNotificationRecipients();

  await sendConfiguredEmail({
    to: recipients,
    subject,
    text,
    html,
    replyTo,
  });

  return recipients;
}

export async function sendConfiguredEmail({
  to,
  subject,
  text,
  html,
  replyTo,
}: {
  to: string | string[];
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}) {
  const { transporter, from } = getTransporter();

  await transporter.sendMail({
    from,
    to: Array.isArray(to) ? to.join(", ") : to,
    subject,
    text,
    html,
    replyTo,
  });
}