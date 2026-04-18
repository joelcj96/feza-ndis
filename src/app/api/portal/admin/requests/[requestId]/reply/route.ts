import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { recordPortalAdminActivity } from "@/lib/server/portal-admin-activity";
import { requirePortalApiSession } from "@/lib/server/portal-auth";
import { PortalRequestAdminActionError, sendPortalRequestReplyByAdmin } from "@/lib/server/portal-requests";

export const runtime = "nodejs";

const replySchema = z.object({
  subject: z.string().trim().min(3, "Enter an email subject.").max(200, "Subject is too long."),
  message: z.string().trim().min(6, "Enter a reply message.").max(4000, "Reply message is too long."),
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

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ requestId: string }> },
) {
  try {
    const session = await requirePortalApiSession(request, ["admin"]);
    const contentType = request.headers.get("content-type")?.toLowerCase() || "";

    if (!contentType.includes("application/json")) {
      return createJsonResponse("Please submit the reply in JSON format.", 415);
    }

    const { requestId } = await context.params;
    const rawBody = (await request.json()) as unknown;
    const payload = replySchema.parse(rawBody);
    const result = await sendPortalRequestReplyByAdmin(requestId, payload);

    void recordPortalAdminActivity({
      kind: "reply",
      title: `Reply sent to ${result.fullName}`,
      description: `${session.fullName} emailed ${result.email} about their FEZA request.`,
    }).catch((error) => {
      console.error("[portal] request reply activity log failed.", error);
    });

    return createJsonResponse("Reply sent successfully.", 200, {
      repliedAt: result.repliedAt,
    });
  } catch (error) {
    if (error instanceof PortalRequestAdminActionError) {
      return createJsonResponse(error.message, error.status);
    }

    if (error instanceof z.ZodError) {
      return createJsonResponse(error.issues[0]?.message ?? "Review the reply and try again.", 400);
    }

    console.error("[portal] request reply failed.", error);
    return createJsonResponse("We could not send that reply right now.", 500);
  }
}