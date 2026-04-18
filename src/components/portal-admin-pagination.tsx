import Link from "next/link";

import { getSingleSearchParam, type PaginationSearchParams } from "@/lib/pagination";

function getPageWindow(currentPage: number, totalPages: number) {
  const pages = new Set<number>([1, totalPages, currentPage, currentPage - 1, currentPage + 1]);

  return [...pages]
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((left, right) => left - right);
}

export function PortalAdminPagination({
  pathname,
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  searchParams = {},
  paramName = "page",
}: {
  pathname: string;
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  searchParams?: PaginationSearchParams;
  paramName?: string;
}) {
  const rangeStart = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const rangeEnd = totalItems === 0 ? 0 : Math.min(currentPage * pageSize, totalItems);
  const pages = getPageWindow(currentPage, totalPages);

  function buildHref(page: number) {
    const nextParams = new URLSearchParams();

    for (const [key, value] of Object.entries(searchParams)) {
      if (key === paramName) {
        continue;
      }

      const singleValue = getSingleSearchParam(value);

      if (singleValue) {
        nextParams.set(key, singleValue);
      }
    }

    if (page > 1) {
      nextParams.set(paramName, String(page));
    }

    const queryString = nextParams.toString();
    return queryString ? `${pathname}?${queryString}` : pathname;
  }

  return (
    <div className="flex flex-col gap-4 rounded-[1.6rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.6)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm leading-6 text-[color:var(--ink-soft)]">
        {totalItems === 0 ? "No records to show." : `Showing ${rangeStart}-${rangeEnd} of ${totalItems} records.`}
      </p>

      {totalPages > 1 ? (
        <nav className="flex flex-wrap items-center gap-2" aria-label="Pagination">
          <Link
            href={buildHref(Math.max(1, currentPage - 1))}
            aria-disabled={currentPage === 1}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              currentPage === 1
                ? "pointer-events-none border border-[rgba(19,38,32,0.08)] text-[rgba(19,38,32,0.38)]"
                : "border border-[rgba(19,38,32,0.12)] text-[color:var(--foreground)] hover:bg-white"
            }`}
          >
            Previous
          </Link>

          {pages.map((page, index) => {
            const previousPage = pages[index - 1];
            const needsGap = previousPage && page - previousPage > 1;

            return (
              <span key={page} className="contents">
                {needsGap ? <span className="px-1 text-sm text-[color:var(--ink-soft)]">...</span> : null}
                <Link
                  href={buildHref(page)}
                  aria-current={page === currentPage ? "page" : undefined}
                  className={`inline-flex min-w-10 items-center justify-center rounded-full px-3 py-2 text-sm font-semibold transition ${
                    page === currentPage
                      ? "bg-[color:var(--brand-green)] text-white"
                      : "border border-[rgba(19,38,32,0.12)] text-[color:var(--foreground)] hover:bg-white"
                  }`}
                >
                  {page}
                </Link>
              </span>
            );
          })}

          <Link
            href={buildHref(Math.min(totalPages, currentPage + 1))}
            aria-disabled={currentPage === totalPages}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              currentPage === totalPages
                ? "pointer-events-none border border-[rgba(19,38,32,0.08)] text-[rgba(19,38,32,0.38)]"
                : "border border-[rgba(19,38,32,0.12)] text-[color:var(--foreground)] hover:bg-white"
            }`}
          >
            Next
          </Link>
        </nav>
      ) : null}
    </div>
  );
}