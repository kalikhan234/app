import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { formatInZone } from "@/lib/dates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function csvCell(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** CSV export of registrations (all or one webinar) for offline attendance work. */
export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const url = new URL(request.url);
  const webinarId = url.searchParams.get("webinarId") || undefined;

  const registrations = await db.registration.findMany({
    where: webinarId ? { webinarId } : undefined,
    include: { webinar: { select: { title: true, timezone: true } }, certificate: { select: { certificateId: true, status: true } } },
    orderBy: { createdAt: "asc" },
  });

  const header = [
    "code",
    "first_name",
    "last_name",
    "email",
    "webinar",
    "registered_at",
    "status",
    "approval",
    "attendance",
    "minutes_attended",
    "certificate_id",
    "certificate_status",
  ];

  const lines = [header.join(",")];
  for (const reg of registrations) {
    lines.push(
      [
        reg.code,
        reg.firstName,
        reg.lastName,
        reg.email,
        reg.webinar.title,
        formatInZone(reg.createdAt, reg.webinar.timezone),
        reg.status,
        reg.approvalStatus,
        reg.attendanceStatus,
        reg.minutesAttended ?? "",
        reg.certificate?.certificateId ?? "",
        reg.certificate?.status ?? "",
      ]
        .map(csvCell)
        .join(",")
    );
  }

  await writeAudit({ actor: user, action: "registrations.exported", entity: "Registration", metadata: { count: registrations.length, webinarId: webinarId ?? "all" } });

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="frevo-registrations-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
