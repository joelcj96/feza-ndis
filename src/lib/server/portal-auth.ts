import "server-only";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { SignJWT, jwtVerify } from "jose";

import type { PortalSession, PortalUserRole } from "@/lib/portal-types";
import { findPortalUserByEmail, updatePortalUserLogin } from "@/lib/server/portal-data";

const portalSessionCookieName = "feza_portal_session";
const fallbackPasswordHash = "$2b$10$7EqJtq98hPqEX7fNZaFWoO.Hc7H6czS4QhIwTZPIYOvTo95OfzmiK";

export class PortalApiAuthError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "PortalApiAuthError";
  }
}

type PortalSessionTokenPayload = {
  clientId: string;
  role: PortalUserRole;
  fullName: string;
  email: string;
};

function parsePositiveIntegerEnv(name: string, fallback: number) {
  const rawValue = process.env[name]?.trim();

  if (!rawValue) {
    return fallback;
  }

  const parsedValue = Number.parseInt(rawValue, 10);

  if (!Number.isInteger(parsedValue) || parsedValue <= 0) {
    throw new Error(`${name} must be a positive integer.`);
  }

  return parsedValue;
}

function getPortalAuthSecret() {
  const secret = process.env.PORTAL_AUTH_SECRET?.trim();

  if (!secret || secret.length < 32) {
    throw new Error("PORTAL_AUTH_SECRET must be configured with at least 32 characters.");
  }

  return new TextEncoder().encode(secret);
}

function getPortalSessionMaxAgeSeconds() {
  const maxAgeDays = parsePositiveIntegerEnv("PORTAL_SESSION_MAX_AGE_DAYS", 7);
  return maxAgeDays * 24 * 60 * 60;
}

function buildPortalSessionCookie(value: string, maxAge = getPortalSessionMaxAgeSeconds()) {
  return {
    name: portalSessionCookieName,
    value,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

async function signPortalSession(session: PortalSession) {
  const maxAgeDays = parsePositiveIntegerEnv("PORTAL_SESSION_MAX_AGE_DAYS", 7);

  return new SignJWT({
    clientId: session.clientId,
    role: session.role,
    fullName: session.fullName,
    email: session.email,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(session.userId)
    .setIssuedAt()
    .setExpirationTime(`${maxAgeDays}d`)
    .sign(getPortalAuthSecret());
}

async function verifyPortalSession(token: string | undefined): Promise<PortalSession | null> {
  if (!token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify<PortalSessionTokenPayload>(token, getPortalAuthSecret(), {
      algorithms: ["HS256"],
    });

    if (!payload.sub || !payload.clientId || !payload.role || !payload.fullName || !payload.email) {
      return null;
    }

    return {
      userId: payload.sub,
      clientId: payload.clientId,
      role: payload.role,
      fullName: payload.fullName,
      email: payload.email,
    };
  } catch {
    return null;
  }
}

function hasRequiredRole(role: PortalUserRole, allowedRoles: PortalUserRole[]) {
  return allowedRoles.includes(role);
}

export function getPortalHomePathForRole(role: PortalUserRole) {
  switch (role) {
    case "staff":
      return "/portal/staff";
    case "admin":
      return "/portal/admin";
    default:
      return "/portal";
  }
}

export async function authenticatePortalUser(email: string, password: string): Promise<PortalSession | null> {
  const user = await findPortalUserByEmail(email);
  const passwordHash = user?.passwordHash ?? fallbackPasswordHash;
  const isPasswordValid = await bcrypt.compare(password, passwordHash);

  if (!user || !isPasswordValid) {
    return null;
  }

  await updatePortalUserLogin(user._id);

  return {
    userId: user._id?.toHexString() ?? user.clientId,
    clientId: user.clientId,
    role: user.role,
    fullName: user.fullName,
    email: user.email,
  };
}

export async function createPortalSessionCookie(session: PortalSession) {
  const token = await signPortalSession(session);
  return buildPortalSessionCookie(token);
}

export function clearPortalSessionCookie() {
  return buildPortalSessionCookie("", 0);
}

export async function getPortalSessionFromCookieStore() {
  const cookieStore = await cookies();
  return verifyPortalSession(cookieStore.get(portalSessionCookieName)?.value);
}

export async function getPortalSessionFromRequest(request: NextRequest) {
  return verifyPortalSession(request.cookies.get(portalSessionCookieName)?.value);
}

export async function requirePortalPageSession(allowedRoles: PortalUserRole[] = ["client"]) {
  const session = await getPortalSessionFromCookieStore();

  if (!session) {
    redirect("/portal/login");
  }

  if (!hasRequiredRole(session.role, allowedRoles)) {
    redirect(getPortalHomePathForRole(session.role));
  }

  return session;
}

export async function requirePortalApiSession(
  request: NextRequest,
  allowedRoles: PortalUserRole[] = ["client"],
) {
  const session = await getPortalSessionFromRequest(request);

  if (!session) {
    throw new PortalApiAuthError(401, "Please sign in to access the client portal.");
  }

  if (!hasRequiredRole(session.role, allowedRoles)) {
    throw new PortalApiAuthError(403, "You do not have permission to access this portal resource.");
  }

  return session;
}