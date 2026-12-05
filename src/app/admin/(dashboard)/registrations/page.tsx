import Link from "next/link";
import { RegistrationTable, type RegistrationRow } from "@/components/admin/registration-table";
import { ImportPanel } from "@/components/admin/import-panel";
import { db } from "@/lib/db";
import { formatInZone } from "@/lib/dates";

export const dynamic = "force-dynamic";

export const metadata = { title: "ثبت‌نام‌ها" };

export default async function RegistrationsPage({
  searchParams,
}: {
  searchParams: Promise<{ webinarId?: string }>;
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
      take: 500,
    }),
  ]);

  const rows: RegistrationRow[] = registrations.map((registration) => ({
    id: registration.id,
    code: registration.code,
    firstName: registration.firstName,
    lastName: registration.lastName,
    email: registration.email,
    status: registration.status,
    approvalStatus: registration.approvalStatus,
    attendanceStatus: registration.attendanceStatus,
    minutesAttended: registration.minutesAttended,
    createdAt: formatInZone(registration.createdAt, registration.webinar.timezone),
    webinarId: registration.webinarId,
    webinarTitle: registration.webinar.title,
    certificateId: registration.certificate?.certificateId ?? null,
  }));

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-ink">ثبت‌نام‌ها</h1>
          <p className="mt-1 text-[13px] text-ink-muted">
            تأیید، لغو یا ارسال دوباره ایمیل تأیید در همه جلسه‌ها.
          </p>
        </div>
        <a
          href={`/api/admin/registrations/export${webinarId ? `?webinarId=${webinarId}` : ""}`}
          className="inline-flex h-9 items-center rounded-lg border border-line bg-surface px-4 text-[13px] text-ink-soft hover:border-line-strong"
        >
          گرفتن CSV
        </a>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 text-[12px]">
        <Link
          href="/admin/registrations"
          className={`rounded-lg border px-3 py-1.5 ${
            !webinarId ? "border-brand bg-brand-soft text-brand" : "border-line bg-surface text-ink-soft"
          }`}
        >
          همه وبینارها
        </Link>
        {webinars.slice(0, 6).map((webinar) => (
          <Link
            key={webinar.id}
            href={`/admin/registrations?webinarId=${webinar.id}`}
            className={`rounded-lg border px-3 py-1.5 ${
              webinarId === webinar.id
                ? "border-brand bg-brand-soft text-brand"
                : "border-line bg-surface text-ink-soft"
            }`}
          >
            {webinar.title.length > 34 ? `${webinar.title.slice(0, 34)}…` : webinar.title}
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
