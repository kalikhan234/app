import Link from "next/link";
import { Stat } from "@/components/ui/kit";
import { CertificateTable, type CertificateRow } from "@/components/admin/certificate-table";
import { db } from "@/lib/db";
import { formatInZone } from "@/lib/dates";
import { faNum } from "@/lib/fa";

export const dynamic = "force-dynamic";

export const metadata = { title: "گواهی‌نامه‌ها" };

export default async function CertificatesPage({
  searchParams,
}: {
  searchParams: Promise<{ webinarId?: string }>;
}) {
  const { webinarId } = await searchParams;

  const [certificates, webinars] = await Promise.all([
    db.certificate.findMany({
      where: webinarId ? { webinarId } : undefined,
      include: {
        registration: { select: { email: true } },
        webinar: { select: { title: true, timezone: true } },
      },
      orderBy: { issueDate: "desc" },
      take: 500,
    }),
    db.webinar.findMany({ orderBy: { startsAt: "desc" }, select: { id: true, title: true } }),
  ]);

  const rows: CertificateRow[] = certificates.map((certificate) => ({
    certificateId: certificate.certificateId,
    participantName: certificate.participantName,
    participantEmail: certificate.registration.email,
    webinarTitle: certificate.webinar.title,
    issuedAt: formatInZone(certificate.issueDate, certificate.webinar.timezone),
    status: certificate.status,
    emailStatus: certificate.emailedAt ? "sent" : "pending",
    downloadUrl: `/api/certificates/${certificate.certificateId}/download`,
    revokeReason: certificate.revokeReason,
  }));

  const active = rows.filter((row) => row.status === "active").length;
  const emailed = rows.filter((row) => row.emailStatus === "sent").length;

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-[22px] font-bold text-ink">گواهی‌نامه‌ها</h1>
      <p className="mt-1 text-[13px] text-ink-muted">
        گواهی‌نامه‌های صادرشده را دانلود، تأیید یا باطل کنید.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Stat label="صادر شده" value={faNum(rows.length)} hint="از آغاز" />
        <Stat label="معتبر" value={faNum(active)} hint="قابل تأیید در این لحظه" />
        <Stat label="ارسال‌شده با ایمیل" value={faNum(emailed)} hint="به شرکت‌کننده رسیده" />
      </div>

      <div className="mt-5 flex flex-wrap gap-2 text-[12px]">
        <Link
          href="/admin/certificates"
          className={`rounded-lg border px-3 py-1.5 ${
            !webinarId ? "border-brand bg-brand-soft text-brand" : "border-line bg-surface text-ink-soft"
          }`}
        >
          همه وبینارها
        </Link>
        {webinars.slice(0, 6).map((webinar) => (
          <Link
            key={webinar.id}
            href={`/admin/certificates?webinarId=${webinar.id}`}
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
        <CertificateTable rows={rows} />
      </div>
    </div>
  );
}
