import { PDFDocument } from "pdf-lib";
import { createCanvas, GlobalFonts, type SKRSContext2D } from "@napi-rs/canvas";
import { createHash } from "crypto";
import path from "path";
import { CertificateField, parseNameField } from "./fields";

/**
 * Certificate rendering rules (FREVO, updated instructions):
 *
 * - The uploaded artwork is the official design. The original image/PDF bytes
 *   are embedded as the page background, never redrawn or re-encoded.
 * - The ONLY dynamic value is the participant's full name (first + last).
 * - Persian/Dari names are shaped and rendered right-to-left by the platform
 *   text engine, then composited onto the artwork at the configured box.
 */

const FONT_DIR = path.join(process.cwd(), "public", "fonts");
let fontsReady = false;

function ensureFonts() {
  if (fontsReady) return;
  for (const weight of ["Regular", "Medium", "SemiBold", "Bold", "ExtraBold"]) {
    try {
      GlobalFonts.registerFromPath(path.join(FONT_DIR, `Vazirmatn-${weight}.ttf`), "Vazirmatn");
    } catch {
      /* a missing weight falls back to the regular face */
    }
  }
  fontsReady = true;
}

export type RenderInput = {
  templateBytes: Uint8Array;
  templateType: "png" | "jpeg" | "pdf";
  /** Coordinate space of the name box: template pixels for images, points for PDFs. */
  templateWidth: number;
  templateHeight: number;
  dpi: number;
  fieldsJson: string;
  participantName: string;
  certificateId: string;
  webinarTitle?: string;
};

export type RenderResult = {
  bytes: Uint8Array;
  sha256: string;
  pageWidth: number;
  pageHeight: number;
};

function wrapLines(ctx: SKRSContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = `${kept[maxLines - 1]} …`;
  return kept;
}

/**
 * Draw the participant name into a transparent PNG sized to the name box.
 * Persian shaping, RTL direction and automatic font shrinking are handled here.
 */
export function renderNameOverlay(field: CertificateField, text: string, supersample = 3) {
  ensureFonts();
  const width = Math.max(8, Math.round(field.width * supersample));
  const height = Math.max(8, Math.round(field.height * supersample));
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, width, height);
  if (field.maskColor) {
    ctx.fillStyle = field.maskColor;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.direction = "rtl";
  ctx.textAlign = field.align === "center" ? "center" : field.align === "right" ? "right" : "left";
  ctx.textBaseline = "middle";

  const maxWidth = width * 0.98;
  const maxHeight = height * 0.98;
  const minSize = Math.max(4, field.minFontSize) * supersample;
  let size = field.fontSize * supersample;
  let lines = [text];
  let lineHeight = size * field.lineHeight;

  while (size > minSize) {
    ctx.font = `${field.fontWeight} ${size}px Vazirmatn`;
    lines = field.maxLines > 1 ? wrapLines(ctx, text, maxWidth, field.maxLines) : [text];
    lineHeight = size * field.lineHeight;
    const fitsWidth = lines.every((line) => ctx.measureText(line).width <= maxWidth);
    const fitsHeight = lines.length * lineHeight <= maxHeight;
    if (fitsWidth && fitsHeight) break;
    if (!field.autoShrink) break;
    size -= Math.max(0.5, size * 0.03);
  }

  ctx.font = `${field.fontWeight} ${size}px Vazirmatn`;
  ctx.fillStyle = field.color || "#111111";

  const x = field.align === "center" ? width / 2 : field.align === "right" ? width : 0;
  const startY = height / 2 - ((lines.length - 1) * lineHeight) / 2;

  lines.forEach((line, index) => {
    ctx.fillText(line, x, startY + index * lineHeight);
  });

  return { png: canvas.toBuffer("image/png"), width, height, fontSize: size / supersample, lines };
}

export async function renderCertificate(input: RenderInput): Promise<RenderResult> {
  const field = parseNameField(input.fieldsJson);
  const name = input.participantName.trim();
  const scale = 72 / (input.dpi || 96);

  let pdf: PDFDocument;
  let page;
  let pw: number;
  let ph: number;

  if (input.templateType === "pdf") {
    // Copy the original page so the artwork stays byte-for-byte as uploaded.
    const source = await PDFDocument.load(input.templateBytes, { ignoreEncryption: true });
    pdf = await PDFDocument.create();
    const [copied] = await pdf.copyPages(source, [0]);
    page = pdf.addPage(copied);
    ({ width: pw, height: ph } = page.getSize());
  } else {
    pdf = await PDFDocument.create();
    pw = input.templateWidth * scale;
    ph = input.templateHeight * scale;
    page = pdf.addPage([pw, ph]);
    const image =
      input.templateType === "png"
        ? await pdf.embedPng(input.templateBytes)
        : await pdf.embedJpg(input.templateBytes);
    page.drawImage(image, { x: 0, y: 0, width: pw, height: ph });
  }

  if (name && field.visible) {
    const overlay = renderNameOverlay(field, name);
    const png = await pdf.embedPng(overlay.png);
    const sx = input.templateType === "pdf" ? pw / input.templateWidth : scale;
    const sy = input.templateType === "pdf" ? ph / input.templateHeight : scale;
    page.drawImage(png, {
      x: field.x * sx,
      y: ph - (field.y + field.height) * sy,
      width: field.width * sx,
      height: field.height * sy,
    });
  }

  pdf.setTitle(`FREVO ${input.certificateId}`);
  pdf.setSubject(input.webinarTitle ?? "FREVO");
  pdf.setAuthor("FREVO");
  pdf.setCreator("FREVO Certificate Engine");
  pdf.setProducer("FREVO");
  pdf.setKeywords([input.certificateId, "FREVO"]);
  pdf.setCreationDate(new Date());

  const bytes = await pdf.save();
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  return { bytes, sha256, pageWidth: pw, pageHeight: ph };
}

/**
 * Full-page PNG preview of a raster template with the name composited in.
 * Used by the admin preview step; PDF templates preview through the viewer.
 */
export function renderTemplatePreview(input: {
  templateBytes: Uint8Array;
  templateType: "png" | "jpeg";
  templateWidth: number;
  templateHeight: number;
  fieldsJson: string;
  participantName: string;
  maxWidth?: number;
}) {
  ensureFonts();
  const field = parseNameField(input.fieldsJson);
  const targetWidth = Math.min(input.maxWidth ?? 1200, input.templateWidth);
  const ratio = targetWidth / input.templateWidth;
  const targetHeight = Math.round(input.templateHeight * ratio);

  const canvas = createCanvas(targetWidth, targetHeight);
  const ctx = canvas.getContext("2d");
  const image = require("@napi-rs/canvas").Image;
  const bitmap = new image();
  bitmap.src = Buffer.from(input.templateBytes);
  ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);

  if (input.participantName.trim() && field.visible) {
    const overlay = renderNameOverlay(field, input.participantName.trim());
    const overlayImage = new image();
    overlayImage.src = overlay.png;
    ctx.drawImage(
      overlayImage,
      field.x * ratio,
      field.y * ratio,
      field.width * ratio,
      field.height * ratio
    );
  }

  return canvas.toBuffer("image/png");
}

export function certificateFileName(certificateId: string): string {
  return `${certificateId}.pdf`;
}
