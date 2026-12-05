import Link from "next/link";
import { EmptyState, StatusPill } from "@/components/ui/kit";
import { AttendanceBoard, type AttendanceRow } from "@/components/admin/attendance-board";
import { db } from "@/lib/db";
import { formatInZone } from "@/lib/dates";
import { checkEligibility } from "@/lib/certificates/service";

export const dynamic = "force-dynamic";

export default async function AttendancePage({ searchParams }: { searchParams: Promise<{ webinarId?: string }> }) {
  const { webinarId } = await searchParams;
  const webinars = await db.webinar.findMany({ orderBy: { startsAt: "desc" } });

  if (!webinarId) {
    return (
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">Attendance</h1>
        <p className="mt-1 text-sm text-ink-muted">Pick a webinar to record attendance and unlock certificate eligibility.</p>
        {webinars.length === 0 ? (
          <div className="mt-6">
            <EmptyState title="No webinars yet" description="Create a webinar first, then record attendance here." />
          </div>
        ) : (
          <div className="mt-5 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
            {webinars.map((webinar) => (
              <Link key={webinar.id} href={`/admin/attendance?webinarId=${webinar.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-tint/60">
                <div>
                  <p className="text-sm font-medium text-ink">{webinar.title}</p>
                  <p className="text-[11px] text-ink-faint">
                    {formatInZone(webinar.startsAt, webinar.timezone)} · minimum {webinar.minAttendanceMinutes} min
                  </p>
                </div>
                <StatusPill status={webinar.status} />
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
      registrations: { orderBy: [{ lastName: "asc" }, { firstName: "asc" }], include: { certificate: { select: { certificateId: true } } } },
    },
  });

  if (!webinar) {
    return (
      <div className="mx-auto max-w-3xl">
        <EmptyState title="Webinar not found" description="It may have been deleted." />
      </div>
    );
  }

  const rows: AttendanceRow[] = webinar.registrations.map((reg) => {
    const eligibility = checkEligibility(reg, webinar.minAttendanceMinutes);
    return {
      id: reg.id,
      code: reg.code,
      name: `${reg.firstName} ${reg.lastName}`,
      email: reg.email,
      status: reg.status,
      approvalStatus: reg.approvalStatus,
      attendanceStatus: reg.attendanceStatus,
      minutesAttended: reg.minutesAttended,
      eligible: eligibility.eligible && !reg.certificate,
      reasons: eligibility.reasons,
      certificateId: reg.certificate?.certificateId ?? null,
    };
  });

  return (
    <div className="mx-auto max-w-6xl">
      <nav className="text-xs text-ink-muted">
        <Link href="/admin/attendance" className="hover:text-brand">
          Attendance
        </Link>
        <span className="mx-1.5">/</span>
        <span className="text-ink">{webinar.title}</span>
      </nav>
      <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-ink">Attendance</h1>
      <p className="mt-1 text-sm text-ink-muted">
        {formatInZone(webinar.startsAt, webinar.timezone)} · {webinar.durationMinutes} min. Certificates unlock once a
        participant is marked attended with at least {webinar.minAttendanceMinutes} minutes.
      </p>

      <div className="mt-5">
        <AttendanceBoard rows={rows} webinarId={webinar.id} minMinutes={webinar.minAttendanceMinutes} />
      </div>
    </div>
  );
}
