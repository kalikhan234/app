import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { verifyDownloadToken } from "@/lib/tokens";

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
    return NextResponse.json({ ok: false, error: { code: "not_found", message: "Certificate not found." } }, { status: 404 });
  }

  const admin = await getSessionUser();
  if (!admin && !verifyDownloadToken(certificateId, token)) {
    return NextResponse.json(
      { ok: false, error: { code: "forbidden", message: "This download link is invalid or has expired." } },
      { status: 403 }
    );
  }

  if (certificate.status !== "active") {
    return NextResponse.json(
      { ok: false, error: { code: "revoked", message: "This certificate is no longer active." } },
      { status: 410 }
    );
  }

  let bytes: Uint8Array | null = certificate.fileBytes ? new Uint8Array(certificate.fileBytes) : null;
  if (!bytes) {
    try {
      const { readFile } = await import("fs/promises");
      bytes = new Uint8Array(await readFile(certificate.filePath));
    } catch {
      bytes = null;
    }
  }
  if (!bytes) {
    return NextResponse.json({ ok: false, error: { code: "missing", message: "The certificate file is unavailable." } }, { status: 410 });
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
