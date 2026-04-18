import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { recordPortalAdminActivity } from "@/lib/server/portal-admin-activity";
import { requirePortalApiSession } from "@/lib/server/portal-auth";
import { createPortalBookingByAdmin, PortalAdminRecordError } from "@/lib/server/portal-data";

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

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ clientId: string }> },
) {
  try {
    const session = await requirePortalApiSession(request, ["admin"]);
    const contentType = request.headers.get("content-type")?.toLowerCase() || "";

    if (!contentType.includes("application/json")) {
      return createJsonResponse("Please submit the booking details in JSON format.", 415);
    }

    const { clientId } = await context.params;
    const rawBody = (await request.json()) as unknown;
    const payload = bookingSchema.parse(rawBody);
    const booking = await createPortalBookingByAdmin({
      clientId,
      ...payload,
    });

    void recordPortalAdminActivity({
      kind: "shift",
      title: `Booking created for ${booking.clientName}`,
      description: `${session.fullName} created ${booking.service} for ${booking.clientName}.`,
    }).catch((error) => {
      console.error("[portal] booking create activity log failed.", error);
    });

    return createJsonResponse("Booking created successfully.", 201);
  } catch (error) {
    if (error instanceof PortalAdminRecordError) {
      return createJsonResponse(error.message, error.status);
    }

    if (error instanceof z.ZodError) {
      return createJsonResponse(error.issues[0]?.message ?? "Review the booking details and try again.", 400);
    }

    console.error("[portal] booking create failed.", error);
    return createJsonResponse("We could not create that booking right now.", 500);
  }
}