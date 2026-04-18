import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import {
  PortalCredentialUpdateError,
  portalCredentialUpdateSchema,
  updatePortalUserCredentials,
} from "@/lib/server/portal-accounts";
import { createPortalSessionCookie, requirePortalApiSession } from "@/lib/server/portal-auth";

export const runtime = "nodejs";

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
    const session = await requirePortalApiSession(request, ["client", "staff", "admin"]);
    const contentType = request.headers.get("content-type")?.toLowerCase() || "";

    if (!contentType.includes("application/json")) {
      return createJsonResponse("Please submit account changes in JSON format.", 415);
    }

    const rawBody = (await request.json()) as unknown;
    const payload = portalCredentialUpdateSchema.parse(rawBody);
    const nextSession = await updatePortalUserCredentials(session, payload);

    const response = createJsonResponse("Your portal login details were updated.", 200, {
      email: nextSession.email,
    });
    response.cookies.set(await createPortalSessionCookie(nextSession));
    return response;
  } catch (error) {
    if (error instanceof PortalCredentialUpdateError) {
      return createJsonResponse(error.message, error.status);
    }

    if (error instanceof z.ZodError) {
      return createJsonResponse(error.issues[0]?.message ?? "Review the account details and try again.", 400);
    }

    console.error("[portal] credential update failed.", error);
    return createJsonResponse("We could not update your portal details right now. Please try again shortly.", 500);
  }
}