import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { enqueueBatch, processQueue } from "@/lib/queue";
import type { EmailKind } from "@/lib/email/templates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const KINDS: EmailKind[] = ["confirmation", "reminder_24h", "day_of", "start_notice", "certificate", "thank_you"];

/** Queue a notification batch for one webinar, then drain it immediately. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "برای ادامه باید وارد شوید." } }, { status: 401 });

  const body = (await request.json().catch(() => null)) as
    | { webinarId?: string; kind?: string; registrationIds?: string[]; sendAt?: string }
    | null;
  if (!body?.webinarId || !body?.kind) {
    return NextResponse.json({ ok: false, error: { code: "validation_failed", message: "وبینار و نوع ایمیل را انتخاب کنید." } }, { status: 422 });
  }
  if (!KINDS.includes(body.kind as EmailKind)) {
    return NextResponse.json({ ok: false, error: { code: "validation_failed", message: "نوع ایمیل ناشناخته است." } }, { status: 422 });
  }

  const sendAt = body.sendAt ? new Date(body.sendAt) : undefined;
  if (sendAt && Number.isNaN(sendAt.getTime())) {
    return NextResponse.json({ ok: false, error: { code: "validation_failed", message: "زمان ارسال نامعتبر است." } }, { status: 422 });
  }

  const batch = await enqueueBatch({
    webinarId: body.webinarId,
    kind: body.kind as EmailKind,
    registrationIds: body.registrationIds,
    sendAt,
    createdById: user.id,
  });

  const drained = batch.jobs > 0 && !sendAt ? await processQueue() : null;

  await writeAudit({
    actor: user,
    action: "emails.queued",
    entity: "Webinar",
    entityId: body.webinarId,
    metadata: { kind: body.kind, jobs: batch.jobs, sent: drained?.sent ?? 0 },
  });

  return NextResponse.json({ ok: true, data: { batchId: batch.batchId, jobs: batch.jobs, sent: drained?.sent ?? 0, failed: drained?.failed ?? 0 } });
}
