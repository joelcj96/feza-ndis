import type { Metadata } from "next";

import { AnimatedSection } from "@/components/animated-section";
import { PortalAdminActivityFeed } from "@/components/portal-admin-activity-feed";
import { PortalLogoutButton } from "@/components/portal-logout-button";
import { getRecentPortalAdminActivities } from "@/lib/server/portal-admin-activity";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

export default async function PortalAdminPage() {
  const activities = await getRecentPortalAdminActivities(8);

  return (
    <section className="space-y-6 pb-12">
      <div className="flex justify-end">
        <PortalLogoutButton />
      </div>

      <AnimatedSection>
        <PortalAdminActivityFeed
          activities={activities}
          title="Recent activity across the app"
          description="The latest requests, replies, shift changes, booking updates, report changes, and account actions are shown here without needing to open the separate activity page first."
        />
      </AnimatedSection>
    </section>
  );
}