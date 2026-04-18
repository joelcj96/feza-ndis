import { NextResponse, type NextRequest } from "next/server";

import { requirePortalApiSession, PortalApiAuthError } from "@/lib/server/portal-auth";
import { getPortalStaffDashboardByEmail } from "@/lib/server/portal-staff";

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
    const session = await requirePortalApiSession(request, ["staff"]);
    const dashboard = await getPortalStaffDashboardByEmail(session.email, session.fullName);
    return createJsonResponse({ dashboard }, 200);
  } catch (error) {
    if (error instanceof PortalApiAuthError) {
      return createJsonResponse({ message: error.message }, error.status);
    }

    console.error("[portal] staff dashboard fetch failed.", error);
    return createJsonResponse({ message: "We could not load the staff workspace right now." }, 500);
  }
}