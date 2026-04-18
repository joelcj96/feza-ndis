import { handleFormSubmission } from "@/lib/server/forms";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handleFormSubmission("referral", request);
}