import Link from "next/link";
import { Badge, Card, CardHeader, EmptyState, Stat, statusTone } from "@/components/ui/kit";
import { db } from "@/lib/db";
import { faDate, faDateTime, faNum, faTime } from "@/lib/fa";
import { isLiveEmail, emailProvider } from "@/lib/email/send";

export const dynamic = "force-dynamic";

export const metadata = { title: "داشبورد" };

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
    db.webinar.findMany({
      where: { startsAt: { gt: now }, status: { in: ["published", "draft"] } },
      orderBy: { startsAt: "asc" },
      take: 5,
    }),
    db.registration.count({ where: { status: "confirmed" } }),
    db.certificate.count({ where: { status: "active" } }),
    db.registration.count({ where: { approvalStatus: "pending" } }),
    db.emailJob.count({ where: { status: { in: ["queued", "sending"] } } }),
    db.emailJob.count({ where: { status: { in: ["failed", "bounced"] } } }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
    db.registration.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { webinar: { select: { title: true, slug: true } } },
    }),
    db.webinar.findMany({
      where: { startsAt: { lt: now }, status: { in: ["published", "completed"] } },
      orderBy: { startsAt: "desc" },
      take: 4,
    }),
  ]);

  const eligibleRows = await db.registration.findMany({
    where: { attendanceStatus: "attended", approvalStatus: "approved", certificate: null },
    select: { id: true },
  });

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-ink">داشبورد</h1>
          <p className="mt-1 text-[13px] text-ink-muted">
            نگاهی کوتاه به ثبت‌نام‌ها، حضور و ارسال گواهی‌نامه‌ها.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/webinars/new"
            className="inline-flex h-9 items-center rounded-lg bg-brand px-4 text-[13px] font-medium text-white hover:bg-brand-hover"
          >
            وبینار جدید
          </Link>
          <Link
            href="/admin/emails"
            className="inline-flex h-9 items-center rounded-lg border border-line bg-surface px-4 text-[13px] font-medium text-ink-soft hover:border-line-strong"
          >
            صف ایمیل‌ها
          </Link>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="ثبت‌نام‌های تأییدشده" value={faNum(totalRegistrations)} />
        <Stat label="گواهی‌نامه‌های فعال" value={faNum(certificates)} />
        <Stat label="در انتظار تأیید" value={faNum(pendingApprovals)} />
        <Stat label="آماده صدور گواهی" value={faNum(eligibleRows.length)} hint="حاضر + تأییدشده" />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Card className="flex items-center justify-between gap-3 p-4">
          <div>
            <p className="text-[12px] text-ink-muted">ایمیل‌های در صف</p>
            <p className="fa-num mt-1 text-[19px] font-semibold text-ink">{faNum(queuedJobs)}</p>
          </div>
          <Link href="/admin/emails" className="text-[12.5px] font-medium text-brand">
            دیدن صف
          </Link>
        </Card>
        <Card className="flex items-center justify-between gap-3 p-4">
          <div>
            <p className="text-[12px] text-ink-muted">ایمیل‌های ناموفق</p>
            <p className="fa-num mt-1 text-[19px] font-semibold text-ink">{faNum(failedJobs)}</p>
          </div>
          <Link href="/admin/emails?status=failed" className="text-[12.5px] font-medium text-brand">
            بررسی و ارسال دوباره
          </Link>
        </Card>
      </div>

      <div className="mt-4 rounded-lg border border-line bg-tint px-4 py-3 text-[12.5px] text-ink-soft">
        وضعیت ارسال ایمیل:{" "}
        {isLiveEmail() ? (
          <span className="font-medium text-success">
            فعال — همه ایمیل‌ها از طریق {emailProvider() || "سرویس ایمیل"} فرستاده می‌شود.
          </span>
        ) : (
          <span className="font-medium text-warning">
            آزمایشی — ایمیل‌ها فقط ثبت می‌شوند و به شرکت‌کنندگان نمی‌رسند.
          </span>
        )}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="وبینارهای پیش‌رو"
            action={
              <Link href="/admin/webinars" className="text-[12.5px] font-medium text-brand">
                همه وبینارها
              </Link>
            }
          />
          <div className="px-4 pb-2">
            {upcoming.length === 0 ? (
              <EmptyState title="وبیناری در پیش نیست" body="یک وبینار جدید بسازید تا ثبت‌نام آغاز شود." />
            ) : (
              upcoming.map((webinar) => (
                <Link
                  key={webinar.id}
                  href={`/admin/webinars/${webinar.id}`}
                  className="flex items-center justify-between gap-3 border-b border-line py-3 last:border-0 hover:bg-tint"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-ink">{webinar.title}</p>
                    <p className="fa-num mt-0.5 text-[11.5px] text-ink-muted">
                      {faDate(webinar.startsAt)} — {faTime(webinar.startsAt)}
                    </p>
                  </div>
                  <Badge tone={statusTone(webinar.status)}>{webinar.status === "published" ? "منتشرشده" : "پیش‌نویس"}</Badge>
                </Link>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="آخرین ثبت‌نام‌ها"
            action={
              <Link href="/admin/registrations" className="text-[12.5px] font-medium text-brand">
                همه ثبت‌نام‌ها
              </Link>
            }
          />
          <div className="px-4 pb-2">
            {recentRegistrations.length === 0 ? (
              <EmptyState title="هنوز ثبت‌نامی نیست" body="پس از انتشار وبینار، ثبت‌نام‌ها اینجا نمایش داده می‌شود." />
            ) : (
              recentRegistrations.map((registration) => (
                <div
                  key={registration.id}
                  className="flex items-center justify-between gap-3 border-b border-line py-3 last:border-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-ink">
                      {registration.firstName} {registration.lastName}
                    </p>
                    <p className="truncate text-[11.5px] text-ink-muted">{registration.webinar.title}</p>
                  </div>
                  <span className="fa-num shrink-0 text-[11.5px] text-ink-faint">
                    {faDate(registration.createdAt)}
                  </span>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="رویدادهای اخیر" action={<Link href="/admin/audit" className="text-[12.5px] font-medium text-brand">گزارش کامل</Link>} />
          <div className="px-4 pb-2">
            {recentAudit.length === 0 ? (
              <EmptyState title="رویدادی ثبت نشده" />
            ) : (
              recentAudit.map((entry) => (
                <div key={entry.id} className="border-b border-line py-2.5 last:border-0">
                  <p className="text-[12.5px] text-ink-soft">{entry.action}</p>
                  <p className="fa-num mt-0.5 text-[11px] text-ink-faint">{faDateTime(entry.createdAt)}</p>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="وبینارهای گذشته" />
          <div className="px-4 pb-2">
            {pastWebinars.length === 0 ? (
              <EmptyState title="وبیناری برگزار نشده" />
            ) : (
              pastWebinars.map((webinar) => (
                <Link
                  key={webinar.id}
                  href={`/admin/webinars/${webinar.id}`}
                  className="flex items-center justify-between gap-3 border-b border-line py-3 last:border-0 hover:bg-tint"
                >
                  <p className="truncate text-[13px] font-medium text-ink">{webinar.title}</p>
                  <span className="fa-num shrink-0 text-[11.5px] text-ink-faint">{faDate(webinar.startsAt)}</span>
                </Link>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
