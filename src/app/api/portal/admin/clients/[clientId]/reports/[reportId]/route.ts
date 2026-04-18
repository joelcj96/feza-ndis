import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { recordPortalAdminActivity } from "@/lib/server/portal-admin-activity";
import { requirePortalApiSession } from "@/lib/server/portal-auth";
import {
  deletePortalReportByAdmin,
  PortalAdminRecordError,
  updatePortalReportByAdmin,
} from "@/lib/server/portal-data";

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

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ clientId: string; reportId: string }> },
) {
  try {
    const session = await requirePortalApiSession(request, ["admin"]);
    const contentType = request.headers.get("content-type")?.toLowerCase() || "";

    if (!contentType.includes("application/json")) {
      return createJsonResponse("Please submit the report update in JSON format.", 415);
    }

    const { clientId, reportId } = await context.params;
    const rawBody = (await request.json()) as unknown;
    const payload = reportSchema.parse(rawBody);
    const report = await updatePortalReportByAdmin(clientId, reportId, payload);

    void recordPortalAdminActivity({
      kind: "account",
      title: `Report updated for ${report.clientName}`,
      description: `${session.fullName} updated the report ${report.title} for ${report.clientName}.`,
    }).catch((error) => {
      console.error("[portal] report update activity log failed.", error);
    });

    return createJsonResponse("Report updated successfully.", 200);
  } catch (error) {
    if (error instanceof PortalAdminRecordError) {
      return createJsonResponse(error.message, error.status);
    }

    if (error instanceof z.ZodError) {
      return createJsonResponse(error.issues[0]?.message ?? "Review the report details and try again.", 400);
    }

    console.error("[portal] report update failed.", error);
    return createJsonResponse("We could not update that report right now.", 500);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ clientId: string; reportId: string }> },
) {
  try {
    const session = await requirePortalApiSession(request, ["admin"]);
    const { clientId, reportId } = await context.params;
    const report = await deletePortalReportByAdmin(clientId, reportId);

    void recordPortalAdminActivity({
      kind: "delete",
      title: `Report removed for ${report.clientName}`,
      description: `${session.fullName} removed the report ${report.title} from ${report.clientName}.`,
    }).catch((error) => {
      console.error("[portal] report delete activity log failed.", error);
    });

    return createJsonResponse("Report deleted successfully.", 200);
  } catch (error) {
    if (error instanceof PortalAdminRecordError) {
      return createJsonResponse(error.message, error.status);
    }

    console.error("[portal] report delete failed.", error);
    return createJsonResponse("We could not delete that report right now.", 500);
  }
}