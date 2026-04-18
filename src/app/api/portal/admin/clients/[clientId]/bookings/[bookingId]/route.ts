import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { recordPortalAdminActivity } from "@/lib/server/portal-admin-activity";
import { requirePortalApiSession } from "@/lib/server/portal-auth";
import {
  deletePortalBookingByAdmin,
  PortalAdminRecordError,
  updatePortalBookingByAdmin,
} from "@/lib/server/portal-data";

export const runtime = "nodejs";

const bookingSchema = z.object({
  service: z.string().trim().min(2, "Enter the service name.").max(120, "Service name is too long."),
  startAt: z.string().trim().min(1, "Select the booking start time."),
  endAt: z.string().trim().min(1, "Select the booking end time."),
  location: z.string().trim().min(2, "Enter the booking location.").max(160, "Location is too long."),
  status: z.enum(["confirmed", "scheduled", "completed"]),
  notes: z.string().trim().max(800, "Notes are too long.").optional().default(""),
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
  context: { params: Promise<{ clientId: string; bookingId: string }> },
) {
  try {
    const session = await requirePortalApiSession(request, ["admin"]);
    const contentType = request.headers.get("content-type")?.toLowerCase() || "";

    if (!contentType.includes("application/json")) {
      return createJsonResponse("Please submit the booking update in JSON format.", 415);
    }

    const { clientId, bookingId } = await context.params;
    const rawBody = (await request.json()) as unknown;
    const payload = bookingSchema.parse(rawBody);
    const booking = await updatePortalBookingByAdmin(clientId, bookingId, payload);

    void recordPortalAdminActivity({
      kind: "shift",
      title: `Booking updated for ${booking.clientName}`,
      description: `${session.fullName} updated ${booking.service} for ${booking.clientName}.`,
    }).catch((error) => {
      console.error("[portal] booking update activity log failed.", error);
    });

    return createJsonResponse("Booking updated successfully.", 200);
  } catch (error) {
    if (error instanceof PortalAdminRecordError) {
      return createJsonResponse(error.message, error.status);
    }

    if (error instanceof z.ZodError) {
      return createJsonResponse(error.issues[0]?.message ?? "Review the booking details and try again.", 400);
    }

    console.error("[portal] booking update failed.", error);
    return createJsonResponse("We could not update that booking right now.", 500);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ clientId: string; bookingId: string }> },
) {
  try {
    const session = await requirePortalApiSession(request, ["admin"]);
    const { clientId, bookingId } = await context.params;
    const booking = await deletePortalBookingByAdmin(clientId, bookingId);

    void recordPortalAdminActivity({
      kind: "delete",
      title: `Booking removed for ${booking.clientName}`,
      description: `${session.fullName} removed ${booking.service} from ${booking.clientName}.`,
    }).catch((error) => {
      console.error("[portal] booking delete activity log failed.", error);
    });

    return createJsonResponse("Booking deleted successfully.", 200);
  } catch (error) {
    if (error instanceof PortalAdminRecordError) {
      return createJsonResponse(error.message, error.status);
    }

    console.error("[portal] booking delete failed.", error);
    return createJsonResponse("We could not delete that booking right now.", 500);
  }
}