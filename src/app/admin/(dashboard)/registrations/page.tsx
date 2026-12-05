import Link from "next/link";
import { Card } from "@/components/ui/kit";
import { RegistrationTable, type RegistrationRow } from "@/components/admin/registration-table";
import { ImportPanel } from "@/components/admin/import-panel";
import { db } from "@/lib/db";
import { formatInZone } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function RegistrationsPage({
  searchParams,
}: {
  searchParams: Promise<{ webinarId?: string; status?: string }>;
}) {
  const { webinarId } = await searchParams;

  const [webinars, registrations] = await Promise.all([
    db.webinar.findMany({ orderBy: { startsAt: "desc" }, select: { id: true, title: true } }),
    db.registration.findMany({
      where: webinarId ? { webinarId } : undefined,
      include: {
        webinar: { select: { title: true, timezone: true } },
        certificate: { select: { certificateId: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 1000,
    }),
  ]);

  const rows: RegistrationRow[] = registrations.map((reg) => ({
    id: reg.id,
    code: reg.code,
    firstName: reg.firstName,
    lastName: reg.lastName,
    email: reg.email,
    status: reg.status,
    approvalStatus: reg.approvalStatus,
    attendanceStatus: reg.attendanceStatus,
    minutesAttended: reg.minutesAttended,
    createdAt: formatInZone(reg.createdAt, reg.webinar.timezone),
    webinarId: reg.webinarId,
    webinarTitle: reg.webinar.title,
    certificateId: reg.certificate?.certificateId ?? null,
  }));

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">Registrations</h1>
          <p className="mt-1 text-sm text-ink-muted">Approve, cancel or resend confirmations across sessions.</p>
        </div>
        <a
          href={`/api/admin/registrations/export${webinarId ? `?webinarId=${webinarId}` : ""}`}
          className="inline-flex h-9 items-center rounded-lg border border-line bg-white px-4 text-sm text-ink-soft hover:border-line-strong"
        >
          Export CSV
        </a>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 text-xs">
        <Link
          href="/admin/registrations"
          className={`rounded-lg border px-3 py-1.5 ${!webinarId ? "border-brand bg-brand/5 text-brand-deep" : "border-line bg-white text-ink-soft"}`}
        >
          All webinars
        </Link>
        {webinars.slice(0, 6).map((webinar) => (
          <Link
            key={webinar.id}
            href={`/admin/registrations?webinarId=${webinar.id}`}
            className={`rounded-lg border px-3 py-1.5 ${
              webinarId === webinar.id ? "border-brand bg-brand/5 text-brand-deep" : "border-line bg-white text-ink-soft"
            }`}
          >
            {webinar.title.length > 38 ? `${webinar.title.slice(0, 38)}…` : webinar.title}
          </Link>
        ))}
      </div>

      <div className="mt-5">
        <RegistrationTable rows={rows} mode="registrations" />
      </div>

      <div className="mt-6 max-w-2xl">
        <ImportPanel webinars={webinars} />
      </div>
    </div>
  );
}
