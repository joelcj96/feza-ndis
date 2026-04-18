import "server-only";

import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import { z } from "zod";

import type { PortalManagedAccountSummary, PortalSession, PortalUserRole } from "@/lib/portal-types";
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

export class PortalCredentialUpdateError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "PortalCredentialUpdateError";
  }
}

export class PortalAccountProvisionError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "PortalAccountProvisionError";
  }
}

export class PortalAccountAdminUpdateError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "PortalAccountAdminUpdateError";
  }
}

export const portalCredentialUpdateSchema = z
  .object({
    currentPassword: z.string().min(8, "Enter your current password.").max(200),
    newEmail: z.union([z.literal(""), z.string().trim().email("Enter a valid new email address.").max(254)]),
    newPassword: z.union([z.literal(""), z.string().min(8, "New password must be at least 8 characters.").max(200)]),
  })
  .strict()
  .superRefine((value, context) => {
    if (!value.newEmail && !value.newPassword) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Add a new email, a new password, or both.",
        path: ["newEmail"],
      });
    }
  });

export const portalAccountProvisionSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter the full name.").max(100, "Full name is too long."),
    email: z.string().trim().email("Enter a valid email address.").max(254),
    password: z.string().min(8, "Temporary password must be at least 8 characters.").max(200),
    role: z.enum(["client", "staff"]),
    clientId: z.string().trim().max(80, "Client ID is too long."),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.role === "client" && !value.clientId.trim()) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select an existing client for client accounts.",
        path: ["clientId"],
      });
    }
  });

export const portalAdminAccountUpdateSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter the full name.").max(100, "Full name is too long."),
    email: z.string().trim().email("Enter a valid email address.").max(254),
    clientId: z.string().trim().min(1, "Enter a client ID.").max(80, "Client ID is too long."),
    newPassword: z.union([z.literal(""), z.string().min(8, "Temporary password must be at least 8 characters.").max(200)]),
  })
  .strict();

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function normalizeClientId(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function buildGeneratedClientId(role: "client" | "staff", email: string) {
  return `${role}-${normalizeClientId(email) || "account"}`;
}

async function getPortalUserCollection() {
  const database = await getMongoDatabase();
  return database.collection<PortalUserDocument>("portalUsers");
}

async function getPortalDashboardCollection() {
  const database = await getMongoDatabase();
  return database.collection<{ clientId: string }>("portalDashboards");
}

export async function updatePortalUserCredentials(
  session: PortalSession,
  payload: z.infer<typeof portalCredentialUpdateSchema>,
) {
  const collection = await getPortalUserCollection();
  const currentUser = await collection.findOne({ emailLower: normalizeEmail(session.email) });

  if (!currentUser) {
    throw new PortalCredentialUpdateError(404, "Your portal account could not be found.");
  }

  const isPasswordValid = await bcrypt.compare(payload.currentPassword, currentUser.passwordHash);

  if (!isPasswordValid) {
    throw new PortalCredentialUpdateError(401, "Your current password is incorrect.");
  }

  const nextEmail = payload.newEmail ? normalizeEmail(payload.newEmail) : currentUser.emailLower;
  const nextPassword = payload.newPassword.trim();

  if (nextEmail === currentUser.emailLower && !nextPassword) {
    throw new PortalCredentialUpdateError(400, "Enter a different email or password to save changes.");
  }

  if (nextEmail !== currentUser.emailLower) {
    const existingUser = await collection.findOne({ emailLower: nextEmail });

    if (existingUser && existingUser._id?.toHexString() !== currentUser._id?.toHexString()) {
      throw new PortalCredentialUpdateError(409, "That email address is already linked to another portal account.");
    }
  }

  const update: Partial<PortalUserDocument> = {
    email: nextEmail,
    emailLower: nextEmail,
    updatedAt: new Date(),
  };

  if (nextPassword) {
    update.passwordHash = await bcrypt.hash(nextPassword, 12);
  }

  await collection.updateOne(
    { _id: currentUser._id },
    {
      $set: update,
    },
  );

  return {
    userId: currentUser._id?.toHexString() ?? session.userId,
    clientId: currentUser.clientId,
    role: currentUser.role,
    fullName: currentUser.fullName,
    email: nextEmail,
  } satisfies PortalSession;
}

export async function createPortalUserAccount(payload: z.infer<typeof portalAccountProvisionSchema>) {
  const collection = await getPortalUserCollection();
  const emailLower = normalizeEmail(payload.email);
  const existingUser = await collection.findOne({ emailLower });

  if (existingUser) {
    throw new PortalAccountProvisionError(409, "That email address already has a portal login.");
  }

  const requestedClientId = payload.clientId.trim();
  const nextClientId = payload.role === "client"
    ? normalizeClientId(requestedClientId)
    : normalizeClientId(requestedClientId) || buildGeneratedClientId("staff", emailLower);

  if (!nextClientId) {
    throw new PortalAccountProvisionError(400, "A valid client ID could not be created from those details.");
  }

  if (payload.role === "client") {
    const dashboards = await getPortalDashboardCollection();
    const dashboard = await dashboards.findOne({ clientId: nextClientId });

    if (!dashboard) {
      throw new PortalAccountProvisionError(
        404,
        "That client ID does not match an existing client dashboard. Choose one from the admin client directory.",
      );
    }
  }

  const now = new Date();
  const passwordHash = await bcrypt.hash(payload.password, 12);

  await collection.insertOne({
    email: emailLower,
    emailLower,
    fullName: payload.fullName.trim(),
    clientId: nextClientId,
    role: payload.role,
    passwordHash,
    createdAt: now,
    updatedAt: now,
  });

  return {
    email: emailLower,
    fullName: payload.fullName.trim(),
    clientId: nextClientId,
    role: payload.role,
  };
}

export async function getManagedPortalAccounts(): Promise<PortalManagedAccountSummary[]> {
  const collection = await getPortalUserCollection();
  const users = await collection
    .find(
      { role: { $in: ["client", "staff"] } },
      {
        projection: {
          fullName: 1,
          email: 1,
          clientId: 1,
          role: 1,
          lastLoginAt: 1,
          createdAt: 1,
        },
      },
    )
    .toArray();

  return users
    .map((user) => ({
      id: user._id?.toHexString() ?? user.emailLower,
      fullName: user.fullName,
      email: user.email,
      clientId: user.clientId,
      role: user.role as "client" | "staff",
      lastLoginAt: user.lastLoginAt?.toISOString(),
      createdAt: user.createdAt.toISOString(),
    }))
    .sort((left, right) => {
      if (left.role !== right.role) {
        return left.role.localeCompare(right.role);
      }

      return left.fullName.localeCompare(right.fullName);
    });
}

export async function updatePortalAccountByAdmin(
  userId: string,
  payload: z.infer<typeof portalAdminAccountUpdateSchema>,
) {
  if (!ObjectId.isValid(userId)) {
    throw new PortalAccountAdminUpdateError(400, "That portal account could not be found.");
  }

  const collection = await getPortalUserCollection();
  const objectId = new ObjectId(userId);
  const currentUser = await collection.findOne({ _id: objectId });

  if (!currentUser || currentUser.role === "admin") {
    throw new PortalAccountAdminUpdateError(404, "That portal account could not be found.");
  }

  const nextEmail = normalizeEmail(payload.email);
  const nextClientId = normalizeClientId(payload.clientId);

  if (!nextClientId) {
    throw new PortalAccountAdminUpdateError(400, "Enter a valid client ID.");
  }

  if (nextEmail !== currentUser.emailLower) {
    const existingUser = await collection.findOne({ emailLower: nextEmail });

    if (existingUser && existingUser._id?.toHexString() !== currentUser._id?.toHexString()) {
      throw new PortalAccountAdminUpdateError(409, "That email address is already linked to another portal account.");
    }
  }

  if (currentUser.role === "client" && nextClientId !== currentUser.clientId) {
    const dashboards = await getPortalDashboardCollection();
    const dashboard = await dashboards.findOne({ clientId: nextClientId });

    if (!dashboard) {
      throw new PortalAccountAdminUpdateError(
        404,
        "That client ID does not match an existing client dashboard. Choose one from the admin client directory.",
      );
    }
  }

  const nextPassword = payload.newPassword.trim();

  if (
    payload.fullName.trim() === currentUser.fullName &&
    nextEmail === currentUser.emailLower &&
    nextClientId === currentUser.clientId &&
    !nextPassword
  ) {
    throw new PortalAccountAdminUpdateError(400, "Change at least one account detail before saving.");
  }

  const update: Partial<PortalUserDocument> = {
    fullName: payload.fullName.trim(),
    email: nextEmail,
    emailLower: nextEmail,
    clientId: nextClientId,
    updatedAt: new Date(),
  };

  if (nextPassword) {
    update.passwordHash = await bcrypt.hash(nextPassword, 12);
  }

  await collection.updateOne(
    { _id: objectId },
    {
      $set: update,
    },
  );

  return {
    id: objectId.toHexString(),
    fullName: update.fullName ?? currentUser.fullName,
    email: update.email ?? currentUser.email,
    clientId: update.clientId ?? currentUser.clientId,
    role: currentUser.role as "client" | "staff",
  };
}