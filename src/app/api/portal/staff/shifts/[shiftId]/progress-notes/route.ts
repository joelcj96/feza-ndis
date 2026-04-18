import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { PortalApiAuthError, requirePortalApiSession } from "@/lib/server/portal-auth";
import { PortalStaffActionError, addStaffProgressNoteByEmail } from "@/lib/server/portal-staff";

export const runtime = "nodejs";

const progressNoteSchema = z
  .object({
    note: z.string().trim().min(6, "Please enter a progress note.").max(2000, "Progress note is too long."),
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
    const payload = progressNoteSchema.parse(rawBody);
    const { shiftId } = await context.params;
    const result = await addStaffProgressNoteByEmail(
      session.email,
      session.fullName,
      shiftId,
      payload.note,
      payload.clientCapturedAt,
      payload.clientActionId,
    );

    return createJsonResponse(result, 200);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return createJsonResponse({ message: error.issues[0]?.message ?? "Please review the progress note." }, 400);
    }

    if (error instanceof PortalApiAuthError || error instanceof PortalStaffActionError) {
      return createJsonResponse({ message: error.message }, error.status);
    }

    console.error("[portal] progress note upload failed.", error);
    return createJsonResponse({ message: "We could not save the progress note right now." }, 500);
  }
}