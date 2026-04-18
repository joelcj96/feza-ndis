import { requirePortalPageSession } from "@/lib/server/portal-auth";

export default async function StaffPortalLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requirePortalPageSession(["staff"]);
  return children;
}