import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { recordPortalAdminActivity } from "@/lib/server/portal-admin-activity";
import { requirePortalApiSession } from "@/lib/server/portal-auth";
import {
  deletePortalShiftByAdmin,
  PortalAdminShiftError,
  updatePortalShiftByAdmin,
} from "@/lib/server/portal-staff";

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

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ shiftId: string }> },
) {
  try {
    const session = await requirePortalApiSession(request, ["admin"]);
    const contentType = request.headers.get("content-type")?.toLowerCase() || "";

    if (!contentType.includes("application/json")) {
      return createJsonResponse("Please submit the shift update in JSON format.", 415);
    }

    const { shiftId } = await context.params;
    const rawBody = (await request.json()) as unknown;
    const payload = shiftSchema.parse(rawBody);
    const shift = await updatePortalShiftByAdmin(shiftId, payload);

    void recordPortalAdminActivity({
      kind: "shift",
      title: `Shift updated for ${shift.staffName}`,
      description: `${session.fullName} updated ${shift.service} for ${shift.clientName}.`,
    }).catch((error) => {
      console.error("[portal] shift update activity log failed.", error);
    });

    return createJsonResponse("Shift updated successfully.", 200);
  } catch (error) {
    if (error instanceof PortalAdminShiftError) {
      return createJsonResponse(error.message, error.status);
    }

    if (error instanceof z.ZodError) {
      return createJsonResponse(error.issues[0]?.message ?? "Review the shift details and try again.", 400);
    }

    console.error("[portal] shift update failed.", error);
    return createJsonResponse("We could not update that shift right now.", 500);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ shiftId: string }> },
) {
  try {
    const session = await requirePortalApiSession(request, ["admin"]);
    const { shiftId } = await context.params;
    const deletedShift = await deletePortalShiftByAdmin(shiftId);

    void recordPortalAdminActivity({
      kind: "delete",
      title: `Shift removed for ${deletedShift.staffName}`,
      description: `${session.fullName} removed ${deletedShift.service} for ${deletedShift.clientName}.`,
    }).catch((error) => {
      console.error("[portal] shift delete activity log failed.", error);
    });

    return createJsonResponse("Shift deleted successfully.", 200);
  } catch (error) {
    if (error instanceof PortalAdminShiftError) {
      return createJsonResponse(error.message, error.status);
    }

    console.error("[portal] shift delete failed.", error);
    return createJsonResponse("We could not delete that shift right now.", 500);
  }
}