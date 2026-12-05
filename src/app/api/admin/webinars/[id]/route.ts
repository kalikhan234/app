import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { webinarSchema } from "@/lib/validation";
import { planSchedules } from "@/lib/queue";
import { parseLocalDateTime } from "@/lib/dates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "برای ادامه باید وارد شوید." } }, { status: 401 });

  const { id } = await params;
  const existing = await db.webinar.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ ok: false, error: { code: "not_found", message: "وبینار یافت نشد." } }, { status: 404 });

  const body = await request.json().catch(() => null);
  const parsed = webinarSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: { code: "validation_failed", message: parsed.error.issues[0]?.message ?? "Check the form." } },
      { status: 422 }
    );
  }
  const data = parsed.data;

  if (data.slug !== existing.slug) {
    const clash = await db.webinar.findUnique({ where: { slug: data.slug } });
    if (clash) return NextResponse.json({ ok: false, error: { code: "slug_taken", message: "این نشانی قبلاً استفاده شده است." } }, { status: 409 });
  }

  const startsAt = parseLocalDateTime(data.startsAt, data.timezone);
  const scheduleChanged =
    startsAt.getTime() !== existing.startsAt.getTime() ||
    data.timezone !== existing.timezone ||
    data.dayOfSendHour !== existing.dayOfSendHour ||
    data.startNoticeMinutes !== existing.startNoticeMinutes;

  const webinar = await db.webinar.update({
    where: { id },
    data: {
      title: data.title,
      slug: data.slug,
      description: data.description,
      speakerName: data.speakerName,
      speakerTitle: data.speakerTitle,
      startsAt,
      durationMinutes: data.durationMinutes,
      timezone: data.timezone,
      meetingUrl: data.meetingUrl,
      registrationDeadline: data.registrationDeadline ? parseLocalDateTime(data.registrationDeadline, data.timezone) : null,
      status: data.status,
      templateId: data.templateId || null,
      dayOfSendHour: data.dayOfSendHour,
      startNoticeMinutes: data.startNoticeMinutes,
      minAttendanceMinutes: data.minAttendanceMinutes,
    },
  });

  if (scheduleChanged) await planSchedules(webinar.id);

  await writeAudit({
    actor: user,
    action: "webinar.updated",
    entity: "Webinar",
    entityId: webinar.id,
    metadata: { title: webinar.title, status: webinar.status, scheduleChanged },
  });

  return NextResponse.json({ ok: true, data: { id: webinar.id, slug: webinar.slug } });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "برای ادامه باید وارد شوید." } }, { status: 401 });
  const { id } = await params;
  const webinar = await db.webinar.findUnique({ where: { id }, include: { _count: { select: { registrations: true, certificates: true } } } });
  if (!webinar) return NextResponse.json({ ok: false, error: { code: "not_found", message: "وبینار یافت نشد." } }, { status: 404 });

  await db.webinar.delete({ where: { id } });
  await writeAudit({
    actor: user,
    action: "webinar.deleted",
    entity: "Webinar",
    entityId: id,
    metadata: { title: webinar.title, registrations: webinar._count.registrations, certificates: webinar._count.certificates },
  });
  return NextResponse.json({ ok: true });
}
