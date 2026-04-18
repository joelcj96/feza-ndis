import type { Metadata } from "next";

import { AnimatedSection } from "@/components/animated-section";
import { PortalAdminPagination } from "@/components/portal-admin-pagination";
import { PortalAdminClientDirectory } from "@/components/portal-admin-client-directory";
import { paginateItems, parsePageNumber, type PaginationSearchParams } from "@/lib/pagination";
import { getPortalAdminOverview } from "@/lib/server/portal-data";

export const metadata: Metadata = {
  title: "Admin Clients",
};

const PAGE_SIZE = 10;

export default async function PortalAdminClientsPage({
  searchParams,
}: {
  searchParams?: Promise<PaginationSearchParams>;
}) {
  const resolvedSearchParams = (searchParams ? await searchParams : {}) satisfies PaginationSearchParams;
  const page = parsePageNumber(resolvedSearchParams.page);
  const overview = await getPortalAdminOverview();
  const pagination = paginateItems(overview.clients, page, PAGE_SIZE);

  return (
    <section className="space-y-6 pb-16">
      <AnimatedSection>
        <PortalAdminClientDirectory clients={pagination.items} />
      </AnimatedSection>

      <PortalAdminPagination
        pathname="/portal/admin/clients"
        currentPage={pagination.currentPage}
        totalPages={pagination.totalPages}
        totalItems={pagination.totalItems}
        pageSize={pagination.pageSize}
        searchParams={resolvedSearchParams}
      />
    </section>
  );
}