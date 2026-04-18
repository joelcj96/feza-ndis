import type { PortalAdminClientRecord } from "@/lib/portal-types";

function formatDate(value: string | undefined) {
  return value
    ? new Intl.DateTimeFormat("en-AU", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(new Date(value))
    : "Not available";
}

export function PortalAdminClientDirectory({
  clients,
}: {
  clients: PortalAdminClientRecord[];
}) {
  return (
    <div className="glass-panel rounded-[2.2rem] p-6 sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Clients</p>
          <h2 className="mt-4 font-serif text-4xl text-[color:var(--foreground)]">Client directory and linked IDs</h2>
        </div>
        <p className="max-w-xl text-base leading-7 text-[color:var(--ink-soft)]">
          Use these client records for scheduling, account linking, bookings, and reports. The client ID is shown clearly here, but most admin forms now let you choose the client by name.
        </p>
      </div>

      <div className="mt-8 grid gap-4">
        {clients.length > 0 ? (
          clients.map((client) => (
            <article key={client.clientId} className="rounded-[1.6rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="text-lg font-semibold text-[color:var(--foreground)]">{client.fullName}</p>
                    <span className="inline-flex rounded-full border border-[rgba(14,108,200,0.18)] bg-[rgba(14,108,200,0.1)] px-3 py-1 text-sm font-semibold text-[color:var(--brand-blue)]">
                      {client.participantCode}
                    </span>
                  </div>
                  <div className="mt-3 grid gap-2 text-sm text-[color:var(--ink-soft)]">
                    <p>{client.email}</p>
                    <p>Coordinator: {client.supportCoordinator}</p>
                    <p>Next check-in: {formatDate(client.nextCheckIn)}</p>
                  </div>
                </div>
                <div className="rounded-[1.25rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.7)] px-4 py-3 text-sm leading-6 text-[color:var(--ink-soft)]">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--brand-green-deep)]">Client ID</p>
                  <p className="mt-2 font-mono text-sm font-semibold text-[color:var(--foreground)]">{client.clientId}</p>
                </div>
              </div>
            </article>
          ))
        ) : (
          <div className="rounded-[1.5rem] border border-dashed border-[rgba(19,38,32,0.18)] bg-[rgba(255,255,255,0.42)] p-5 text-base leading-7 text-[color:var(--ink-soft)]">
            No client dashboards are currently available in MongoDB.
          </div>
        )}
      </div>
    </div>
  );
}