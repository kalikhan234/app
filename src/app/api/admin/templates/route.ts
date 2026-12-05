import { NextResponse } from "next/server";
import sharp from "sharp";
import { PDFDocument } from "pdf-lib";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { DEFAULT_FIELDS } from "@/lib/certificates/fields";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BYTES = 8 * 1024 * 1024;

/** Upload certificate artwork (PNG, JPEG or PDF) and create a versioned template. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "برای ادامه باید وارد شوید." } }, { status: 401 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const name = String(form?.get("name") ?? "").trim();
  if (!(file instanceof File) || !name) {
    return NextResponse.json({ ok: false, error: { code: "validation_failed", message: "نام طرح و فایل تصویر را ارائه کنید." } }, { status: 422 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ ok: false, error: { code: "validation_failed", message: "حجم تصویر باید کمتر از ۸ مگابایت باشد." } }, { status: 422 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  let fileType: "png" | "jpeg" | "pdf";
  let width = 1280;
  let height = 731;

  if (file.type === "image/png" || file.type === "image/jpeg") {
    fileType = file.type === "image/png" ? "png" : "jpeg";
    const meta = await sharp(buffer).metadata();
    width = meta.width ?? 1280;
    height = meta.height ?? 731;
  } else if (file.type === "application/pdf") {
    fileType = "pdf";
    try {
      const doc = await PDFDocument.load(buffer);
      const [pageWidth, pageHeight] = [doc.getPage(0).getWidth(), doc.getPage(0).getHeight()];
      width = Math.round((pageWidth * 96) / 72);
      height = Math.round((pageHeight * 96) / 72);
    } catch {
      return NextResponse.json({ ok: false, error: { code: "validation_failed", message: "خواندن این PDF ممکن نشد." } }, { status: 422 });
    }
  } else {
    return NextResponse.json({ ok: false, error: { code: "validation_failed", message: "فایل PNG، JPEG یا PDF بارگذاری کنید." } }, { status: 422 });
  }

  const makeDefault = String(form?.get("isDefault") ?? "") === "true";
  if (makeDefault) await db.certificateTemplate.updateMany({ data: { isDefault: false } });

  const template = await db.certificateTemplate.create({
    data: {
      name: name.slice(0, 120),
      status: "draft",
      isDefault: makeDefault,
      filePath: `db://${file.name || "template"}`,
      fileType,
      fileBytes: buffer,
      width,
      height,
      dpi: 96,
      fieldsJson: JSON.stringify(DEFAULT_FIELDS),
      versions: { create: { version: 1, fieldsJson: JSON.stringify(DEFAULT_FIELDS), note: "Initial upload" } },
    },
  });

  await writeAudit({
    actor: user,
    action: "template.uploaded",
    entity: "CertificateTemplate",
    entityId: template.id,
    metadata: { name: template.name, fileType, width, height, makeDefault },
  });

  return NextResponse.json({ ok: true, data: { id: template.id } });
}
