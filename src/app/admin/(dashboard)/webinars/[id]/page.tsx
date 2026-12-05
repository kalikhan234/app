import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, CardHeader, statusTone } from "@/components/ui/kit";
import { WebinarForm } from "@/components/admin/webinar-form";
import { db } from "@/lib/db";
import { formatInZone } from "@/lib/dates";
import { toZonedInput } from "@/lib/form-dates";

export const dynamic = "force-dynamic";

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

  const attended = await db.registration.count({ where: { webinarId: id, attendanceStatus: "attended" } });

  return (
    <div className="mx-auto max-w-5xl">
      <nav className="text-xs text-ink-muted">
        <Link href="/admin/webinars" className="hover:text-brand">
          Webinars
        </Link>
        <span className="mx-1.5">/</span>
        <span className="text-ink">{webinar.title}</span>
      </nav>

      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">{webinar.title}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {formatInZone(webinar.startsAt, webinar.timezone)} · {webinar.timezone.replace(/_/g, " ")} ·{" "}
            <Badge tone={statusTone(webinar.status)}>{webinar.status}</Badge>
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link href={`/admin/participants?webinarId=${webinar.id}`} className="rounded-lg border border-line bg-white px-3 py-1.5 text-ink-soft hover:border-line-strong">
            Participants ({webinar._count.registrations})
          </Link>
          <Link href={`/admin/attendance?webinarId=${webinar.id}`} className="rounded-lg border border-line bg-white px-3 py-1.5 text-ink-soft hover:border-line-strong">
            Attendance ({attended} attended)
          </Link>
          <Link href={`/admin/certificates?webinarId=${webinar.id}`} className="rounded-lg border border-line bg-white px-3 py-1.5 text-ink-soft hover:border-line-strong">
            Certificates ({webinar._count.certificates})
          </Link>
          <a href={`/webinars/${webinar.slug}`} target="_blank" rel="noreferrer" className="rounded-lg border border-line bg-white px-3 py-1.5 text-ink-soft hover:border-line-strong">
            Public page ↗
          </a>
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_300px]">
        <div>
          <WebinarForm
            templates={templates.map((t) => ({ id: t.id, name: t.name, isDefault: t.isDefault }))}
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
            <CardHeader title="Email schedule" subtitle="Planned send times" />
            <div className="divide-y divide-line text-xs">
              {webinar.schedules.length === 0 && <p className="px-4 py-5 text-ink-muted">No schedule planned yet.</p>}
              {webinar.schedules.map((schedule) => (
                <div key={schedule.id} className="flex items-center justify-between gap-2 px-4 py-2.5">
                  <div>
                    <p className="font-medium text-ink">{schedule.kind.replace(/_/g, " ")}</p>
                    <p className="text-[11px] text-ink-faint">{formatInZone(schedule.scheduledFor, webinar.timezone)}</p>
                  </div>
                  <Badge tone={statusTone(schedule.status)}>{schedule.status}</Badge>
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-semibold text-ink">Certificate rule</p>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              A certificate can be issued when the registration is approved, the participant is marked attended, and they
              attended at least {webinar.minAttendanceMinutes} minutes.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
