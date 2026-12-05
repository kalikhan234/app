import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { webinarSchema } from "@/lib/validation";
import { planSchedules } from "@/lib/queue";
import { zonedTimeToUtc, parseLocalDateTime } from "@/lib/dates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "برای ادامه باید وارد شوید." } }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = webinarSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: { code: "validation_failed", message: parsed.error.issues[0]?.message ?? "Check the form." } },
      { status: 422 }
    );
  }
  const data = parsed.data;

  const existing = await db.webinar.findUnique({ where: { slug: data.slug } });
  if (existing) {
    return NextResponse.json({ ok: false, error: { code: "slug_taken", message: "این نشانی قبلاً استفاده شده است." } }, { status: 409 });
  }

  const webinar = await db.webinar.create({
    data: {
      title: data.title,
      slug: data.slug,
      description: data.description,
      speakerName: data.speakerName,
      speakerTitle: data.speakerTitle,
      startsAt: parseLocalDateTime(data.startsAt, data.timezone),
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

  await planSchedules(webinar.id);
  await writeAudit({ actor: user, action: "webinar.created", entity: "Webinar", entityId: webinar.id, metadata: { title: webinar.title, status: webinar.status } });

  return NextResponse.json({ ok: true, data: { id: webinar.id, slug: webinar.slug } });
}
