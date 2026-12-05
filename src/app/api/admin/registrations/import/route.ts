import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { isValidEmail, normalizeEmail } from "@/lib/ids";
import { enqueueBatch, processQueue } from "@/lib/queue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"';
        i++;
      } else quoted = !quoted;
    } else if (char === "," && !quoted) {
      out.push(current.trim());
      current = "";
    } else current += char;
  }
  out.push(current.trim());
  return out;
}

/** Import participants from CSV (firstName,lastName,email) for one webinar. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "برای ادامه باید وارد شوید." } }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { webinarId?: string; csv?: string; sendConfirmation?: boolean } | null;
  if (!body?.webinarId || !body?.csv) {
    return NextResponse.json({ ok: false, error: { code: "validation_failed", message: "وبینار را انتخاب و ردیف‌های CSV را بچسبانید." } }, { status: 422 });
  }
  const webinar = await db.webinar.findUnique({ where: { id: body.webinarId } });
  if (!webinar) return NextResponse.json({ ok: false, error: { code: "not_found", message: "وبینار یافت نشد." } }, { status: 404 });

  const lines = body.csv.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length === 0) {
    return NextResponse.json({ ok: false, error: { code: "validation_failed", message: "فایل خالی است." } }, { status: 422 });
  }

  const header = splitCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/[\s_-]/g, ""));
  const idx = {
    first: header.findIndex((h) => h === "firstname" || h === "first" || h === "givenname"),
    last: header.findIndex((h) => h === "lastname" || h === "last" || h === "surname" || h === "familyname"),
    email: header.findIndex((h) => h === "email" || h === "emailaddress"),
  };
  const hasHeader = idx.first >= 0 && idx.last >= 0 && idx.email >= 0;
  const rows = hasHeader ? lines.slice(1) : lines;
  const positions = hasHeader ? idx : { first: 0, last: 1, email: 2 };

  const existing = await db.registration.findMany({ where: { webinarId: webinar.id }, select: { emailNormalized: true } });
  const seen = new Set(existing.map((row) => row.emailNormalized));

  let created = 0;
  let skipped = 0;
  const invalid: string[] = [];
  const createdIds: string[] = [];

  for (const line of rows) {
    const cells = splitCsvLine(line);
    const first = (cells[positions.first] ?? "").trim();
    const last = (cells[positions.last] ?? "").trim();
    const email = (cells[positions.email] ?? "").trim();
    if (!first || !last || !isValidEmail(email)) {
      invalid.push(line.slice(0, 120));
      continue;
    }
    const emailNormalized = normalizeEmail(email);
    if (seen.has(emailNormalized)) {
      skipped++;
      continue;
    }
    seen.add(emailNormalized);
    const { newRegistrationId } = await import("@/lib/ids");
    const registration = await db.registration.create({
      data: {
        code: newRegistrationId(),
        webinarId: webinar.id,
        firstName: first.slice(0, 80),
        lastName: last.slice(0, 80),
        email,
        emailNormalized,
        consentAt: new Date(),
        status: "confirmed",
        approvalStatus: "approved",
      },
    });
    created++;
    createdIds.push(registration.id);
  }

  let emailsQueued = 0;
  if (body.sendConfirmation && createdIds.length > 0) {
    const result = await enqueueBatch({ webinarId: webinar.id, kind: "confirmation", registrationIds: createdIds, createdById: user.id });
    emailsQueued = result.jobs;
    if (emailsQueued > 0) await processQueue();
  }

  await writeAudit({
    actor: user,
    action: "registrations.imported",
    entity: "Webinar",
    entityId: webinar.id,
    metadata: { created, skipped, invalid: invalid.length, emailsQueued },
  });

  return NextResponse.json({
    ok: true,
    data: { created, skipped, invalid: invalid.slice(0, 8), invalidCount: invalid.length, emailsQueued },
  });
}
