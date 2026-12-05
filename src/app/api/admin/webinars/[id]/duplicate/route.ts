import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Duplicate a webinar as a fresh draft, without registrations or schedules. */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "برای ادامه باید وارد شوید." } }, { status: 401 });

  const { id } = await params;
  const source = await db.webinar.findUnique({ where: { id } });
  if (!source) return NextResponse.json({ ok: false, error: { code: "not_found", message: "وبینار یافت نشد." } }, { status: 404 });

  let slug = `${source.slug}-copy`;
  let n = 2;
  while (await db.webinar.findUnique({ where: { slug } })) {
    slug = `${source.slug}-copy-${n++}`;
  }

  const copy = await db.webinar.create({
    data: {
      title: `${source.title} (copy)`,
      slug,
      description: source.description,
      speakerName: source.speakerName,
      speakerTitle: source.speakerTitle,
      startsAt: new Date(source.startsAt.getTime() + 7 * 24 * 60 * 60 * 1000),
      durationMinutes: source.durationMinutes,
      timezone: source.timezone,
      meetingUrl: source.meetingUrl,
      status: "draft",
      templateId: source.templateId,
      dayOfSendHour: source.dayOfSendHour,
      startNoticeMinutes: source.startNoticeMinutes,
      minAttendanceMinutes: source.minAttendanceMinutes,
    },
  });

  await writeAudit({ actor: user, action: "webinar.duplicated", entity: "Webinar", entityId: copy.id, metadata: { from: source.id } });
  return NextResponse.json({ ok: true, data: { id: copy.id } });
}
