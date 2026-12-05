import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { registrationSchema } from "@/lib/validation";
import { normalizeEmail, newRegistrationCode } from "@/lib/ids";
import { clientIp, enforceRateLimit, ipHash } from "@/lib/rate-limit";
import { enqueueBatch, processQueue } from "@/lib/queue";
import { isRegistrationOpen } from "@/lib/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ip = clientIp(request);
  const hashed = ipHash(ip);

  // 5 registrations per 10 minutes per IP.
  const limit = await enforceRateLimit(`register:${hashed ?? "anon"}`, 5, 600);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: { code: "rate_limited", message: "Too many attempts. Please try again in a few minutes." } },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: { code: "bad_request", message: "Invalid request." } }, { status: 400 });
  }

  const parsed = registrationSchema.safeParse(body);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fields[key]) fields[key] = issue.message;
    }
    return NextResponse.json(
      { ok: false, error: { code: "validation_failed", message: "Please check the highlighted fields.", fields } },
      { status: 422 }
    );
  }

  const input = parsed.data;
  // Honeypot filled → pretend success without touching the database.
  if (input.company && input.company.length > 0) {
    return NextResponse.json({ ok: true, data: { code: newRegistrationCode(), duplicate: false } });
  }

  const webinar = await db.webinar.findUnique({ where: { id: input.webinarId } });
  if (!webinar || (webinar.status !== "published" && webinar.status !== "completed")) {
    return NextResponse.json(
      { ok: false, error: { code: "not_found", message: "That webinar is not available." } },
      { status: 404 }
    );
  }

  if (!isRegistrationOpen(webinar)) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "registration_closed",
          message:
            webinar.status === "completed"
              ? "This webinar has already taken place."
              : "Registration for this webinar has closed.",
        },
      },
      { status: 409 }
    );
  }

  const emailNormalized = normalizeEmail(input.email);
  const existing = await db.registration.findUnique({
    where: { webinarId_emailNormalized: { webinarId: webinar.id, emailNormalized } },
  });

  if (existing) {
    // Duplicate attempt: never create a second record, re-send the confirmation.
    if (existing.status !== "cancelled") {
      const { batchId } = await enqueueBatch({
        webinarId: webinar.id,
        kind: "confirmation",
        registrationIds: [existing.id],
        reason: "duplicate_registration_attempt",
      });
      if (batchId) void processQueue(3);
      return NextResponse.json({ ok: true, data: { code: existing.code, duplicate: true } });
    }
    await db.registration.update({
      where: { id: existing.id },
      data: { status: "confirmed", consentAt: new Date(), ipHash: hashed },
    });
    const { batchId } = await enqueueBatch({
      webinarId: webinar.id,
      kind: "confirmation",
      registrationIds: [existing.id],
    });
    if (batchId) void processQueue(3);
    return NextResponse.json({ ok: true, data: { code: existing.code, duplicate: false } });
  }

  const registration = await db.registration.create({
    data: {
      code: newRegistrationCode(),
      webinarId: webinar.id,
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      emailNormalized,
      consentAt: new Date(),
      ipHash: hashed,
      status: "confirmed",
      approvalStatus: "pending",
      attendanceStatus: "unknown",
    },
  });

  const { batchId } = await enqueueBatch({
    webinarId: webinar.id,
    kind: "confirmation",
    registrationIds: [registration.id],
  });
  // Send immediately; remaining jobs drain on the next scheduler tick.
  if (batchId) void processQueue(3);

  return NextResponse.json({
    ok: true,
    data: { code: registration.code, duplicate: false },
  });
}
