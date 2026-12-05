import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createSession, verifyPassword } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { clientIp, enforceRateLimit, ipHash } from "@/lib/rate-limit";
import { normalizeEmail } from "@/lib/ids";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ip = clientIp(request);
  const limit = await enforceRateLimit(`login:${ipHash(ip) ?? "anon"}`, 8, 900);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: { code: "rate_limited", message: "تلاش‌های ورود بیش از حد. چند دقیقه بعد دوباره تلاش کنید." } },
      { status: 429 }
    );
  }

  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: { code: "bad_request", message: "درخواست نامعتبر است." } }, { status: 400 });
  }

  const email = normalizeEmail(body.email ?? "");
  const password = body.password ?? "";
  if (!email || !password) {
    return NextResponse.json(
      { ok: false, error: { code: "validation_failed", message: "ایمیل و رمز عبور را وارد کنید." } },
      { status: 422 }
    );
  }

  const user = await db.adminUser.findUnique({ where: { email } });
  if (!user || !user.active || !verifyPassword(password, user.passwordHash)) {
    await writeAudit({ actor: null, action: "login.failed", entity: "AdminUser", entityId: email, metadata: { ip: ipHash(ip) } });
    return NextResponse.json(
      { ok: false, error: { code: "invalid_credentials", message: "ایمیل یا رمز عبور درست نیست." } },
      { status: 401 }
    );
  }

  await db.adminUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await createSession(user.id);
  await writeAudit({
    actor: { id: user.id, email: user.email, name: user.name, role: user.role },
    action: "login.success",
    entity: "AdminUser",
    entityId: user.id,
  });

  return NextResponse.json({ ok: true, data: { email: user.email, name: user.name, role: user.role } });
}
