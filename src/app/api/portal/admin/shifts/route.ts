import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { recordPortalAdminActivity } from "@/lib/server/portal-admin-activity";
import { requirePortalApiSession } from "@/lib/server/portal-auth";
import { createPortalShiftByAdmin, PortalAdminShiftError } from "@/lib/server/portal-staff";

export const runtime = "nodejs";

const shiftSchema = z.object({
  staffEmail: z.string().trim().email("Select a valid staff email."),
  clientId: z.string().trim().min(1, "Select a client."),
  service: z.string().trim().min(2, "Enter the service name.").max(120, "Service name is too long."),
  location: z.string().trim().min(2, "Enter the shift location.").max(160, "Location is too long."),
  startAt: z.string().trim().min(1, "Select the shift start time."),
  endAt: z.string().trim().min(1, "Select the shift end time."),
  decision: z.enum(["pending", "accepted", "rejected"]),
}).strict();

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
    const session = await requirePortalApiSession(request, ["admin"]);
    const contentType = request.headers.get("content-type")?.toLowerCase() || "";

    if (!contentType.includes("application/json")) {
      return createJsonResponse("Please submit the shift details in JSON format.", 415);
    }

    const rawBody = (await request.json()) as unknown;
    const payload = shiftSchema.parse(rawBody);
    const shift = await createPortalShiftByAdmin(payload);

    void recordPortalAdminActivity({
      kind: "shift",
      title: `Shift scheduled for ${shift.staffName}`,
      description: `${session.fullName} assigned ${shift.service} for ${shift.clientName}.`,
    }).catch((error) => {
      console.error("[portal] shift create activity log failed.", error);
    });

    return createJsonResponse("Shift created successfully.", 201, {
      shiftId: shift.id,
    });
  } catch (error) {
    if (error instanceof PortalAdminShiftError) {
      return createJsonResponse(error.message, error.status);
    }

    if (error instanceof z.ZodError) {
      return createJsonResponse(error.issues[0]?.message ?? "Review the shift details and try again.", 400);
    }

    console.error("[portal] shift create failed.", error);
    return createJsonResponse("We could not create that shift right now.", 500);
  }
}