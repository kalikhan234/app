import Link from "next/link";
import { Badge, Card, CardHeader, Stat, statusTone } from "@/components/ui/kit";
import { db } from "@/lib/db";
import { formatInZone, timeAgo } from "@/lib/dates";
import { isLiveEmail, emailProvider } from "@/lib/email/send";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const now = new Date();
  const [
    upcoming,
    totalRegistrations,
    certificates,
    pendingApprovals,
    queuedJobs,
    failedJobs,
    recentAudit,
    recentRegistrations,
    pastWebinars,
  ] = await Promise.all([
    db.webinar.findMany({ where: { startsAt: { gt: now }, status: { in: ["published", "draft"] } }, orderBy: { startsAt: "asc" }, take: 5 }),
    db.registration.count({ where: { status: "confirmed" } }),
    db.certificate.count({ where: { status: "active" } }),
    db.registration.count({ where: { approvalStatus: "pending" } }),
    db.emailJob.count({ where: { status: { in: ["queued", "sending"] } } }),
    db.emailJob.count({ where: { status: { in: ["failed", "bounced"] } } }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
    db.registration.findMany({ orderBy: { createdAt: "desc" }, take: 6, include: { webinar: { select: { title: true, slug: true } } } }),
    db.webinar.findMany({ where: { startsAt: { lt: now }, status: { in: ["published", "completed"] } }, orderBy: { startsAt: "desc" }, take: 4 }),
  ]);

  const eligibleRows = await db.registration.findMany({
    where: { attendanceStatus: "attended", approvalStatus: "approved", certificate: null },
    select: { id: true },
  });

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">Dashboard</h1>
          <p className="mt-1 text-sm text-ink-muted">Registrations, attendance and certificate delivery at a glance.</p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/admin/webinars/new"
            className="inline-flex h-9 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover"
          >
            New webinar
          </Link>
          <Link
            href="/admin/emails"
            className="inline-flex h-9 items-center rounded-lg border border-line bg-white px-4 text-sm font-medium text-ink-soft hover:border-line-strong"
          >
            Email queue
          </Link>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Confirmed registrations" value={totalRegistrations} hint={`${pendingApprovals} awaiting approval`} />
        <Stat label="Active certificates" value={certificates} hint={`${eligibleRows.length} eligible, not issued`} />
        <Stat label="Emails queued" value={queuedJobs} hint={`${failedJobs} failed or bounced`} />
        <Stat label="Upcoming sessions" value={upcoming.length} hint={upcoming[0] ? formatInZone(upcoming[0].startsAt, upcoming[0].timezone) : "Nothing scheduled"} />
      </div>

      {!isLiveEmail() && (
        <div className="mt-4 rounded-xl border border-warning/30 bg-warning-soft px-4 py-3 text-xs leading-relaxed text-warning">
          <strong className="font-semibold">Email provider not connected.</strong> Messages are recorded in the queue and
          rendered to the server log instead of being delivered. Add <code className="font-mono">RESEND_API_KEY</code> and{" "}
          <code className="font-mono">EMAIL_FROM</code> in Settings → Environment variables to send real email.
        </div>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader
            title="Upcoming webinars"
            subtitle="Registration links and certificate readiness"
            action={<Link href="/admin/webinars" className="text-xs font-medium text-brand hover:underline">View all</Link>}
          />
          <div className="divide-y divide-line">
            {upcoming.length === 0 && <p className="px-5 py-8 text-sm text-ink-muted">No upcoming webinars. Create one to open registration.</p>}
            {upcoming.map((webinar) => (
              <div key={webinar.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <Link href={`/admin/webinars/${webinar.id}`} className="truncate text-sm font-medium text-ink hover:text-brand">
                    {webinar.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-ink-muted">{formatInZone(webinar.startsAt, webinar.timezone)}</p>
                </div>
                <Badge tone={statusTone(webinar.status)}>{webinar.status}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Latest registrations" subtitle="Newest first" action={<Link href="/admin/registrations" className="text-xs font-medium text-brand hover:underline">All</Link>} />
          <div className="divide-y divide-line">
            {recentRegistrations.length === 0 && <p className="px-5 py-8 text-sm text-ink-muted">No registrations yet.</p>}
            {recentRegistrations.map((reg) => (
              <div key={reg.id} className="px-5 py-3">
                <p className="truncate text-sm text-ink">
                  {reg.firstName} {reg.lastName}
                </p>
                <p className="truncate text-xs text-ink-muted">{reg.webinar.title}</p>
                <p className="mt-0.5 text-[11px] text-ink-faint">{timeAgo(reg.createdAt)}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader title="Attendance follow-up" subtitle="Past sessions that still need marking" />
          <div className="divide-y divide-line">
            {pastWebinars.length === 0 && <p className="px-5 py-8 text-sm text-ink-muted">No past sessions yet.</p>}
            {pastWebinars.map((webinar) => (
              <Link key={webinar.id} href={`/admin/attendance?webinarId=${webinar.id}`} className="flex items-center justify-between px-5 py-3.5 hover:bg-tint">
                <div>
                  <p className="text-sm text-ink">{webinar.title}</p>
                  <p className="text-xs text-ink-muted">{formatInZone(webinar.startsAt, webinar.timezone)}</p>
                </div>
                <span className="text-xs font-medium text-brand">Mark attendance →</span>
              </Link>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Recent activity" subtitle={`Provider: ${emailProvider()}`} action={<Link href="/admin/audit" className="text-xs font-medium text-brand hover:underline">Audit log</Link>} />
          <div className="divide-y divide-line">
            {recentAudit.length === 0 && <p className="px-5 py-8 text-sm text-ink-muted">No activity recorded yet.</p>}
            {recentAudit.map((entry) => (
              <div key={entry.id} className="px-5 py-3">
                <p className="text-[13px] text-ink">
                  <span className="font-medium">{entry.actorEmail}</span> {entry.action.replace(/[._]/g, " ")}
                </p>
                <p className="text-[11px] text-ink-faint">
                  {entry.entityType}
                  {entry.entityId ? ` · ${entry.entityId.slice(0, 12)}` : ""} · {timeAgo(entry.createdAt)}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
