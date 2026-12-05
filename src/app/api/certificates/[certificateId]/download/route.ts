import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { verifyDownloadToken } from "@/lib/tokens";
import { ensureCertificateBytes } from "@/lib/certificates/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Certificate downloads are private (FR-F9): either a signed, time-limited
 * token from the participant's email, or an authenticated administrator.
 */
export async function GET(request: Request, { params }: { params: Promise<{ certificateId: string }> }) {
  const { certificateId } = await params;
  const token = new URL(request.url).searchParams.get("token");

  const certificate = await db.certificate.findUnique({ where: { certificateId } });
  if (!certificate) {
    return NextResponse.json({ ok: false, error: { code: "not_found", message: "گواهی‌نامه یافت نشد." } }, { status: 404 });
  }

  const admin = await getSessionUser();
  if (!admin && !verifyDownloadToken(certificateId, token)) {
    return NextResponse.json(
      { ok: false, error: { code: "forbidden", message: "این لینک دانلود معتبر نیست یا منقضی شده است." } },
      { status: 403 }
    );
  }

  if (certificate.status !== "active") {
    return NextResponse.json(
      { ok: false, error: { code: "revoked", message: "این گواهی‌نامه دیگر فعال نیست." } },
      { status: 410 }
    );
  }

  // Files may be gone after the container is recreated; the PDF is then
  // regenerated from the stored template and kept in the database row.
  const bytes = await ensureCertificateBytes(certificateId);
  if (!bytes) {
    return NextResponse.json({ ok: false, error: { code: "missing", message: "فایل گواهی‌نامه در دسترس نیست." } }, { status: 410 });
  }

  const filename = `FREVO-certificate-${certificateId}.pdf`;
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
