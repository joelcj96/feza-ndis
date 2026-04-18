import type { Metadata } from "next";

import { AnimatedSection } from "@/components/animated-section";
import { PortalAdminActivityFeed } from "@/components/portal-admin-activity-feed";
import { PortalAdminPagination } from "@/components/portal-admin-pagination";
import { paginateItems, parsePageNumber, type PaginationSearchParams } from "@/lib/pagination";
import { getRecentPortalAdminActivities } from "@/lib/server/portal-admin-activity";

export const metadata: Metadata = {
  title: "Admin Activity",
};

const PAGE_SIZE = 12;
const MAX_ACTIVITY_ITEMS = 120;

export default async function PortalAdminActivityPage({
  searchParams,
}: {
  searchParams?: Promise<PaginationSearchParams>;
}) {
  const resolvedSearchParams = (searchParams ? await searchParams : {}) satisfies PaginationSearchParams;
  const page = parsePageNumber(resolvedSearchParams.page);
  const activities = await getRecentPortalAdminActivities(MAX_ACTIVITY_ITEMS);
  const pagination = paginateItems(activities, page, PAGE_SIZE);

  return (
    <section className="space-y-6 pb-16">
      <AnimatedSection>
        <PortalAdminActivityFeed
          activities={pagination.items}
          title="Recent activity across the app"
          description="Every recent request, staff action, reply, shift change, booking update, report change, and account change is surfaced here."
        />
      </AnimatedSection>

      <PortalAdminPagination
        pathname="/portal/admin/activity"
        currentPage={pagination.currentPage}
        totalPages={pagination.totalPages}
        totalItems={pagination.totalItems}
        pageSize={pagination.pageSize}
        searchParams={resolvedSearchParams}
      />
    </section>
  );
}