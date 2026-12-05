import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, CardHeader, statusTone } from "@/components/ui/kit";
import { WebinarForm } from "@/components/admin/webinar-form";
import { db } from "@/lib/db";
import { formatInZone } from "@/lib/dates";
import { toZonedInput } from "@/lib/form-dates";
import { EMAIL_KIND, faNum, label, WEBINAR_STATUS, tzLabel } from "@/lib/fa";

export const dynamic = "force-dynamic";

export const metadata = { title: "ویرایش وبینار" };

export default async function EditWebinarPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [webinar, templates] = await Promise.all([
    db.webinar.findUnique({
      where: { id },
      include: {
        _count: { select: { registrations: true, certificates: true } },
        schedules: { orderBy: { scheduledFor: "asc" } },
      },
    }),
    db.certificateTemplate.findMany({ orderBy: [{ isDefault: "desc" }, { name: "asc" }] }),
  ]);
  if (!webinar) notFound();

  const attended = await db.registration.count({
    where: { webinarId: id, attendanceStatus: "attended" },
  });

  return (
    <div className="mx-auto max-w-5xl">
      <nav className="text-[12px] text-ink-muted">
        <Link href="/admin/webinars" className="hover:text-brand">
          وبینارها
        </Link>
        <span className="mx-1.5">/</span>
        <span className="text-ink">{webinar.title}</span>
      </nav>

      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-ink">{webinar.title}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-ink-muted">
            <span>{formatInZone(webinar.startsAt, webinar.timezone)}</span>
            <span>·</span>
            <span>{tzLabel(webinar.timezone)}</span>
            <Badge tone={statusTone(webinar.status)}>{label(WEBINAR_STATUS, webinar.status)}</Badge>
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-[12px]">
          <Link
            href={`/admin/participants?webinarId=${webinar.id}`}
            className="rounded-lg border border-line bg-surface px-3 py-1.5 text-ink-soft hover:border-line-strong"
          >
            شرکت‌کنندگان ({faNum(webinar._count.registrations)})
          </Link>
          <Link
            href={`/admin/attendance?webinarId=${webinar.id}`}
            className="rounded-lg border border-line bg-surface px-3 py-1.5 text-ink-soft hover:border-line-strong"
          >
            حضور و غیاب ({faNum(attended)})
          </Link>
          <Link
            href={`/admin/certificates?webinarId=${webinar.id}`}
            className="rounded-lg border border-line bg-surface px-3 py-1.5 text-ink-soft hover:border-line-strong"
          >
            گواهی‌نامه‌ها ({faNum(webinar._count.certificates)})
          </Link>
          <a
            href={`/webinars/${webinar.slug}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-line bg-surface px-3 py-1.5 text-ink-soft hover:border-line-strong"
          >
            صفحه عمومی ↗
          </a>
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_300px]">
        <div>
          <WebinarForm
            templates={templates.map((template) => ({
              id: template.id,
              name: template.name,
              isDefault: template.isDefault,
            }))}
            initial={{
              id: webinar.id,
              title: webinar.title,
              slug: webinar.slug,
              description: webinar.description,
              speakerName: webinar.speakerName,
              speakerTitle: webinar.speakerTitle,
              startsAtLocal: toZonedInput(webinar.startsAt, webinar.timezone),
              durationMinutes: webinar.durationMinutes,
              timezone: webinar.timezone,
              meetingUrl: webinar.meetingUrl,
              registrationDeadlineLocal: toZonedInput(webinar.registrationDeadline, webinar.timezone),
              status: webinar.status,
              templateId: webinar.templateId ?? "",
              dayOfSendHour: webinar.dayOfSendHour,
              startNoticeMinutes: webinar.startNoticeMinutes,
              minAttendanceMinutes: webinar.minAttendanceMinutes,
            }}
          />
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="برنامه ایمیل‌ها" description="زمان‌های ارسال" />
            <div className="divide-y divide-line text-[12px]">
              {webinar.schedules.length === 0 && (
                <p className="px-4 py-5 text-ink-muted">هنوز برنامه‌ای ثبت نشده است.</p>
              )}
              {webinar.schedules.map((schedule) => (
                <div key={schedule.id} className="flex items-center justify-between gap-2 px-4 py-2.5">
                  <div>
                    <p className="font-medium text-ink">{label(EMAIL_KIND, schedule.kind)}</p>
                    <p className="mt-0.5 text-[11px] text-ink-faint">
                      {formatInZone(schedule.scheduledFor, webinar.timezone)}
                    </p>
                  </div>
                  <Badge tone={statusTone(schedule.status)}>{schedule.status}</Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <p className="text-[12.5px] font-semibold text-ink">شرط صدور گواهی‌نامه</p>
            <p className="mt-1.5 text-[12px] leading-[1.95] text-ink-muted">
              گواهی‌نامه زمانی صادر می‌شود که ثبت‌نام تأیید شده، شرکت‌کننده حاضر علامت خورده و دست‌کم{" "}
              {faNum(webinar.minAttendanceMinutes)} دقیقه در جلسه بوده باشد.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
