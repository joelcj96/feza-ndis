import { requirePortalPageSession } from "@/lib/server/portal-auth";

export default async function ProtectedPortalLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requirePortalPageSession(["client"]);
  return children;
}