import type { Metadata } from "next";

import { AnimatedSection } from "@/components/animated-section";
import { PortalAdminPagination } from "@/components/portal-admin-pagination";
import { PortalAdminBookingManager } from "@/components/portal-admin-booking-manager";
import { PortalAdminReportManager } from "@/components/portal-admin-report-manager";
import { buildPortalAdminClientOptions } from "@/lib/portal-admin-client-options";
import { paginateItems, parsePageNumber, type PaginationSearchParams } from "@/lib/pagination";
import { getPortalAdminBookingRecords, getPortalAdminOverview, getPortalAdminReportRecords } from "@/lib/server/portal-data";

export const metadata: Metadata = {
  title: "Admin Records",
};

const BOOKING_PAGE_SIZE = 8;
const REPORT_PAGE_SIZE = 8;

export default async function PortalAdminRecordsPage({
  searchParams,
}: {
  searchParams?: Promise<PaginationSearchParams>;
}) {
  const resolvedSearchParams = (searchParams ? await searchParams : {}) satisfies PaginationSearchParams;
  const bookingsPage = parsePageNumber(resolvedSearchParams.bookingsPage);
  const reportsPage = parsePageNumber(resolvedSearchParams.reportsPage);
  const [overview, bookings, reports] = await Promise.all([
    getPortalAdminOverview(),
    getPortalAdminBookingRecords(120),
    getPortalAdminReportRecords(120),
  ]);
  const clientOptions = buildPortalAdminClientOptions(overview.clients);
  const bookingsPagination = paginateItems(bookings, bookingsPage, BOOKING_PAGE_SIZE);
  const reportsPagination = paginateItems(reports, reportsPage, REPORT_PAGE_SIZE);

  return (
    <section className="space-y-6 pb-16">
      <AnimatedSection>
        <PortalAdminBookingManager bookings={bookingsPagination.items} clientOptions={clientOptions} />
      </AnimatedSection>

      <PortalAdminPagination
        pathname="/portal/admin/records"
        currentPage={bookingsPagination.currentPage}
        totalPages={bookingsPagination.totalPages}
        totalItems={bookingsPagination.totalItems}
        pageSize={bookingsPagination.pageSize}
        searchParams={resolvedSearchParams}
        paramName="bookingsPage"
      />

      <AnimatedSection>
        <PortalAdminReportManager reports={reportsPagination.items} clientOptions={clientOptions} />
      </AnimatedSection>

      <PortalAdminPagination
        pathname="/portal/admin/records"
        currentPage={reportsPagination.currentPage}
        totalPages={reportsPagination.totalPages}
        totalItems={reportsPagination.totalItems}
        pageSize={reportsPagination.pageSize}
        searchParams={resolvedSearchParams}
        paramName="reportsPage"
      />
    </section>
  );
}