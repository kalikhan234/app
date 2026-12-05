import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, { params }: { params: Promise<{ certificateId: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "Sign in required." } }, { status: 401 });

  const { certificateId } = await params;
  const body = (await request.json().catch(() => null)) as { reason?: string } | null;
  const reason = (body?.reason ?? "").trim();
  if (reason.length < 4) {
    return NextResponse.json({ ok: false, error: { code: "validation_failed", message: "Add a reason (at least 4 characters)." } }, { status: 422 });
  }

  const certificate = await db.certificate.findUnique({ where: { certificateId } });
  if (!certificate) return NextResponse.json({ ok: false, error: { code: "not_found", message: "Certificate not found." } }, { status: 404 });

  await db.certificate.update({
    where: { certificateId },
    data: { status: "revoked", revokedAt: new Date(), revokeReason: reason.slice(0, 500) },
  });

  await writeAudit({
    actor: user,
    action: "certificate.revoked",
    entity: "Certificate",
    entityId: certificateId,
    metadata: { reason: reason.slice(0, 200), participant: certificate.participantName },
  });

  return NextResponse.json({ ok: true });
}
