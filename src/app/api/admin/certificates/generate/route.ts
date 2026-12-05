import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { checkEligibility, issueCertificate } from "@/lib/certificates/service";
import { enqueueBatch, processQueue } from "@/lib/queue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Issue certificates for every eligible participant of a webinar. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "برای ادامه باید وارد شوید." } }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { webinarId?: string; registrationIds?: string[]; email?: boolean } | null;
  if (!body?.webinarId) return NextResponse.json({ ok: false, error: { code: "validation_failed", message: "یک وبینار انتخاب کنید." } }, { status: 422 });

  const webinar = await db.webinar.findUnique({ where: { id: body.webinarId } });
  if (!webinar) return NextResponse.json({ ok: false, error: { code: "not_found", message: "وبینار یافت نشد." } }, { status: 404 });

  const registrations = await db.registration.findMany({
    where: {
      webinarId: webinar.id,
      certificate: null,
      ...(body.registrationIds?.length ? { id: { in: body.registrationIds } } : {}),
    },
  });

  const issued: string[] = [];
  const ineligible: Array<{ code: string; reasons: string[] }> = [];
  const failed: Array<{ code: string; error: string }> = [];

  for (const reg of registrations) {
    const eligibility = checkEligibility(reg, webinar.minAttendanceMinutes);
    if (!eligibility.eligible) {
      ineligible.push({ code: reg.code, reasons: eligibility.reasons });
      continue;
    }
    try {
      const result = await issueCertificate(reg.id);
      if (result.created) issued.push(result.certificateId);
    } catch (error) {
      failed.push({ code: reg.code, error: error instanceof Error ? error.message : "Unknown error" });
    }
  }

  let emailsQueued = 0;
  if (body.email !== false && issued.length > 0) {
    const registrationIds = await db.registration
      .findMany({ where: { webinarId: webinar.id, certificate: { certificateId: { in: issued } } }, select: { id: true } })
      .then((rows) => rows.map((row) => row.id));
    const batch = await enqueueBatch({ webinarId: webinar.id, kind: "certificate", registrationIds, createdById: user.id });
    emailsQueued = batch.jobs;
    if (emailsQueued > 0) await processQueue();
  }

  await writeAudit({
    actor: user,
    action: "certificates.generated",
    entity: "Webinar",
    entityId: webinar.id,
    metadata: { issued: issued.length, ineligible: ineligible.length, failed: failed.length, emailsQueued },
  });

  return NextResponse.json({
    ok: true,
    data: { issued: issued.length, ineligible, failed, emailsQueued },
  });
}
