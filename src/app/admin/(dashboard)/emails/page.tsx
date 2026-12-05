import { Badge, Card, CardHeader, EmptyState, Stat, statusTone } from "@/components/ui/kit";
import { EmailComposer, RetryButton } from "@/components/admin/email-composer";
import { db } from "@/lib/db";
import { formatInZone, timeAgo } from "@/lib/dates";
import { emailProvider, isLiveEmail } from "@/lib/email/send";

export const dynamic = "force-dynamic";

export default async function EmailsPage() {
  const [batches, failedJobs, webinars, counts] = await Promise.all([
    db.emailBatch.findMany({
      include: { webinar: { select: { title: true, timezone: true } } },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    db.emailJob.findMany({
      where: { status: "failed" },
      include: { webinar: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    db.webinar.findMany({ orderBy: { startsAt: "desc" }, select: { id: true, title: true } }),
    db.emailJob.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const byStatus = Object.fromEntries(counts.map((row) => [row.status, row._count._all]));
  const queued = (byStatus.queued ?? 0) + (byStatus.sending ?? 0);
  const sent = (byStatus.sent ?? 0) + (byStatus.delivered ?? 0);
  const failed = byStatus.failed ?? 0;

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">Emails</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Notification history, delivery state and retries. Provider:{" "}
        <Badge tone={isLiveEmail() ? "ok" : "warn"}>{emailProvider()}</Badge>
        {!isLiveEmail() && <span className="ml-2 text-xs text-ink-faint">Set RESEND_API_KEY to deliver real email.</span>}
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-4">
        <Stat label="Queued" value={String(queued)} hint="Waiting to send" />
        <Stat label="Sent" value={String(sent)} hint="Accepted by provider" />
        <Stat label="Failed" value={String(failed)} hint="Retryable" />
        <Stat label="Batches" value={String(batches.length)} hint="Recent 30" />
      </div>

      <div className="mt-6">
        {webinars.length > 0 ? (
          <EmailComposer webinars={webinars} />
        ) : (
          <EmptyState title="No webinars yet" description="Create a webinar to send notifications." />
        )}
      </div>

      {failedJobs.length > 0 && (
        <Card className="mt-6">
          <CardHeader title="Failed deliveries" subtitle="Fix the cause, then retry individually" />
          <div className="divide-y divide-line text-xs">
            {failedJobs.map((job) => (
              <div key={job.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <div>
                  <p className="font-medium text-ink">
                    {job.toEmail} · {job.kind.replace(/_/g, " ")}
                  </p>
                  <p className="text-[11px] text-ink-faint">
                    {job.webinar.title} · attempts {job.attempts}/{job.maxAttempts} · {job.errorMessage?.slice(0, 120) ?? "Unknown error"}
                  </p>
                </div>
                <RetryButton jobId={job.id} />
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="mt-6 overflow-hidden">
        <CardHeader title="Batch history" subtitle="One row per send request" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-line bg-tint text-[11px] uppercase tracking-[0.08em] text-ink-faint">
              <tr>
                <th className="px-4 py-2.5 font-medium">Webinar</th>
                <th className="px-4 py-2.5 font-medium">Type</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Recipients</th>
                <th className="px-4 py-2.5 font-medium">Sent / failed</th>
                <th className="px-4 py-2.5 font-medium">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {batches.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-ink-muted">
                    No batches yet.
                  </td>
                </tr>
              )}
              {batches.map((batch) => (
                <tr key={batch.id} className="hover:bg-tint/50">
                  <td className="px-4 py-2.5 text-xs text-ink">{batch.webinar.title}</td>
                  <td className="px-4 py-2.5 text-xs text-ink-soft">{batch.kind.replace(/_/g, " ")}</td>
                  <td className="px-4 py-2.5">
                    <Badge tone={statusTone(batch.status)}>{batch.status.replace(/_/g, " ")}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-ink-soft">{batch.totalCount}</td>
                  <td className="px-4 py-2.5 text-xs text-ink-soft">
                    {batch.sentCount} / {batch.failedCount}
                  </td>
                  <td className="px-4 py-2.5 text-[11px] text-ink-faint">{timeAgo(batch.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <p className="mt-4 text-[11px] text-ink-faint">
        Scheduled notifications run from the cron endpoint <code className="rounded bg-tint px-1">/api/cron/tick</code>. Last
        refresh: {formatInZone(new Date(), "UTC")}.
      </p>
    </div>
  );
}
