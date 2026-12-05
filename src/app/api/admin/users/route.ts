import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser, hashPassword } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { isValidEmail, normalizeEmail } from "@/lib/ids";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "Sign in required." } }, { status: 401 });
  if (user.role !== "super_admin") {
    return NextResponse.json({ ok: false, error: { code: "forbidden", message: "Only a super admin can add users." } }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as { name?: string; email?: string; password?: string; role?: string } | null;
  const name = body?.name?.trim() ?? "";
  const email = normalizeEmail(body?.email ?? "");
  const password = body?.password ?? "";
  const role = body?.role === "super_admin" ? "super_admin" : "admin";

  if (!name || !isValidEmail(email) || password.length < 10) {
    return NextResponse.json(
      { ok: false, error: { code: "validation_failed", message: "Provide a name, a valid email and a password of at least 10 characters." } },
      { status: 422 }
    );
  }

  const existing = await db.adminUser.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ ok: false, error: { code: "conflict", message: "That email already has an account." } }, { status: 409 });
  }

  const created = await db.adminUser.create({ data: { name, email, passwordHash: hashPassword(password), role } });
  await writeAudit({ actor: user, action: "user.created", entity: "AdminUser", entityId: created.id, metadata: { email, role } });
  return NextResponse.json({ ok: true, data: { id: created.id } });
}
