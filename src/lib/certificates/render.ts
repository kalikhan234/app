import { PDFDocument, rgb, StandardFonts, PDFFont, PDFImage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { readFile } from "fs/promises";
import path from "path";
import { createHash } from "crypto";
import { CertificateField, parseFields } from "./fields";

export type RenderInput = {
  templateBytes: Uint8Array;
  templateType: "png" | "jpeg" | "pdf";
  templateWidth: number;
  templateHeight: number;
  dpi: number;
  fieldsJson: string;
  values: Record<string, string>;
  certificateId: string;
  verifyUrl: string;
};

export type RenderResult = {
  bytes: Uint8Array;
  sha256: string;
  pageWidth: number;
  pageHeight: number;
};

const FONT_DIR = path.join(process.cwd(), "public", "fonts");
const fontCache = new Map<string, Uint8Array>();

async function loadFont(weight: number): Promise<Uint8Array> {
  const file =
    weight >= 700 ? "Inter-Bold.ttf" : weight >= 600 ? "Inter-SemiBold.ttf" : weight >= 500 ? "Inter-Medium.ttf" : "Inter-Regular.ttf";
  if (!fontCache.has(file)) {
    fontCache.set(file, new Uint8Array(await readFile(path.join(FONT_DIR, file))));
  }
  return fontCache.get(file)!;
}

function hexToRgb(hex: string) {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const n = parseInt(full, 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/** Greedy word wrap to a maximum width. */
function wrap(text: string, font: PDFFont, size: number, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  // Ellipsise overflow.
  if (lines.length === maxLines) {
    let last = lines[maxLines - 1];
    const consumed = lines.join(" ").split(/\s+/).length;
    if (consumed < words.length) {
      while (last.length > 1 && font.widthOfTextAtSize(`${last}…`, size) > maxWidth) {
        last = last.slice(0, -1);
      }
      lines[maxLines - 1] = `${last}…`;
    }
  }
  return lines.slice(0, maxLines);
}

function fitText(
  text: string,
  font: PDFFont,
  field: CertificateField,
  maxWidth: number,
  maxHeight: number
): { lines: string[]; size: number; lineHeight: number } {
  let size = field.fontSize;
  const minSize = Math.max(4, field.minFontSize);
  while (size >= minSize) {
    const lines = wrap(text, font, size, maxWidth, field.maxLines);
    const lineHeight = size * field.lineHeight;
    const fitsWidth = lines.every((l) => font.widthOfTextAtSize(l, size) <= maxWidth);
    const fitsHeight = lines.length * lineHeight <= maxHeight;
    if (fitsWidth && fitsHeight) return { lines, size, lineHeight };
    if (!field.autoShrink) return { lines, size, lineHeight };
    size -= 0.5;
  }
  const lines = wrap(text, font, minSize, maxWidth, field.maxLines);
  return { lines, size: minSize, lineHeight: minSize * field.lineHeight };
}

export async function renderCertificate(input: RenderInput): Promise<RenderResult> {
  const scale = 72 / (input.dpi || 96);
  const pageWidth = input.templateWidth * scale;
  const pageHeight = input.templateHeight * scale;

  let pdf: PDFDocument;
  let page;

  if (input.templateType === "pdf") {
    // Never re-encode the original design: draw on the uploaded PDF page.
    pdf = await PDFDocument.load(input.templateBytes, { ignoreEncryption: true });
    page = pdf.getPages()[0];
    if (!page) throw new Error("Template PDF has no pages");
  } else {
    pdf = await PDFDocument.create();
    page = pdf.addPage([pageWidth, pageHeight]);
    const image: PDFImage =
      input.templateType === "png"
        ? await pdf.embedPng(input.templateBytes)
        : await pdf.embedJpg(input.templateBytes);
    page.drawImage(image, { x: 0, y: 0, width: pageWidth, height: pageHeight });
  }

  pdf.registerFontkit(fontkit);
  const fontCacheByWeight = new Map<number, PDFFont>();
  const getFont = async (weight: number) => {
    if (!fontCacheByWeight.has(weight)) {
      fontCacheByWeight.set(weight, await pdf.embedFont(await loadFont(weight), { subset: true }));
    }
    return fontCacheByWeight.get(weight)!;
  };
  const fallbackFont = await pdf.embedFont(StandardFonts.Helvetica);

  const fields = parseFields(input.fieldsJson);
  const { width: pw, height: ph } = page.getSize();

  for (const field of fields) {
    if (!field.visible) continue;
    const raw = input.values[field.key] ?? "";
    const value = `${field.prefix ?? ""}${field.uppercase ? raw.toUpperCase() : raw}`.trim();
    if (!value) continue;

    const font = await getFont(field.fontWeight).catch(() => fallbackFont);
    const maxWidth = field.width * scale;
    const maxHeight = field.height * scale;
    const { lines, size, lineHeight } = fitText(value, font, field, maxWidth, maxHeight);

    const blockHeight = lines.length * lineHeight;
    let topY = 0;
    if (field.vAlign === "middle") topY = (maxHeight - blockHeight) / 2;
    else if (field.vAlign === "bottom") topY = maxHeight - blockHeight;

    const left = field.x * scale;
    const top = field.y * scale;

    lines.forEach((line, index) => {
      const textWidth = font.widthOfTextAtSize(line, size);
      let x = left;
      if (field.align === "center") x = left + (maxWidth - textWidth) / 2;
      else if (field.align === "right") x = left + (maxWidth - textWidth);
      const yTop = top + topY + index * lineHeight + size * 0.82;
      page.drawText(line, {
        x,
        y: ph - yTop,
        size,
        font,
        color: hexToRgb(field.color),
      });
    });
  }

  // Machine-readable provenance for verification + audit.
  pdf.setTitle(`FREVO Certificate ${input.certificateId}`);
  pdf.setSubject(input.values.webinar_title ?? "FREVO webinar");
  pdf.setAuthor("FREVO");
  pdf.setCreator("FREVO Certificate Engine");
  pdf.setProducer("FREVO");
  pdf.setKeywords([input.certificateId, "FREVO", "certificate"]);
  pdf.setCreationDate(new Date());

  const bytes = await pdf.save();
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  return { bytes, sha256, pageWidth: pw, pageHeight: ph };
}

export function certificateFileName(certificateId: string, participantName: string): string {
  const safe = participantName.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${certificateId}-${safe || "certificate"}.pdf`;
}
