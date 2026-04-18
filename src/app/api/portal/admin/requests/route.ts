import { NextResponse, type NextRequest } from "next/server";

import { recordPortalAdminActivity } from "@/lib/server/portal-admin-activity";
import { requirePortalApiSession } from "@/lib/server/portal-auth";
import { deleteAllPortalRequestsByAdmin } from "@/lib/server/portal-requests";

export const runtime = "nodejs";

function createJsonResponse(message: string, status: number, extra?: Record<string, number>) {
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

export async function DELETE(request: NextRequest) {
  try {
    const session = await requirePortalApiSession(request, ["admin"]);
    const result = await deleteAllPortalRequestsByAdmin();

    if (result.deletedCount > 0) {
      void recordPortalAdminActivity({
        kind: "delete",
        title: `${result.deletedCount} inbox item${result.deletedCount === 1 ? "" : "s"} cleared`,
        description: `${session.fullName} cleared ${result.deletedCount} request${result.deletedCount === 1 ? "" : "s"} from the admin inbox.`,
      }).catch((error) => {
        console.error("[portal] inbox clear activity log failed.", error);
      });
    }

    return createJsonResponse(
      result.deletedCount > 0 ? "Inbox cleared successfully." : "Inbox is already empty.",
      200,
      { deletedCount: result.deletedCount },
    );
  } catch (error) {
    console.error("[portal] inbox clear failed.", error);
    return createJsonResponse("We could not clear the inbox right now.", 500);
  }
}