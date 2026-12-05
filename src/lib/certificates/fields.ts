// Certificate field model.
//
// IMPORTANT (per updated FREVO instructions): the uploaded certificate artwork
// is the official design. The ONLY dynamic value on a certificate is the
// participant's full name (first + last). Every other word, the logo, colours,
// background, signature and underline stay exactly as uploaded.
//
// Coordinates are template pixels with a top-left origin, measured against the
// uploaded artwork.

export type FieldAlign = "left" | "center" | "right";
export type FieldVAlign = "top" | "middle" | "bottom";

export type CertificateField = {
  key: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  align: FieldAlign;
  vAlign: FieldVAlign;
  fontSize: number;
  minFontSize: number;
  fontWeight: 400 | 500 | 600 | 700 | 800;
  color: string;
  /** Shrink the font instead of overflowing the name area. */
  autoShrink: boolean;
  maxLines: number;
  lineHeight: number;
  visible: boolean;
  /** Optional background tint behind the name (used to cover a sample name). */
  maskColor?: string;
};

/** The single dynamic field. Defaults are a sensible centre-placed name band. */
export const DEFAULT_NAME_FIELD: CertificateField = {
  key: "participant_name",
  label: "نام و تخلص اشتراک‌کننده",
  x: 480,
  y: 520,
  width: 1000,
  height: 120,
  align: "center",
  vAlign: "middle",
  fontSize: 64,
  minFontSize: 20,
  fontWeight: 700,
  color: "#253819",
  autoShrink: true,
  maxLines: 1,
  lineHeight: 1.15,
  visible: true,
};

export const DEFAULT_FIELDS: CertificateField[] = [DEFAULT_NAME_FIELD];

export function parseFields(json: string | null | undefined): CertificateField[] {
  if (!json) return [DEFAULT_NAME_FIELD];
  try {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed) || parsed.length === 0) return [DEFAULT_NAME_FIELD];
    const nameField = parsed.find((f: Partial<CertificateField>) => f.key === "participant_name");
    if (!nameField) return [DEFAULT_NAME_FIELD];
    return [{ ...DEFAULT_NAME_FIELD, ...nameField }];
  } catch {
    return [DEFAULT_NAME_FIELD];
  }
}

/**
 * Accept an arbitrary field payload from the admin editor and return the one
 * field this system renders: the participant name band. Unknown keys are
 * dropped and numbers are clamped so a bad payload cannot break rendering.
 */
export function normalizeFields(input: unknown): CertificateField[] {
  if (!Array.isArray(input)) return [];
  const candidate = input.find(
    (field): field is Partial<CertificateField> =>
      typeof field === "object" && field !== null && (field as Partial<CertificateField>).key === "participant_name"
  );
  if (!candidate) return [];

  const num = (value: unknown, fallback: number, min: number, max: number) => {
    const parsed = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(Math.max(Math.round(parsed), min), max);
  };
  const align = candidate.align === "left" || candidate.align === "right" ? candidate.align : "center";
  const vAlign = candidate.vAlign === "top" || candidate.vAlign === "bottom" ? candidate.vAlign : "middle";
  const weight = [400, 500, 600, 700, 800].includes(Number(candidate.fontWeight))
    ? (Number(candidate.fontWeight) as 400 | 500 | 600 | 700 | 800)
    : DEFAULT_NAME_FIELD.fontWeight;
  const color = typeof candidate.color === "string" && /^#[0-9a-fA-F]{6}$/.test(candidate.color)
    ? candidate.color
    : DEFAULT_NAME_FIELD.color;

  return [
    {
      ...DEFAULT_NAME_FIELD,
      x: num(candidate.x, DEFAULT_NAME_FIELD.x, 0, 20000),
      y: num(candidate.y, DEFAULT_NAME_FIELD.y, 0, 20000),
      width: num(candidate.width, DEFAULT_NAME_FIELD.width, 20, 20000),
      height: num(candidate.height, DEFAULT_NAME_FIELD.height, 10, 20000),
      fontSize: num(candidate.fontSize, DEFAULT_NAME_FIELD.fontSize, 6, 400),
      minFontSize: num(candidate.minFontSize, DEFAULT_NAME_FIELD.minFontSize, 4, 200),
      maxLines: num(candidate.maxLines, DEFAULT_NAME_FIELD.maxLines, 1, 4),
      lineHeight: Math.min(Math.max(Number(candidate.lineHeight) || DEFAULT_NAME_FIELD.lineHeight, 0.8), 2),
      align,
      vAlign,
      fontWeight: weight,
      color,
      autoShrink: candidate.autoShrink !== false,
      visible: candidate.visible !== false,
      ...(typeof candidate.maskColor === "string" && /^#[0-9a-fA-F]{6}$/.test(candidate.maskColor)
        ? { maskColor: candidate.maskColor }
        : {}),
    },
  ];
}

/** Read just the name box, with defaults filled in. */
export function parseNameField(json: string | null | undefined): CertificateField {
  return parseFields(json)[0];
}
