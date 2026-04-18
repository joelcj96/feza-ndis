import type { Metadata } from "next";

import { AnimatedSection } from "@/components/animated-section";
import { PortalAdminPagination } from "@/components/portal-admin-pagination";
import { PortalAdminRequestManager } from "@/components/portal-admin-request-manager";
import { parsePageNumber, type PaginationSearchParams } from "@/lib/pagination";
import { getPortalRequestsPage } from "@/lib/server/portal-requests";

export const metadata: Metadata = {
  title: "Admin Inbox",
};

const PAGE_SIZE = 10;

export default async function PortalAdminInboxPage({
  searchParams,
}: {
  searchParams?: Promise<PaginationSearchParams>;
}) {
  const resolvedSearchParams = (searchParams ? await searchParams : {}) satisfies PaginationSearchParams;
  const page = parsePageNumber(resolvedSearchParams.page);
  const { requests, totalCount, totalPages, currentPage, pageSize } = await getPortalRequestsPage(page, PAGE_SIZE);

  return (
    <section className="space-y-6 pb-16">
      <AnimatedSection>
        <PortalAdminRequestManager requests={requests} totalCount={totalCount} showClearAll />
      </AnimatedSection>

      <PortalAdminPagination
        pathname="/portal/admin/inbox"
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalCount}
        pageSize={pageSize}
        searchParams={resolvedSearchParams}
      />
    </section>
  );
}