import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { recordPortalAdminActivity } from "@/lib/server/portal-admin-activity";
import { requirePortalApiSession } from "@/lib/server/portal-auth";
import { createPortalReportByAdmin, PortalAdminRecordError } from "@/lib/server/portal-data";

export const runtime = "nodejs";

const reportSchema = z.object({
  title: z.string().trim().min(2, "Enter the report title.").max(120, "Report title is too long."),
  periodLabel: z.string().trim().min(2, "Enter the report period.").max(120, "Report period is too long."),
  summary: z.string().trim().min(10, "Enter the report summary.").max(2000, "Report summary is too long."),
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
      return createJsonResponse("Please submit the report details in JSON format.", 415);
    }

    const { clientId } = await context.params;
    const rawBody = (await request.json()) as unknown;
    const payload = reportSchema.parse(rawBody);
    const report = await createPortalReportByAdmin({ clientId, ...payload });

    void recordPortalAdminActivity({
      kind: "account",
      title: `Report created for ${report.clientName}`,
      description: `${session.fullName} created the report ${report.title} for ${report.clientName}.`,
    }).catch((error) => {
      console.error("[portal] report create activity log failed.", error);
    });

    return createJsonResponse("Report created successfully.", 201);
  } catch (error) {
    if (error instanceof PortalAdminRecordError) {
      return createJsonResponse(error.message, error.status);
    }

    if (error instanceof z.ZodError) {
      return createJsonResponse(error.issues[0]?.message ?? "Review the report details and try again.", 400);
    }

    console.error("[portal] report create failed.", error);
    return createJsonResponse("We could not create that report right now.", 500);
  }
}