import { Badge, Button, Card, Field, inputClass } from "@/components/ui/kit";
import { db } from "@/lib/db";
import { faDate, CERTIFICATE_STATUS } from "@/lib/fa";

export const dynamic = "force-dynamic";

export const metadata = { title: "تأیید گواهی‌نامه" };

function normalise(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ cert?: string }>;
}) {
  const { cert } = await searchParams;
  const query = cert ? normalise(cert) : "";

  const certificate = query
    ? await db.certificate.findFirst({
        where: { certificateId: { equals: query } },
        include: { webinar: { select: { title: true, speakerName: true } } },
      })
    : null;

  return (
    <div className="mx-auto max-w-2xl px-5 py-12">
      <h1 className="text-[26px] font-bold text-ink">تأیید گواهی‌نامه</h1>
      <p className="mt-2 text-[13.5px] leading-[1.95] text-ink-soft">
        شناسه گواهی‌نامه را وارد کنید تا اصالت آن بررسی شود. شناسه در پایین گواهی‌نامه و در ایمیل
        ارسالی نوشته شده است.
      </p>

      <Card className="mt-6 p-5">
        <form method="get" className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Field label="شناسه گواهی‌نامه" htmlFor="cert" hint="نمونه: FRV-C-8K2M4Q7T">
              <input
                id="cert"
                name="cert"
                defaultValue={cert ?? ""}
                className={inputClass}
                placeholder="FRV-C-XXXXXXXX"
                dir="ltr"
                autoComplete="off"
                required
              />
            </Field>
          </div>
          <Button type="submit" className="sm:mb-0">بررسی</Button>
        </form>
      </Card>

      {query && !certificate && (
        <Card className="mt-4 border-warning/30 bg-warning-soft p-5">
          <p className="text-[13.5px] font-semibold text-warning">گواهی‌نامه‌ای با این شناسه یافت نشد.</p>
          <p className="mt-1.5 text-[12.5px] leading-[1.9] text-warning/90">
            شناسه را دوباره بررسی کنید. اگر گمان می‌کنید اشتباهی رخ داده است، با پشتیبانی فریوو تماس بگیرید.
          </p>
        </Card>
      )}

      {certificate && (
        <Card className="mt-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-ink">نتیجه بررسی</h2>
            <Badge tone={certificate.status === "active" ? "success" : "danger"}>
              {CERTIFICATE_STATUS[certificate.status] ?? certificate.status}
            </Badge>
          </div>

          <dl className="mt-4 space-y-3 text-[13px]">
            <div className="flex flex-wrap justify-between gap-2 border-b border-line pb-2.5">
              <dt className="text-ink-muted">نام دارنده</dt>
              <dd className="font-semibold text-ink">{certificate.participantName}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2 border-b border-line pb-2.5">
              <dt className="text-ink-muted">وبینار</dt>
              <dd className="max-w-[70%] text-left font-medium text-ink">{certificate.webinarTitle}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2 border-b border-line pb-2.5">
              <dt className="text-ink-muted">ارائه‌دهنده</dt>
              <dd className="font-medium text-ink">{certificate.webinar.speakerName}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2 border-b border-line pb-2.5">
              <dt className="text-ink-muted">تاریخ صدور</dt>
              <dd className="fa-num font-medium text-ink">{faDate(certificate.issueDate)}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-ink-muted">شناسه</dt>
              <dd className="font-medium text-ink" dir="ltr">{certificate.certificateId}</dd>
            </div>
          </dl>

          {certificate.status === "revoked" && (
            <p className="mt-4 rounded-lg bg-danger-soft px-3 py-2.5 text-[12.5px] leading-relaxed text-danger">
              این گواهی‌نامه توسط فریوو باطل شده است
              {certificate.revokeReason ? ` — دلیل: ${certificate.revokeReason}` : "."}
            </p>
          )}
        </Card>
      )}
    </div>
  );
}
