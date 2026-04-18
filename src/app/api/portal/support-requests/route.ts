import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { requirePortalApiSession } from "@/lib/server/portal-auth";
import { createPortalRequest } from "@/lib/server/portal-requests";

export const runtime = "nodejs";

const supportRequestSchema = z
  .object({
    requestType: z.enum(["support", "password-reset", "email-recovery"]),
    subject: z.string().trim().min(4, "Add a short subject.").max(120, "Subject is too long."),
    message: z.string().trim().min(10, "Please include a short message.").max(2000, "Message is too long."),
    phone: z
      .string()
      .trim()
      .max(24, "Phone number is too long.")
      .refine((value) => value === "" || (/^[+\d()\-\s]+$/.test(value) && value.replace(/\D/g, "").length >= 7), {
        message: "Please provide a valid phone number.",
      }),
  })
  .strict();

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

export async function POST(request: NextRequest) {
  try {
    const session = await requirePortalApiSession(request, ["client", "staff", "admin"]);
    const contentType = request.headers.get("content-type")?.toLowerCase() || "";

    if (!contentType.includes("application/json")) {
      return createJsonResponse("Please submit the request in JSON format.", 415);
    }

    const rawBody = (await request.json()) as unknown;
    const payload = supportRequestSchema.parse(rawBody);

    const result = await createPortalRequest({
      kind: payload.requestType,
      source: "portal-user",
      fullName: session.fullName,
      email: session.email,
      phone: payload.phone || undefined,
      role: session.role,
      clientId: session.clientId,
      userId: session.userId,
      subject: payload.subject,
      message: payload.message,
    });

    if (result.notificationStatus === "failed") {
      return createJsonResponse(
        "Your message was saved securely. FEZA can still review it even though email delivery needs attention.",
        202,
      );
    }

    return createJsonResponse("Your message was sent to the FEZA admin team.", 200);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return createJsonResponse(error.issues[0]?.message ?? "Please review the request details.", 400);
    }

    console.error("[portal] support request failed.", error);
    return createJsonResponse("We could not send your message right now. Please try again shortly.", 500);
  }
}