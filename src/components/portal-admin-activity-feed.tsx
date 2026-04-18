import type { PortalAdminActivityItem } from "@/lib/portal-types";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatActivityKind(kind: string) {
  switch (kind) {
    case "reply":
      return "Reply";
    case "delete":
      return "Delete";
    case "shift":
      return "Shift";
    case "staff-decision":
      return "Decision";
    case "timesheet":
      return "Timesheet";
    case "progress-note":
      return "Progress note";
    case "incident":
      return "Incident";
    case "account":
      return "Account";
    default:
      return "Request";
  }
}

function getActivityBadgeClass(kind: string) {
  switch (kind) {
    case "incident":
    case "delete":
      return "border-[rgba(190,85,71,0.18)] bg-[rgba(190,85,71,0.1)] text-[rgb(140,55,42)]";
    case "reply":
    case "shift":
    case "account":
      return "border-[rgba(15,95,82,0.18)] bg-[rgba(15,95,82,0.1)] text-[color:var(--brand-green-deep)]";
    default:
      return "border-[rgba(14,108,200,0.18)] bg-[rgba(14,108,200,0.1)] text-[color:var(--brand-blue)]";
  }
}

export function PortalAdminActivityFeed({
  activities,
  title = "Recent activity",
  description = "Every recent request, staff action, reply, shift change, and account change is surfaced here.",
}: {
  activities: PortalAdminActivityItem[];
  title?: string;
  description?: string;
}) {
  return (
    <div className="glass-panel rounded-[2.2rem] p-6 sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Activity</p>
          <h2 className="mt-4 font-serif text-4xl text-[color:var(--foreground)]">{title}</h2>
        </div>
        <p className="max-w-xl text-base leading-7 text-[color:var(--ink-soft)]">{description}</p>
      </div>

      <div className="mt-8 grid gap-4">
        {activities.length > 0 ? (
          activities.map((activity) => (
            <article key={activity.id} className="rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-5">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-base font-semibold text-[color:var(--foreground)]">{activity.title}</p>
                  <span className={`inline-flex rounded-full border px-3 py-1 text-sm font-semibold ${getActivityBadgeClass(activity.kind)}`}>
                    {formatActivityKind(activity.kind)}
                  </span>
                </div>
                <p className="text-sm leading-7 text-[color:var(--ink-soft)]">{activity.description}</p>
                <p className="text-sm font-medium text-[color:var(--brand-green-deep)]">{formatDate(activity.createdAt)}</p>
              </div>
            </article>
          ))
        ) : (
          <div className="rounded-[1.5rem] border border-dashed border-[rgba(19,38,32,0.18)] bg-[rgba(255,255,255,0.42)] p-5 text-base leading-7 text-[color:var(--ink-soft)]">
            No activity has been recorded yet.
          </div>
        )}
      </div>
    </div>
  );
}