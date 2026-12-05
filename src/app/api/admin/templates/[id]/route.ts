import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { normalizeFields, type CertificateField } from "@/lib/certificates/fields";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Update template metadata and, when fields change, publish a new version. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "برای ادامه باید وارد شوید." } }, { status: 401 });

  const { id } = await params;
  const template = await db.certificateTemplate.findUnique({ where: { id }, include: { versions: { orderBy: { version: "desc" }, take: 1 } } });
  if (!template) return NextResponse.json({ ok: false, error: { code: "not_found", message: "طرح یافت نشد." } }, { status: 404 });

  const body = (await request.json().catch(() => null)) as
    | { name?: string; status?: string; isDefault?: boolean; fields?: CertificateField[]; note?: string }
    | null;
  if (!body) return NextResponse.json({ ok: false, error: { code: "validation_failed", message: "چیزی برای به‌روزرسانی نیست." } }, { status: 422 });

  const data: Record<string, unknown> = {};
  if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim().slice(0, 120);
  if (body.status === "draft" || body.status === "ready") data.status = body.status;
  if (body.isDefault === true) {
    await db.certificateTemplate.updateMany({ data: { isDefault: false } });
    data.isDefault = true;
  } else if (body.isDefault === false) {
    data.isDefault = false;
  }

  let version = template.versions[0]?.version ?? 1;
  if (Array.isArray(body.fields)) {
    const fields = normalizeFields(body.fields);
    if (fields.length === 0) {
      return NextResponse.json({ ok: false, error: { code: "validation_failed", message: "طرح باید حداقل یک جایگاه متن داشته باشد." } }, { status: 422 });
    }
    const fieldsJson = JSON.stringify(fields);
    const latestJson = template.versions[0]?.fieldsJson ?? template.fieldsJson;
    if (fieldsJson !== latestJson) {
      version += 1;
      await db.templateVersion.create({
        data: { templateId: template.id, version, fieldsJson, note: (body.note ?? "Field layout updated").slice(0, 200) },
      });
      data.fieldsJson = fieldsJson;
    }
  }

  if (Object.keys(data).length > 0) {
    await db.certificateTemplate.update({ where: { id }, data });
  }

  await writeAudit({
    actor: user,
    action: "template.updated",
    entity: "CertificateTemplate",
    entityId: id,
    metadata: { name: data.name ?? template.name, status: data.status ?? template.status, version },
  });

  return NextResponse.json({ ok: true, data: { version } });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "برای ادامه باید وارد شوید." } }, { status: 401 });

  const { id } = await params;
  const used = await db.certificate.count({ where: { templateId: id } });
  if (used > 0) {
    return NextResponse.json(
      { ok: false, error: { code: "conflict", message: `This template has issued ${used} certificate(s) and cannot be deleted.` } },
      { status: 409 }
    );
  }
  await db.certificateTemplate.delete({ where: { id } }).catch(() => null);
  await writeAudit({ actor: user, action: "template.deleted", entity: "CertificateTemplate", entityId: id });
  return NextResponse.json({ ok: true });
}
