import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AnimatedSection } from "@/components/animated-section";
import { Icon } from "@/components/icons";
import { PortalAccountSettingsCard } from "@/components/portal-account-settings-card";
import { PortalLogoutButton } from "@/components/portal-logout-button";
import { PortalSupportRequestForm } from "@/components/portal-support-request-form";
import { getPortalDashboardByClientId } from "@/lib/server/portal-data";
import { requirePortalPageSession } from "@/lib/server/portal-auth";

export const metadata: Metadata = {
  title: "Dashboard",
};

const dateFormatter = new Intl.DateTimeFormat("en-AU", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

const shortDateFormatter = new Intl.DateTimeFormat("en-AU", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function formatDateTime(value: string) {
  return dateFormatter.format(new Date(value));
}

function formatDate(value: string) {
  return shortDateFormatter.format(new Date(value));
}

function getBookingStatusClass(status: string) {
  switch (status) {
    case "confirmed":
    return "border-[rgba(15,95,82,0.18)] bg-[rgba(15,95,82,0.1)] text-[color:var(--brand-green-deep)]";
    case "completed":
    return "border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] text-[color:var(--foreground)]";
    default:
    return "border-[rgba(14,108,200,0.18)] bg-[rgba(14,108,200,0.1)] text-[color:var(--brand-blue)]";
  }
}

export default async function PortalDashboardPage() {
  const session = await requirePortalPageSession(["client"]);
  const dashboard = await getPortalDashboardByClientId(session.clientId);

  if (!dashboard) {
    notFound();
  }

  const latestReport = dashboard.reports[0];
  const supportEmailHref = `mailto:${dashboard.client.supportEmail}?subject=${encodeURIComponent("FEZA Portal Support Request")}`;
  const supportPhoneHref = `tel:${dashboard.client.supportPhone.replace(/\s+/g, "")}`;

  return (
    <section className="px-6 pb-16 pt-10 sm:px-8 lg:px-12 lg:pt-14">
      <div className="mx-auto max-w-7xl space-y-6">
        <AnimatedSection className="rounded-[2.6rem] border border-[rgba(19,38,32,0.14)] bg-[linear-gradient(135deg,rgba(15,95,82,0.98),rgba(14,108,200,0.9))] px-6 py-8 text-[#fff7ee] shadow-[0_28px_70px_rgba(15,95,82,0.18)] sm:px-8 lg:px-10">
          <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr] xl:items-start">
            <div>
              <p className="text-[0.78rem] font-bold uppercase tracking-[0.28em] text-[rgba(255,247,238,0.72)]">Client Dashboard</p>
              <h1 className="mt-5 font-serif text-5xl leading-[0.96] text-[#fffdf8] sm:text-6xl">Welcome back, {dashboard.client.fullName}.</h1>
              <p className="mt-4 max-w-3xl text-lg leading-8 text-[rgba(255,247,238,0.82)]">
                Review bookings, assigned staff, progress notes, and downloadable support reports from your protected FEZA portal.
              </p>
              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                <div className="rounded-[1.5rem] border border-[rgba(255,247,238,0.16)] bg-[rgba(255,255,255,0.08)] p-4">
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[rgba(255,247,238,0.68)]">Participant Code</p>
                  <p className="mt-2 text-lg font-semibold text-[#fffdf8]">{dashboard.client.participantCode}</p>
                </div>
                <div className="rounded-[1.5rem] border border-[rgba(255,247,238,0.16)] bg-[rgba(255,255,255,0.08)] p-4">
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[rgba(255,247,238,0.68)]">Next Check-In</p>
                  <p className="mt-2 text-lg font-semibold text-[#fffdf8]">{formatDate(dashboard.client.nextCheckIn)}</p>
                </div>
                <div className="rounded-[1.5rem] border border-[rgba(255,247,238,0.16)] bg-[rgba(255,255,255,0.08)] p-4">
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[rgba(255,247,238,0.68)]">Coordinator</p>
                  <p className="mt-2 text-lg font-semibold text-[#fffdf8]">{dashboard.client.supportCoordinator}</p>
                </div>
              </div>
            </div>

            <div className="grid gap-3">
              <a href={supportEmailHref} className="button-secondary">
                Contact Support
              </a>
              {latestReport ? (
                <a href={`/api/portal/me/reports/${latestReport.id}`} className="button-secondary">
                  Download Latest Report
                </a>
              ) : null}
              <PortalLogoutButton />
            </div>
          </div>
        </AnimatedSection>

        <div className="grid gap-5 md:grid-cols-3">
          <AnimatedSection delay={0.04} className="glass-panel rounded-[2rem] p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-[1rem] bg-[linear-gradient(135deg,rgba(15,95,82,0.12),rgba(14,108,200,0.14))] text-[color:var(--foreground)]">
              <Icon name="calendar" className="h-6 w-6" />
            </div>
            <p className="mt-5 text-sm font-semibold uppercase tracking-[0.2em] text-[color:var(--brand-green-deep)]">Upcoming Bookings</p>
            <p className="mt-2 font-serif text-4xl text-[color:var(--foreground)]">{dashboard.upcomingBookings.length}</p>
            <p className="mt-3 text-base leading-7 text-[color:var(--ink-soft)]">Scheduled support sessions visible only to your portal account.</p>
          </AnimatedSection>

          <AnimatedSection delay={0.1} className="glass-panel rounded-[2rem] p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-[1rem] bg-[linear-gradient(135deg,rgba(15,95,82,0.12),rgba(14,108,200,0.14))] text-[color:var(--foreground)]">
              <Icon name="team" className="h-6 w-6" />
            </div>
            <p className="mt-5 text-sm font-semibold uppercase tracking-[0.2em] text-[color:var(--brand-green-deep)]">Assigned Staff</p>
            <p className="mt-2 font-serif text-4xl text-[color:var(--foreground)]">{dashboard.assignedStaff.length}</p>
            <p className="mt-3 text-base leading-7 text-[color:var(--ink-soft)]">Your active support team and direct contact details in one place.</p>
          </AnimatedSection>

          <AnimatedSection delay={0.16} className="glass-panel rounded-[2rem] p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-[1rem] bg-[linear-gradient(135deg,rgba(15,95,82,0.12),rgba(14,108,200,0.14))] text-[color:var(--foreground)]">
              <Icon name="document" className="h-6 w-6" />
            </div>
            <p className="mt-5 text-sm font-semibold uppercase tracking-[0.2em] text-[color:var(--brand-green-deep)]">Available Reports</p>
            <p className="mt-2 font-serif text-4xl text-[color:var(--foreground)]">{dashboard.reports.length}</p>
            <p className="mt-3 text-base leading-7 text-[color:var(--ink-soft)]">Download recent FEZA progress and support summary PDFs securely.</p>
          </AnimatedSection>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.18fr_0.82fr]">
          <AnimatedSection className="glass-panel rounded-[2.4rem] p-6 sm:p-8">
            <div>
              <p className="eyebrow">Bookings</p>
              <h2 className="mt-4 font-serif text-4xl text-[color:var(--foreground)]">Upcoming support schedule</h2>
            </div>
            <div className="mt-8 grid gap-4">
              {dashboard.upcomingBookings.length > 0 ? (
                dashboard.upcomingBookings.map((booking) => (
                  <div key={booking.id} className="rounded-[1.6rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h3 className="text-xl font-semibold text-[color:var(--foreground)]">{booking.service}</h3>
                        <p className="mt-2 text-base leading-7 text-[color:var(--ink-soft)]">
                          {formatDateTime(booking.startAt)} to {formatDateTime(booking.endAt)}
                        </p>
                        <p className="mt-1 text-base text-[color:var(--ink-soft)]">{booking.location}</p>
                        {booking.notes ? <p className="mt-3 text-sm leading-6 text-[color:var(--ink-soft)]">{booking.notes}</p> : null}
                      </div>
                      <span className={`inline-flex rounded-full border px-3 py-1 text-sm font-semibold capitalize ${getBookingStatusClass(booking.status)}`}>
                        {booking.status}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-[1.5rem] border border-dashed border-[rgba(19,38,32,0.18)] bg-[rgba(255,255,255,0.42)] p-5 text-base leading-7 text-[color:var(--ink-soft)]">
                  No upcoming bookings are available right now. Contact FEZA support if you need to confirm your schedule.
                </div>
              )}
            </div>
          </AnimatedSection>

          <div className="grid gap-6">
            <AnimatedSection delay={0.06} className="glass-panel rounded-[2.4rem] p-6 sm:p-8">
              <p className="eyebrow">Support</p>
              <h2 className="mt-4 font-serif text-4xl text-[color:var(--foreground)]">Assigned staff</h2>
              <div className="mt-8 grid gap-4">
                {dashboard.assignedStaff.map((staffMember) => (
                  <div key={staffMember.id} className="rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-5">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,rgba(15,95,82,0.12),rgba(14,108,200,0.14))] text-sm font-semibold text-[color:var(--foreground)]">
                        {staffMember.initials}
                      </div>
                      <div>
                        <p className="text-lg font-semibold text-[color:var(--foreground)]">{staffMember.name}</p>
                        <p className="mt-1 text-sm uppercase tracking-[0.18em] text-[color:var(--brand-green-deep)]">{staffMember.title}</p>
                        <div className="mt-4 grid gap-2 text-sm text-[color:var(--ink-soft)]">
                          <a href={`tel:${staffMember.phone.replace(/\s+/g, "")}`} className="transition hover:text-[color:var(--foreground)]">
                            {staffMember.phone}
                          </a>
                          <a href={`mailto:${staffMember.email}`} className="transition hover:text-[color:var(--foreground)]">
                            {staffMember.email}
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </AnimatedSection>

            <AnimatedSection delay={0.08} className="glass-panel rounded-[2.4rem] p-6 sm:p-8">
              <p className="eyebrow">Need Help?</p>
              <h2 className="mt-4 font-serif text-4xl text-[color:var(--foreground)]">Portal support</h2>
              <p className="mt-4 text-base leading-7 text-[color:var(--ink-soft)]">
                Contact your FEZA coordinator if you need help with portal access, schedule questions, or support detail updates.
              </p>
              <div className="mt-6 grid gap-3 text-base text-[color:var(--foreground)]">
                <a href={supportEmailHref} className="rounded-[1.4rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] px-4 py-4 transition hover:bg-white/80">
                  {dashboard.client.supportEmail}
                </a>
                <a href={supportPhoneHref} className="rounded-[1.4rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] px-4 py-4 transition hover:bg-white/80">
                  {dashboard.client.supportPhone}
                </a>
              </div>
            </AnimatedSection>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr]">
          <AnimatedSection className="glass-panel rounded-[2.4rem] p-6 sm:p-8">
            <p className="eyebrow">Progress Notes</p>
            <h2 className="mt-4 font-serif text-4xl text-[color:var(--foreground)]">Recent updates</h2>
            <div className="mt-8 grid gap-4">
              {dashboard.progressNotes.map((note) => (
                <article key={note.id} className="rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-5">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <h3 className="text-xl font-semibold text-[color:var(--foreground)]">{note.title}</h3>
                    <p className="text-sm font-medium text-[color:var(--brand-green-deep)]">{formatDate(note.createdAt)}</p>
                  </div>
                  <p className="mt-2 text-sm uppercase tracking-[0.18em] text-[color:var(--brand-green-deep)]">Recorded by {note.author}</p>
                  <p className="mt-4 text-base leading-7 text-[color:var(--ink-soft)]">{note.summary}</p>
                </article>
              ))}
            </div>
          </AnimatedSection>

          <AnimatedSection delay={0.06} className="glass-panel rounded-[2.4rem] p-6 sm:p-8">
            <p className="eyebrow">Reports</p>
            <h2 className="mt-4 font-serif text-4xl text-[color:var(--foreground)]">Downloadable PDFs</h2>
            <div className="mt-8 grid gap-4">
              {dashboard.reports.map((report) => (
                <div key={report.id} className="rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[rgba(255,255,255,0.52)] p-5">
                  <p className="text-lg font-semibold text-[color:var(--foreground)]">{report.title}</p>
                  <p className="mt-2 text-sm uppercase tracking-[0.18em] text-[color:var(--brand-green-deep)]">{report.periodLabel}</p>
                  <p className="mt-4 text-base leading-7 text-[color:var(--ink-soft)]">{report.summary}</p>
                  <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-[color:var(--ink-soft)]">Created {formatDate(report.createdAt)}</p>
                    <a href={`/api/portal/me/reports/${report.id}`} className="button-secondary">
                      Download PDF
                    </a>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-[1.5rem] border border-[rgba(19,38,32,0.12)] bg-[linear-gradient(135deg,rgba(15,95,82,0.08),rgba(14,108,200,0.06))] p-5 text-base leading-7 text-[color:var(--ink-soft)]">
              Need help with portal access or support details? Contact your FEZA coordinator at <a className="font-semibold text-[color:var(--foreground)] underline-offset-4 hover:underline" href={supportEmailHref}>{dashboard.client.supportEmail}</a> or call <a className="font-semibold text-[color:var(--foreground)] underline-offset-4 hover:underline" href={supportPhoneHref}>{dashboard.client.supportPhone}</a>.
            </div>
          </AnimatedSection>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <AnimatedSection className="rounded-[2rem]">
            <PortalSupportRequestForm
              title="Send a secure request to FEZA admin"
              description="Messages from your portal dashboard go directly to the FEZA admin inbox for support, password help, or email recovery."
              supportEmail={dashboard.client.supportEmail}
              supportPhone={dashboard.client.supportPhone}
            />
          </AnimatedSection>

          <AnimatedSection delay={0.06} className="rounded-[2rem]">
            <PortalAccountSettingsCard
              currentEmail={session.email}
              title="Change your portal email or password"
              description="Update the login details you use for this FEZA portal so they are easier to remember."
            />
          </AnimatedSection>
        </div>
      </div>
    </section>
  );
}