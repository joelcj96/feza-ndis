import type { Metadata } from "next";

import { StaffWorkspace } from "@/components/staff-workspace";
import { contactDetails } from "@/data/site";
import { requirePortalPageSession } from "@/lib/server/portal-auth";
import { getPortalStaffDashboardByEmail } from "@/lib/server/portal-staff";

export const metadata: Metadata = {
  title: "Staff Workspace",
};

export default async function StaffPortalPage() {
  const session = await requirePortalPageSession(["staff"]);
  const dashboard = await getPortalStaffDashboardByEmail(session.email, session.fullName);
  const supportEmail = contactDetails.find((item) => item.label === "Email")?.value ?? "fezandis@gmail.com";
  const supportPhone = contactDetails.find((item) => item.label === "Phone")?.value ?? "+6046775859443";

  return <StaffWorkspace initialData={dashboard} supportEmail={supportEmail} supportPhone={supportPhone} />;
}