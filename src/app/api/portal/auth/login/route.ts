import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { authenticatePortalUser, createPortalSessionCookie, getPortalHomePathForRole } from "@/lib/server/portal-auth";

export const runtime = "nodejs";

const loginSchema = z
  .object({
    email: z.string().trim().email("Please enter a valid email address.").max(254),
    password: z.string().min(8, "Please enter your portal password.").max(200),
  })
  .strict();

function createJsonResponse(message: string, status: number, extra?: Record<string, string>) {
  return NextResponse.json(
    { message, ...extra },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type")?.toLowerCase() || "";

    if (!contentType.includes("application/json")) {
      return createJsonResponse("Please submit login details in JSON format.", 415);
    }

    const rawBody = (await request.json()) as unknown;
    const credentials = loginSchema.parse(rawBody);
    const session = await authenticatePortalUser(credentials.email, credentials.password);

    if (!session) {
      return createJsonResponse("Invalid email or password.", 401);
    }

    const response = createJsonResponse("Signed in successfully.", 200, {
      redirectTo: getPortalHomePathForRole(session.role),
      role: session.role,
    });
    response.cookies.set(await createPortalSessionCookie(session));
    return response;
  } catch (error) {
    if (error instanceof z.ZodError) {
      return createJsonResponse(error.issues[0]?.message ?? "Please review your login details.", 400);
    }

    console.error("[portal] login failed.", error);
    return createJsonResponse("We could not sign you in right now. Please try again shortly.", 500);
  }
}