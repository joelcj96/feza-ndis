import { type NextRequest } from "next/server";

import { PortalApiAuthError, requirePortalApiSession } from "@/lib/server/portal-auth";
import { getPortalReportByClientId } from "@/lib/server/portal-data";
import { buildPortalReportPdf } from "@/lib/server/portal-pdf";

export const runtime = "nodejs";

function sanitizeFileName(fileName: string) {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, "-");
}

function createJsonResponse(message: string, status: number) {
  return Response.json(
    { message },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ reportId: string }> },
) {
  try {
    const session = await requirePortalApiSession(request, ["client"]);
    const { reportId } = await context.params;
    const portalReport = await getPortalReportByClientId(session.clientId, reportId);

    if (!portalReport) {
      return createJsonResponse("Requested report was not found.", 404);
    }

    const pdfBytes = await buildPortalReportPdf(portalReport.client, portalReport.report);
    const normalizedPdfBytes = Uint8Array.from(pdfBytes);
    const pdfBlob = new Blob([normalizedPdfBytes], { type: "application/pdf" });

    return new Response(pdfBlob, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${sanitizeFileName(portalReport.report.fileName)}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof PortalApiAuthError) {
      return createJsonResponse(error.message, error.status);
    }

    console.error("[portal] report download failed.", error);
    return createJsonResponse("We could not generate the requested report right now.", 500);
  }
}