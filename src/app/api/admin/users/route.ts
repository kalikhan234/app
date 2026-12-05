import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser, hashPassword } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { isValidEmail, normalizeEmail } from "@/lib/ids";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "برای ادامه باید وارد شوید." } }, { status: 401 });
  if (user.role !== "super_admin") {
    return NextResponse.json({ ok: false, error: { code: "forbidden", message: "فقط مدیر ارشد می‌تواند مدیر اضافه کند." } }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as { name?: string; email?: string; password?: string; role?: string } | null;
  const name = body?.name?.trim() ?? "";
  const email = normalizeEmail(body?.email ?? "");
  const password = body?.password ?? "";
  const role = body?.role === "super_admin" ? "super_admin" : "admin";

  if (!name || !isValidEmail(email) || password.length < 10) {
    return NextResponse.json(
      { ok: false, error: { code: "validation_failed", message: "نام، ایمیل معتبر و رمز عبور حداقل ۱۰ حرفی وارد کنید." } },
      { status: 422 }
    );
  }

  const existing = await db.adminUser.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ ok: false, error: { code: "conflict", message: "این ایمیل قبلاً حساب دارد." } }, { status: 409 });
  }

  const created = await db.adminUser.create({ data: { name, email, passwordHash: hashPassword(password), role } });
  await writeAudit({ actor: user, action: "user.created", entity: "AdminUser", entityId: created.id, metadata: { email, role } });
  return NextResponse.json({ ok: true, data: { id: created.id } });
}
