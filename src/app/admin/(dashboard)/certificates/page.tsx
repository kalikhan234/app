import Link from "next/link";
import { Stat } from "@/components/ui/kit";
import { CertificateTable, type CertificateRow } from "@/components/admin/certificate-table";
import { db } from "@/lib/db";
import { formatInZone } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function CertificatesPage({ searchParams }: { searchParams: Promise<{ webinarId?: string }> }) {
  const { webinarId } = await searchParams;

  const [certificates, webinars] = await Promise.all([
    db.certificate.findMany({
      where: webinarId ? { webinarId } : undefined,
      include: {
        registration: { select: { email: true } },
        webinar: { select: { title: true, timezone: true } },
      },
      orderBy: { issueDate: "desc" },
      take: 1000,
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
  const failedEmails = rows.filter((row) => row.emailStatus === "failed").length;

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">Certificates</h1>
      <p className="mt-1 text-sm text-ink-muted">Download, verify or revoke issued certificates.</p>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Stat label="Issued" value={String(rows.length)} hint="All time" />
        <Stat label="Valid" value={String(active)} hint="Verifiable right now" />
        <Stat label="Email failures" value={String(failedEmails)} hint="Retry from the emails screen" />
      </div>

      <div className="mt-5 flex flex-wrap gap-2 text-xs">
        <Link
          href="/admin/certificates"
          className={`rounded-lg border px-3 py-1.5 ${!webinarId ? "border-brand bg-brand/5 text-brand-deep" : "border-line bg-white text-ink-soft"}`}
        >
          All webinars
        </Link>
        {webinars.slice(0, 6).map((webinar) => (
          <Link
            key={webinar.id}
            href={`/admin/certificates?webinarId=${webinar.id}`}
            className={`rounded-lg border px-3 py-1.5 ${
              webinarId === webinar.id ? "border-brand bg-brand/5 text-brand-deep" : "border-line bg-white text-ink-soft"
            }`}
          >
            {webinar.title.length > 38 ? `${webinar.title.slice(0, 38)}…` : webinar.title}
          </Link>
        ))}
      </div>

      <div className="mt-5">
        <CertificateTable rows={rows} />
      </div>
    </div>
  );
}
