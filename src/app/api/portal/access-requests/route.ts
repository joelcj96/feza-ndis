import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { createPortalRequest } from "@/lib/server/portal-requests";

export const runtime = "nodejs";

const accessRequestSchema = z
  .object({
    fullName: z.string().trim().min(2, "Please enter your full name.").max(100, "Full name is too long."),
    email: z.string().trim().email("Please enter a valid email address.").max(254),
    phone: z
      .string()
      .trim()
      .max(24, "Phone number is too long.")
      .refine((value) => value === "" || (/^[+\d()\-\s]+$/.test(value) && value.replace(/\D/g, "").length >= 7), {
        message: "Please provide a valid phone number.",
      }),
    requestType: z.enum(["access-request", "password-reset", "email-recovery"]),
    message: z.string().trim().min(10, "Tell FEZA what you need help with.").max(2000, "Message is too long."),
    companyWebsite: z.string().optional().default(""),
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

function getSubject(kind: z.infer<typeof accessRequestSchema>["requestType"], fullName: string) {
  switch (kind) {
    case "password-reset":
      return `Password help request from ${fullName}`;
    case "email-recovery":
      return `Email recovery request from ${fullName}`;
    default:
      return `Portal access request from ${fullName}`;
  }
}

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type")?.toLowerCase() || "";

    if (!contentType.includes("application/json")) {
      return createJsonResponse("Please submit the request in JSON format.", 415);
    }

    const rawBody = (await request.json()) as unknown;
    const payload = accessRequestSchema.parse(rawBody);

    if (payload.companyWebsite.trim()) {
      return createJsonResponse("Your request has been received and FEZA will review it shortly.", 200);
    }

    const result = await createPortalRequest({
      kind: payload.requestType,
      source: "public",
      fullName: payload.fullName,
      email: payload.email,
      phone: payload.phone || undefined,
      subject: getSubject(payload.requestType, payload.fullName),
      message: payload.message,
    });

    if (result.notificationStatus === "failed") {
      return createJsonResponse(
        "Your request was saved securely. FEZA will still be able to review it even though email delivery needs attention.",
        202,
      );
    }

    return createJsonResponse("Your request has been sent to FEZA. An admin will review it and follow up.", 200);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return createJsonResponse(error.issues[0]?.message ?? "Please review the request details.", 400);
    }

    console.error("[portal] access request failed.", error);
    return createJsonResponse("We could not submit your request right now. Please try again shortly.", 500);
  }
}