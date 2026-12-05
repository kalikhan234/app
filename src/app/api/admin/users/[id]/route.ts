import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser, hashPassword } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "برای ادامه باید وارد شوید." } }, { status: 401 });
  if (user.role !== "super_admin") {
    return NextResponse.json({ ok: false, error: { code: "forbidden", message: "فقط مدیر ارشد می‌تواند مدیران را تغییر دهد." } }, { status: 403 });
  }

  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { active?: boolean; role?: string; password?: string } | null;
  if (!body) return NextResponse.json({ ok: false, error: { code: "validation_failed", message: "چیزی برای به‌روزرسانی نیست." } }, { status: 422 });

  const target = await db.adminUser.findUnique({ where: { id } });
  if (!target) return NextResponse.json({ ok: false, error: { code: "not_found", message: "مدیر یافت نشد." } }, { status: 404 });

  const data: Record<string, unknown> = {};
  if (typeof body.active === "boolean") {
    if (target.id === user.id && body.active === false) {
      return NextResponse.json({ ok: false, error: { code: "validation_failed", message: "نمی‌توانید حساب خودتان را غیرفعال کنید." } }, { status: 422 });
    }
    data.active = body.active;
  }
  if (body.role === "admin" || body.role === "super_admin") data.role = body.role;
  if (typeof body.password === "string" && body.password.length >= 10) data.passwordHash = hashPassword(body.password);

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ ok: false, error: { code: "validation_failed", message: "چیزی برای به‌روزرسانی نیست." } }, { status: 422 });
  }

  await db.adminUser.update({ where: { id }, data });
  await writeAudit({ actor: user, action: "user.updated", entity: "AdminUser", entityId: id, metadata: { fields: Object.keys(data) } });
  return NextResponse.json({ ok: true });
}
