import { PortalAdminShell } from "@/components/portal-admin-shell";
import { requirePortalPageSession } from "@/lib/server/portal-auth";
import { getUnrepliedPortalRequestCount } from "@/lib/server/portal-requests";

export default async function AdminPortalLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [session, inboxCount] = await Promise.all([requirePortalPageSession(["admin"]), getUnrepliedPortalRequestCount()]);
  return <PortalAdminShell fullName={session.fullName} inboxCount={inboxCount}>{children}</PortalAdminShell>;
}