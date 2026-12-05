import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { contactSchema } from "@/lib/validation";
import { clientIp, enforceRateLimit, ipHash } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ip = clientIp(request);
  const limit = await enforceRateLimit(`contact:${ipHash(ip) ?? "anon"}`, 3, 3600);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: { code: "rate_limited", message: "پیام‌های زیاد. لطفاً بعداً دوباره تلاش کنید." } },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: { code: "bad_request", message: "درخواست نامعتبر است." } }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: { code: "validation_failed", message: "همه بخش‌ها را تکمیل کنید." } },
      { status: 422 }
    );
  }

  if (parsed.data.company) {
    return NextResponse.json({ ok: true, data: { received: true } });
  }

  await db.contactMessage.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      message: parsed.data.message,
      ipHash: ipHash(ip),
    },
  });

  return NextResponse.json({ ok: true, data: { received: true } });
}
