import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import {
  createPortalUserAccount,
  PortalAccountProvisionError,
  portalAccountProvisionSchema,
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

export async function POST(request: NextRequest) {
  try {
    const session = await requirePortalApiSession(request, ["admin"]);
    const contentType = request.headers.get("content-type")?.toLowerCase() || "";

    if (!contentType.includes("application/json")) {
      return createJsonResponse("Please submit the account details in JSON format.", 415);
    }

    const rawBody = (await request.json()) as unknown;
    const payload = portalAccountProvisionSchema.parse(rawBody);
    const createdAccount = await createPortalUserAccount(payload);

    void recordPortalAdminActivity({
      kind: "account",
      title: `Portal login created for ${createdAccount.fullName}`,
      description: `${session.fullName} created a ${createdAccount.role} login for ${createdAccount.email}.`,
    }).catch((error) => {
      console.error("[portal] account create activity log failed.", error);
    });

    return createJsonResponse("Portal login created successfully.", 201, {
      email: createdAccount.email,
      role: createdAccount.role,
      clientId: createdAccount.clientId,
    });
  } catch (error) {
    if (error instanceof PortalAccountProvisionError) {
      return createJsonResponse(error.message, error.status);
    }

    if (error instanceof z.ZodError) {
      return createJsonResponse(error.issues[0]?.message ?? "Review the account details and try again.", 400);
    }

    console.error("[portal] account creation failed.", error);
    return createJsonResponse("We could not create the portal login right now. Please try again shortly.", 500);
  }
}