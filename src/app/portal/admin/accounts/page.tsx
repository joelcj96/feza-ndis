import type { Metadata } from "next";

import { AnimatedSection } from "@/components/animated-section";
import { PortalAdminPagination } from "@/components/portal-admin-pagination";
import { PortalAdminAccountForm } from "@/components/portal-admin-account-form";
import { PortalAdminAccountManager } from "@/components/portal-admin-account-manager";
import { buildPortalAdminClientOptions } from "@/lib/portal-admin-client-options";
import { paginateItems, parsePageNumber, type PaginationSearchParams } from "@/lib/pagination";
import { getManagedPortalAccounts } from "@/lib/server/portal-accounts";
import { getPortalAdminOverview } from "@/lib/server/portal-data";

export const metadata: Metadata = {
  title: "Admin Accounts",
};

const PAGE_SIZE = 8;

export default async function PortalAdminAccountsPage({
  searchParams,
}: {
  searchParams?: Promise<PaginationSearchParams>;
}) {
  const resolvedSearchParams = (searchParams ? await searchParams : {}) satisfies PaginationSearchParams;
  const page = parsePageNumber(resolvedSearchParams.page);
  const [overview, accounts] = await Promise.all([getPortalAdminOverview(), getManagedPortalAccounts()]);
  const clientOptions = buildPortalAdminClientOptions(overview.clients);
  const pagination = paginateItems(accounts, page, PAGE_SIZE);

  return (
    <section className="space-y-6 pb-16">
      <AnimatedSection>
        <PortalAdminAccountForm clientOptions={clientOptions} />
      </AnimatedSection>

      <AnimatedSection>
        <PortalAdminAccountManager accounts={pagination.items} clientOptions={clientOptions} />
      </AnimatedSection>

      <PortalAdminPagination
        pathname="/portal/admin/accounts"
        currentPage={pagination.currentPage}
        totalPages={pagination.totalPages}
        totalItems={pagination.totalItems}
        pageSize={pagination.pageSize}
        searchParams={resolvedSearchParams}
      />
    </section>
  );
}