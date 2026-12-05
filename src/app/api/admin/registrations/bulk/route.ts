import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Update = {
  registrationId: string;
  status?: "confirmed" | "waitlisted" | "cancelled";
  approval?: "pending" | "approved" | "rejected";
  attendance?: "unknown" | "attended" | "absent";
  minutes?: number | null;
};

/** Bulk attendance / approval updates from the attendance and participant screens. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "برای ادامه باید وارد شوید." } }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { updates?: Update[] } | null;
  const updates = Array.isArray(body?.updates) ? body!.updates.slice(0, 500) : [];
  if (updates.length === 0) {
    return NextResponse.json({ ok: false, error: { code: "validation_failed", message: "تغییری ارسال نشد." } }, { status: 422 });
  }

  let changed = 0;
  for (const update of updates) {
    if (!update?.registrationId) continue;
    const data: Record<string, unknown> = {};
    if (update.status) data.status = update.status;
    if (update.approval) data.approvalStatus = update.approval;
    if (update.attendance) data.attendanceStatus = update.attendance;
    if (update.minutes !== undefined) data.minutesAttended = update.minutes === null ? null : Math.max(0, Math.min(1440, Math.round(update.minutes)));
    if (Object.keys(data).length === 0) continue;
    data.attendanceUpdatedBy = user.email;
    data.attendanceUpdatedAt = new Date();
    try {
      await db.registration.update({ where: { id: update.registrationId }, data });
      changed++;
    } catch {
      // Skip rows removed in the meantime.
    }
  }

  await writeAudit({ actor: user, action: "registrations.bulk_updated", entity: "Registration", metadata: { count: changed } });
  return NextResponse.json({ ok: true, data: { updated: changed } });
}
