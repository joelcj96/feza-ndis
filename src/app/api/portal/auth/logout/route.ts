import { NextResponse } from "next/server";

import { clearPortalSessionCookie } from "@/lib/server/portal-auth";

export const runtime = "nodejs";

export async function POST() {
  const response = NextResponse.json(
    { message: "Signed out." },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );

  response.cookies.set(clearPortalSessionCookie());
  return response;
}