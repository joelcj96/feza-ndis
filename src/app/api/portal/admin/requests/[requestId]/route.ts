import { NextResponse, type NextRequest } from "next/server";

import { recordPortalAdminActivity } from "@/lib/server/portal-admin-activity";
import { requirePortalApiSession } from "@/lib/server/portal-auth";
import { deletePortalRequestByAdmin, PortalRequestAdminActionError } from "@/lib/server/portal-requests";

export const runtime = "nodejs";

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

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ requestId: string }> },
) {
  try {
    const session = await requirePortalApiSession(request, ["admin"]);
    const { requestId } = await context.params;
    const deletedRequest = await deletePortalRequestByAdmin(requestId);

    void recordPortalAdminActivity({
      kind: "delete",
      title: `Request removed for ${deletedRequest.fullName}`,
      description: `${session.fullName} removed the request "${deletedRequest.subject}" from ${deletedRequest.email}.`,
    }).catch((error) => {
      console.error("[portal] request delete activity log failed.", error);
    });

    return createJsonResponse("Request deleted successfully.", 200);
  } catch (error) {
    if (error instanceof PortalRequestAdminActionError) {
      return createJsonResponse(error.message, error.status);
    }

    console.error("[portal] request delete failed.", error);
    return createJsonResponse("We could not delete that request right now.", 500);
  }
}