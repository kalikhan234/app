import { db } from "@/lib/db";
import { newCertificateId } from "@/lib/ids";
import { renderCertificate } from "./render";
import { writeFile, mkdir } from "fs/promises";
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
  if (reg.approvalStatus !== "approved") reasons.push("Registration is not approved");
  if (reg.attendanceStatus !== "attended") reasons.push("Participant is not marked as attended");
  if (minMinutes > 0 && (reg.minutesAttended ?? 0) < minMinutes) {
    reasons.push(`Attended ${reg.minutesAttended ?? 0} min, minimum is ${minMinutes} min`);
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
  if (!reg) throw new Error("Registration not found");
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

  const rendered = await renderCertificate({
    templateBytes: new Uint8Array(template.fileBytes),
    templateType: template.fileType as "png" | "jpeg" | "pdf",
    templateWidth: template.width,
    templateHeight: template.height,
    dpi: template.dpi,
    fieldsJson: version.fieldsJson,
    values: {
      participant_name: `${reg.firstName} ${reg.lastName}`.trim(),
      webinar_title: webinar.title,
      speaker_name: webinar.speakerName || siteName,
      issue_date: issueDate.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" }),
      certificate_id: certificateId,
    },
    certificateId,
    verifyUrl: `${baseUrl}/verify/${certificateId}`,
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
      participantName: `${reg.firstName} ${reg.lastName}`.trim(),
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
