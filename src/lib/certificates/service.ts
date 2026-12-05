import { db } from "@/lib/db";
import { newCertificateId } from "@/lib/ids";
import { renderCertificate } from "./render";
import { writeFile, mkdir, readFile } from "fs/promises";
import path from "path";
import { createHash } from "crypto";

export type EligibilityResult = {
  eligible: boolean;
  reasons: string[];
};

export function checkEligibility(reg: {
  approvalStatus: string;
  attendanceStatus: string;
  minutesAttended: number | null;
}, minMinutes: number): EligibilityResult {
  const reasons: string[] = [];
  if (reg.approvalStatus !== "approved") reasons.push("ثبت‌نام تأیید نشده است");
  if (reg.attendanceStatus !== "attended") reasons.push("حضور شرکت‌کننده ثبت نشده است");
  if (minMinutes > 0 && (reg.minutesAttended ?? 0) < minMinutes) {
    reasons.push(`حضور ${reg.minutesAttended ?? 0} دقیقه؛ حداقل ${minMinutes} دقیقه لازم است`);
  }
  return { eligible: reasons.length === 0, reasons };
}

/** Generate (or return existing) certificate for one registration. */
export async function issueCertificate(registrationId: string): Promise<{
  certificateId: string;
  created: boolean;
  bytes?: Uint8Array;
}> {
  const reg = await db.registration.findUnique({
    where: { id: registrationId },
    include: { webinar: { include: { template: true } }, certificate: true },
  });
  if (!reg) throw new Error("ثبت‌نام یافت نشد");
  if (reg.certificate) {
    return { certificateId: reg.certificate.certificateId, created: false };
  }

  const webinar = reg.webinar;
  let template = webinar.template;
  if (!template) {
    template = await db.certificateTemplate.findFirst({ where: { isDefault: true } });
  }
  if (!template) throw new Error("No certificate template configured");

  const version =
    (await db.templateVersion.findFirst({
      where: { templateId: template.id },
      orderBy: { version: "desc" },
    })) ??
    (await db.templateVersion.create({
      data: { templateId: template.id, version: 1, fieldsJson: template.fieldsJson, note: "Initial layout" },
    }));

  const settings = await db.appSetting.findMany();
  const supportEmail = settings.find((s) => s.key === "support_email")?.value ?? "hello@frevo.org";
  const siteName = settings.find((s) => s.key === "site_name")?.value ?? "FREVO";
  const baseUrl = process.env.APP_ORIGIN || "http://localhost:3000";

  const issueDate = new Date();
  const certificateId = newCertificateId(issueDate);

  // Only the participant's full name is dynamic on the certificate.
  const participantName = `${reg.firstName} ${reg.lastName}`.trim();

  const rendered = await renderCertificate({
    templateBytes: new Uint8Array(template.fileBytes),
    templateType: template.fileType as "png" | "jpeg" | "pdf",
    templateWidth: template.width,
    templateHeight: template.height,
    dpi: template.dpi,
    fieldsJson: version.fieldsJson,
    participantName,
    certificateId,
    webinarTitle: webinar.title,
  });

  // Private storage: files are only served through an authorized route.
  const dir = path.join(process.cwd(), "storage", "certificates");
  await mkdir(dir, { recursive: true });
  const filePath = path.join(dir, `${certificateId}.pdf`);
  await writeFile(filePath, rendered.bytes);

  const record = await db.certificate.create({
    data: {
      certificateId,
      registrationId: reg.id,
      webinarId: webinar.id,
      templateId: template.id,
      templateVersionId: version.id,
      templateVersion: version.version,
      participantName,
      webinarTitle: webinar.title,
      issueDate,
      filePath,
      fileBytes: Buffer.from(rendered.bytes),
      sha256: rendered.sha256,
      verifyUrl: `${baseUrl}/verify/${certificateId}`,
      status: "active",
      supportEmail,
    },
  });

  return { certificateId: record.certificateId, created: true, bytes: rendered.bytes };
}

export function certificateSha(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

/**
 * Returns the PDF bytes for a certificate, regenerating them from the stored
 * template plus the registration when no file is available. Hosting storage is
 * ephemeral, so a certificate must never depend on a file left in the
 * container: the bytes are kept in the database row after the first render.
 */
export async function ensureCertificateBytes(certificateId: string): Promise<Uint8Array | null> {
  const cert = await db.certificate.findUnique({
    where: { certificateId },
    include: { registration: { include: { webinar: { include: { template: true } } } } },
  });
  if (!cert) return null;

  if (cert.fileBytes && cert.fileBytes.length > 0) {
    return new Uint8Array(cert.fileBytes);
  }

  if (cert.filePath) {
    try {
      const bytes = new Uint8Array(await readFile(cert.filePath));
      await db.certificate.update({ where: { id: cert.id }, data: { fileBytes: Buffer.from(bytes) } });
      return bytes;
    } catch {
      /* file was lost with the container: regenerate below */
    }
  }

  const template =
    cert.registration?.webinar?.template ??
    (await db.certificateTemplate.findFirst({ where: { isDefault: true } }));
  if (!template) return null;

  const version = cert.templateVersionId
    ? await db.templateVersion.findUnique({ where: { id: cert.templateVersionId } })
    : null;
  const fieldsJson = version?.fieldsJson ?? template.fieldsJson;

  const participantName =
    `${cert.registration?.firstName ?? ""} ${cert.registration?.lastName ?? ""}`.trim() ||
    cert.participantName;

  const rendered = await renderCertificate({
    templateBytes: new Uint8Array(template.fileBytes),
    templateType: template.fileType as "png" | "jpeg" | "pdf",
    templateWidth: template.width,
    templateHeight: template.height,
    dpi: template.dpi,
    fieldsJson,
    participantName,
    certificateId,
    webinarTitle: cert.webinarTitle,
  });

  let filePath = cert.filePath;
  try {
    const dir = path.join(process.cwd(), "storage", "certificates");
    await mkdir(dir, { recursive: true });
    filePath = path.join(dir, `${certificateId}.pdf`);
    await writeFile(filePath, rendered.bytes);
  } catch {
    /* the database copy below is authoritative */
  }

  await db.certificate.update({
    where: { id: cert.id },
    data: { fileBytes: Buffer.from(rendered.bytes), sha256: rendered.sha256, filePath },
  });

  return rendered.bytes;
}
