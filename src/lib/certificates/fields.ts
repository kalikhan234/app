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

/** Read just the name box, with defaults filled in. */
export function parseNameField(json: string | null | undefined): CertificateField {
  return parseFields(json)[0];
}
