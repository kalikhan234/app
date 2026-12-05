import Link from "next/link";
import { EmptyState, StatusPill } from "@/components/ui/kit";
import { AttendanceBoard, type AttendanceRow } from "@/components/admin/attendance-board";
import { db } from "@/lib/db";
import { formatInZone } from "@/lib/dates";
import { checkEligibility } from "@/lib/certificates/service";
import { faNum, fullName } from "@/lib/fa";

export const dynamic = "force-dynamic";

export const metadata = { title: "حضور و غیاب" };

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ webinarId?: string }>;
}) {
  const { webinarId } = await searchParams;
  const webinars = await db.webinar.findMany({ orderBy: { startsAt: "desc" } });

  if (!webinarId) {
    return (
      <div className="mx-auto max-w-4xl">
        <h1 className="text-[22px] font-bold text-ink">حضور و غیاب</h1>
        <p className="mt-1 text-[13px] leading-[1.9] text-ink-muted">
          یک وبینار را انتخاب کنید تا حضور ثبت شود و شرایط صدور گواهی‌نامه روشن گردد.
        </p>
        {webinars.length === 0 ? (
          <div className="mt-6">
            <EmptyState title="هنوز وبیناری نیست" body="اول یک وبینار بسازید، سپس حضور را اینجا ثبت کنید." />
          </div>
        ) : (
          <div className="mt-5 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {webinars.map((webinar) => (
              <Link
                key={webinar.id}
                href={`/admin/attendance?webinarId=${webinar.id}`}
                className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-tint/60"
              >
                <div>
                  <p className="text-[13.5px] font-medium text-ink">{webinar.title}</p>
                  <p className="mt-0.5 text-[11.5px] text-ink-faint">
                    {formatInZone(webinar.startsAt, webinar.timezone)} · حداقل {faNum(webinar.minAttendanceMinutes)} دقیقه
                  </p>
                </div>
                <StatusPill status={webinar.status} label={webinar.status} />
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  const webinar = await db.webinar.findUnique({
    where: { id: webinarId },
    include: {
      registrations: {
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
        include: { certificate: { select: { certificateId: true } } },
      },
    },
  });

  if (!webinar) {
    return (
      <div className="mx-auto max-w-3xl">
        <EmptyState title="وبینار یافت نشد" body="ممکن است حذف شده باشد." />
      </div>
    );
  }

  const rows: AttendanceRow[] = webinar.registrations.map((registration) => {
    const eligibility = checkEligibility(registration, webinar.minAttendanceMinutes);
    return {
      id: registration.id,
      code: registration.code,
      name: fullName(registration.firstName, registration.lastName),
      email: registration.email,
      status: registration.status,
      approvalStatus: registration.approvalStatus,
      attendanceStatus: registration.attendanceStatus,
      minutesAttended: registration.minutesAttended,
      eligible: eligibility.eligible && !registration.certificate,
      reasons: eligibility.reasons,
      certificateId: registration.certificate?.certificateId ?? null,
    };
  });

  return (
    <div className="mx-auto max-w-6xl">
      <nav className="text-[12px] text-ink-muted">
        <Link href="/admin/attendance" className="hover:text-brand">
          حضور و غیاب
        </Link>
        <span className="mx-1.5">/</span>
        <span className="text-ink">{webinar.title}</span>
      </nav>
      <h1 className="mt-2 text-[22px] font-bold text-ink">حضور و غیاب</h1>
      <p className="mt-1 text-[13px] leading-[1.9] text-ink-muted">
        {formatInZone(webinar.startsAt, webinar.timezone)} · {faNum(webinar.durationMinutes)} دقیقه. گواهی‌نامه زمانی باز
        می‌شود که شرکت‌کننده حاضر علامت بخورد و دست‌کم {faNum(webinar.minAttendanceMinutes)} دقیقه حضور داشته باشد.
      </p>

      <div className="mt-5">
        <AttendanceBoard rows={rows} webinarId={webinar.id} minMinutes={webinar.minAttendanceMinutes} />
      </div>
    </div>
  );
}
