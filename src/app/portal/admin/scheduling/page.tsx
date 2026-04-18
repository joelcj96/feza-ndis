import type { Metadata } from "next";

import { AnimatedSection } from "@/components/animated-section";
import { PortalAdminPagination } from "@/components/portal-admin-pagination";
import { PortalAdminShiftManager } from "@/components/portal-admin-shift-manager";
import { buildPortalAdminClientOptions } from "@/lib/portal-admin-client-options";
import { paginateItems, parsePageNumber, type PaginationSearchParams } from "@/lib/pagination";
import { getPortalAdminOverview } from "@/lib/server/portal-data";
import { getPortalAdminShiftRecords, getPortalStaffOptions } from "@/lib/server/portal-staff";

export const metadata: Metadata = {
  title: "Admin Scheduling",
};

const PAGE_SIZE = 8;

export default async function PortalAdminSchedulingPage({
  searchParams,
}: {
  searchParams?: Promise<PaginationSearchParams>;
}) {
  const resolvedSearchParams = (searchParams ? await searchParams : {}) satisfies PaginationSearchParams;
  const page = parsePageNumber(resolvedSearchParams.page);
  const [overview, shifts, staffOptions] = await Promise.all([
    getPortalAdminOverview(),
    getPortalAdminShiftRecords(120),
    getPortalStaffOptions(),
  ]);
  const clientOptions = buildPortalAdminClientOptions(overview.clients);
  const pagination = paginateItems(shifts, page, PAGE_SIZE);

  return (
    <section className="space-y-6 pb-16">
      <AnimatedSection>
        <PortalAdminShiftManager shifts={pagination.items} staffOptions={staffOptions} clientOptions={clientOptions} />
      </AnimatedSection>

      <PortalAdminPagination
        pathname="/portal/admin/scheduling"
        currentPage={pagination.currentPage}
        totalPages={pagination.totalPages}
        totalItems={pagination.totalItems}
        pageSize={pagination.pageSize}
        searchParams={resolvedSearchParams}
      />
    </section>
  );
}