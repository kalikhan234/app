import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { webinarSchema } from "@/lib/validation";
import { planSchedules } from "@/lib/queue";
import { zonedTimeToUtc, zonedParts } from "@/lib/dates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Parse a datetime-local string as wall-clock time in the webinar timezone. */
export function parseLocalDateTime(value: string, timeZone: string): Date {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!match) return new Date(value);
  const [, y, m, d, hh, mm] = match;
  return zonedTimeToUtc(Number(y), Number(m), Number(d), Number(hh), Number(mm), timeZone);
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "Sign in required." } }, { status: 401 });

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
    return NextResponse.json({ ok: false, error: { code: "slug_taken", message: "That URL slug is already in use." } }, { status: 409 });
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

export { zonedParts };
