import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { PortalApiAuthError, requirePortalApiSession } from "@/lib/server/portal-auth";
import { PortalStaffActionError, addStaffIncidentByEmail } from "@/lib/server/portal-staff";

export const runtime = "nodejs";

const incidentSchema = z
  .object({
    summary: z.string().trim().min(6, "Please enter an incident summary.").max(1500, "Incident summary is too long."),
    severity: z.enum(["low", "medium", "high"]),
    clientCapturedAt: z.string().datetime().optional(),
    clientActionId: z.string().trim().min(8).max(120).optional(),
  })
  .strict();

function createJsonResponse(payload: object, status: number) {
  return NextResponse.json(payload, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ shiftId: string }> },
) {
  try {
    const session = await requirePortalApiSession(request, ["staff"]);
    const rawBody = (await request.json()) as unknown;
    const payload = incidentSchema.parse(rawBody);
    const { shiftId } = await context.params;
    const shift = await addStaffIncidentByEmail(
      session.email,
      session.fullName,
      shiftId,
      payload.summary,
      payload.severity,
      payload.clientCapturedAt,
      payload.clientActionId,
    );

    return createJsonResponse({ shift }, 200);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return createJsonResponse({ message: error.issues[0]?.message ?? "Please review the incident details." }, 400);
    }

    if (error instanceof PortalApiAuthError || error instanceof PortalStaffActionError) {
      return createJsonResponse({ message: error.message }, error.status);
    }

    console.error("[portal] incident report failed.", error);
    return createJsonResponse({ message: "We could not submit the incident right now." }, 500);
  }
}