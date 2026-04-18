import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import {
  portalAdminAccountUpdateSchema,
  PortalAccountAdminUpdateError,
  updatePortalAccountByAdmin,
} from "@/lib/server/portal-accounts";
import { recordPortalAdminActivity } from "@/lib/server/portal-admin-activity";
import { requirePortalApiSession } from "@/lib/server/portal-auth";

export const runtime = "nodejs";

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

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ userId: string }> },
) {
  try {
    const session = await requirePortalApiSession(request, ["admin"]);
    const contentType = request.headers.get("content-type")?.toLowerCase() || "";

    if (!contentType.includes("application/json")) {
      return createJsonResponse("Please submit the account update in JSON format.", 415);
    }

    const { userId } = await context.params;
    const rawBody = (await request.json()) as unknown;
    const payload = portalAdminAccountUpdateSchema.parse(rawBody);
    const updatedAccount = await updatePortalAccountByAdmin(userId, payload);

    void recordPortalAdminActivity({
      kind: "account",
      title: `Portal login updated for ${updatedAccount.fullName}`,
      description: `${session.fullName} updated the ${updatedAccount.role} account ${updatedAccount.email}.`,
    }).catch((error) => {
      console.error("[portal] account update activity log failed.", error);
    });

    return createJsonResponse("Portal account updated successfully.", 200, {
      email: updatedAccount.email,
      clientId: updatedAccount.clientId,
      fullName: updatedAccount.fullName,
    });
  } catch (error) {
    if (error instanceof PortalAccountAdminUpdateError) {
      return createJsonResponse(error.message, error.status);
    }

    if (error instanceof z.ZodError) {
      return createJsonResponse(error.issues[0]?.message ?? "Review the account details and try again.", 400);
    }

    console.error("[portal] admin account update failed.", error);
    return createJsonResponse("We could not update the portal account right now. Please try again shortly.", 500);
  }
}