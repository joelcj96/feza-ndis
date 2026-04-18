import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { PortalApiAuthError, requirePortalApiSession } from "@/lib/server/portal-auth";
import { PortalStaffActionError, setStaffShiftDecisionByEmail } from "@/lib/server/portal-staff";

export const runtime = "nodejs";

const decisionSchema = z
  .object({
    decision: z.enum(["accepted", "rejected"]),
    clientCapturedAt: z.string().datetime().optional(),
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
    const payload = decisionSchema.parse(rawBody);
    const { shiftId } = await context.params;
    const shift = await setStaffShiftDecisionByEmail(
      session.email,
      shiftId,
      payload.decision,
      payload.clientCapturedAt,
    );

    return createJsonResponse({ shift }, 200);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return createJsonResponse({ message: error.issues[0]?.message ?? "Please review the shift decision." }, 400);
    }

    if (error instanceof PortalApiAuthError || error instanceof PortalStaffActionError) {
      return createJsonResponse({ message: error.message }, error.status);
    }

    console.error("[portal] staff shift decision failed.", error);
    return createJsonResponse({ message: "We could not update the shift right now." }, 500);
  }
}