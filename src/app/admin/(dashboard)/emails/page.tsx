import { Badge, Card, CardHeader, EmptyState, Stat, statusTone } from "@/components/ui/kit";
import { EmailComposer, RetryButton } from "@/components/admin/email-composer";
import { db } from "@/lib/db";
import { formatInZone } from "@/lib/dates";
import { emailProvider, isLiveEmail } from "@/lib/email/send";
import { EMAIL_KIND, EMAIL_STATUS, faNum, label } from "@/lib/fa";

export const dynamic = "force-dynamic";

export const metadata = { title: "ایمیل‌ها" };

export default async function EmailsPage() {
  const [batches, failedJobs, webinars, counts] = await Promise.all([
    db.emailBatch.findMany({
      include: { webinar: { select: { title: true, timezone: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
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
  const live = isLiveEmail();

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-[22px] font-bold text-ink">ایمیل‌ها</h1>
      <p className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-ink-muted">
        تاریخچه اعلان‌ها، وضعیت ارسال و تلاش دوباره. سرویس ارسال:
        <Badge tone={live ? "success" : "warning"}>{live ? emailProvider() : "حالت آزمایشی"}</Badge>
        {!live && <span className="text-[11.5px] text-ink-faint">برای ارسال واقعی، کلید سرویس ایمیل را در تنظیمات محیطی بگذارید.</span>}
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-4">
        <Stat label="در صف" value={faNum(queued)} hint="در انتظار ارسال" />
        <Stat label="ارسال شد" value={faNum(sent)} hint="پذیرفته‌شده توسط سرویس" />
        <Stat label="ناموفق" value={faNum(failed)} hint="قابل تلاش دوباره" />
        <Stat label="دسته‌ها" value={faNum(batches.length)} hint="آخرین ۲۰ مورد" />
      </div>

      <div className="mt-6">
        {webinars.length > 0 ? (
          <EmailComposer webinars={webinars} />
        ) : (
          <EmptyState title="هنوز وبیناری نیست" body="برای فرستادن اعلان، نخست یک وبینار بسازید." />
        )}
      </div>

      {failedJobs.length > 0 && (
        <Card className="mt-6">
          <CardHeader title="ارسال‌های ناموفق" description="علت را برطرف کنید و سپس دوباره بفرستید" />
          <div className="divide-y divide-line text-[12px]">
            {failedJobs.map((job) => (
              <div key={job.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <div>
                  <p className="font-medium text-ink">
                    {job.toEmail} · {label(EMAIL_KIND, job.kind)}
                  </p>
                  <p className="text-[11px] text-ink-faint">
                    {job.webinar.title} · تلاش {faNum(job.attempts)} از {faNum(job.maxAttempts)} ·{" "}
                    {job.errorMessage?.slice(0, 100) ?? "خطای نامعلوم"}
                  </p>
                </div>
                <RetryButton jobId={job.id} />
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="mt-6 overflow-hidden">
        <CardHeader title="تاریخچه ارسال‌ها" description="هر ردیف یک درخواست ارسال گروهی است" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-right text-[13px]">
            <thead className="border-b border-line bg-tint text-[11.5px] text-ink-faint">
              <tr>
                <th className="px-4 py-2.5 font-medium">وبینار</th>
                <th className="px-4 py-2.5 font-medium">نوع</th>
                <th className="px-4 py-2.5 font-medium">وضعیت</th>
                <th className="px-4 py-2.5 font-medium">گیرندگان</th>
                <th className="px-4 py-2.5 font-medium">ارسال / ناموفق</th>
                <th className="px-4 py-2.5 font-medium">زمان</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {batches.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[12px] text-ink-muted">
                    هنوز ارسالی ثبت نشده است.
                  </td>
                </tr>
              )}
              {batches.map((batch) => (
                <tr key={batch.id} className="hover:bg-tint/50">
                  <td className="px-4 py-2.5 text-[12.5px] text-ink">{batch.webinar.title}</td>
                  <td className="px-4 py-2.5 text-[12px] text-ink-soft">{label(EMAIL_KIND, batch.kind)}</td>
                  <td className="px-4 py-2.5">
                    <Badge tone={statusTone(batch.status)}>{label(EMAIL_STATUS, batch.status)}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-[12px] text-ink-soft">{faNum(batch.totalCount)}</td>
                  <td className="px-4 py-2.5 text-[12px] text-ink-soft">
                    {faNum(batch.sentCount)} / {faNum(batch.failedCount)}
                  </td>
                  <td className="px-4 py-2.5 text-[11.5px] text-ink-faint">
                    {formatInZone(batch.createdAt, "Asia/Kabul", { dateStyle: "short", timeStyle: "short" })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <p className="mt-4 text-[11.5px] leading-[1.9] text-ink-faint">
        یادآوری‌های زمان‌بندی‌شده با نشانی <code className="rounded bg-tint px-1">/api/cron/tick</code> اجرا می‌شوند.
        آخرین بازخوانی: {formatInZone(new Date(), "Asia/Kabul", { dateStyle: "short", timeStyle: "short" })}
      </p>
    </div>
  );
}
