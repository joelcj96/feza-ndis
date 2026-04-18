import { NextResponse, type NextRequest } from "next/server";

import { PortalApiAuthError, requirePortalApiSession } from "@/lib/server/portal-auth";
import { getPortalDashboardByClientId } from "@/lib/server/portal-data";

export const runtime = "nodejs";

function createJsonResponse(payload: object, status: number) {
  return NextResponse.json(payload, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(request: NextRequest) {
  try {
    const session = await requirePortalApiSession(request, ["client"]);
    const dashboard = await getPortalDashboardByClientId(session.clientId);

    if (!dashboard) {
      return createJsonResponse({ message: "Client dashboard not found." }, 404);
    }

    return createJsonResponse({ dashboard }, 200);
  } catch (error) {
    if (error instanceof PortalApiAuthError) {
      return createJsonResponse({ message: error.message }, error.status);
    }

    console.error("[portal] dashboard fetch failed.", error);
    return createJsonResponse({ message: "We could not load the portal dashboard right now." }, 500);
  }
}