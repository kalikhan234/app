// Certificate field model + brand presets (Master Spec doc 09).
// Coordinates are in template pixels, origin top-left, measured against the
// uploaded artwork. They are converted to PDF points at render time.

export type FieldAlign = "left" | "center" | "right";
export type FieldVAlign = "top" | "middle" | "bottom";

export type CertificateField = {
  key: string;
  label: string;
  /** Static prefix drawn immediately before the value (e.g. "Date: "). */
  prefix?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  align: FieldAlign;
  vAlign: FieldVAlign;
  fontSize: number;
  minFontSize: number;
  fontWeight: 400 | 500 | 600 | 700;
  color: string;
  /** Allow shrinking to fit rather than wrapping. */
  autoShrink: boolean;
  maxLines: number;
  lineHeight: number;
  /** Static design copy drawn from the template, not from data. */
  staticText?: string;
  /** Uppercase the rendered value. */
  uppercase: boolean;
  visible: boolean;
};

export const DEFAULT_FIELDS: CertificateField[] = [
  {
    key: "heading",
    label: "Heading (static)",
    staticText: "CERTIFICATE OF COMPLETION",
    x: 112,
    y: 150,
    width: 1056,
    height: 54,
    align: "left",
    vAlign: "middle",
    fontSize: 40,
    minFontSize: 24,
    fontWeight: 600,
    color: "#253819",
    autoShrink: true,
    maxLines: 1,
    lineHeight: 1.1,
    uppercase: true,
    visible: true,
  },
  {
    key: "lead_in",
    label: "Lead-in (static)",
    staticText: "This certifies that",
    x: 112,
    y: 258,
    width: 640,
    height: 24,
    align: "left",
    vAlign: "middle",
    fontSize: 14,
    minFontSize: 10,
    fontWeight: 400,
    color: "#6F776A",
    autoShrink: true,
    maxLines: 1,
    lineHeight: 1.2,
    uppercase: false,
    visible: true,
  },
  {
    key: "participant_name",
    label: "Participant name",
    x: 112,
    y: 310,
    width: 445,
    height: 95,
    align: "left",
    vAlign: "middle",
    fontSize: 44,
    minFontSize: 18,
    fontWeight: 600,
    color: "#253819",
    autoShrink: true,
    maxLines: 2,
    lineHeight: 1.15,
    uppercase: false,
    visible: true,
  },
  {
    key: "closing_line",
    label: "Closing line (static)",
    staticText: "has successfully completed the live webinar",
    x: 112,
    y: 448,
    width: 640,
    height: 24,
    align: "left",
    vAlign: "middle",
    fontSize: 13,
    minFontSize: 9,
    fontWeight: 400,
    color: "#6F776A",
    autoShrink: true,
    maxLines: 1,
    lineHeight: 1.2,
    uppercase: false,
    visible: true,
  },
  {
    key: "tagline",
    label: "Tagline (static)",
    staticText: "Work Free. Grow Beyond.",
    x: 800,
    y: 96,
    width: 368,
    height: 20,
    align: "right",
    vAlign: "middle",
    fontSize: 10,
    minFontSize: 8,
    fontWeight: 500,
    color: "#6F776A",
    autoShrink: true,
    maxLines: 1,
    lineHeight: 1.2,
    uppercase: true,
    visible: true,
  },
  {
    key: "webinar_title",
    label: "Webinar title",
    x: 112,
    y: 500,
    width: 640,
    height: 30,
    align: "left",
    vAlign: "middle",
    fontSize: 18,
    minFontSize: 10,
    fontWeight: 500,
    color: "#525A4E",
    autoShrink: true,
    maxLines: 2,
    lineHeight: 1.2,
    uppercase: false,
    visible: true,
  },
  {
    key: "speaker_name",
    label: "Speaker / host line",
    prefix: "Hosted by ",
    x: 112,
    y: 540,
    width: 640,
    height: 36,
    align: "left",
    vAlign: "middle",
    fontSize: 14,
    minFontSize: 9,
    fontWeight: 400,
    color: "#6F776A",
    autoShrink: true,
    maxLines: 1,
    lineHeight: 1.2,
    uppercase: false,
    visible: true,
  },
  {
    key: "issue_date",
    label: "Issue date",
    prefix: "Date: ",
    x: 905,
    y: 630,
    width: 282,
    height: 36,
    align: "right",
    vAlign: "middle",
    fontSize: 14,
    minFontSize: 9,
    fontWeight: 500,
    color: "#253819",
    autoShrink: true,
    maxLines: 1,
    lineHeight: 1.2,
    uppercase: false,
    visible: true,
  },
  {
    key: "certificate_id",
    label: "Certificate ID",
    prefix: "",
    x: 905,
    y: 680,
    width: 282,
    height: 18,
    align: "right",
    vAlign: "middle",
    fontSize: 10,
    minFontSize: 7,
    fontWeight: 400,
    color: "#9AA194",
    autoShrink: true,
    maxLines: 1,
    lineHeight: 1.2,
    uppercase: false,
    visible: true,
  },
];

export function parseFields(json: string | null | undefined): CertificateField[] {
  if (!json) return DEFAULT_FIELDS;
  try {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_FIELDS;
    return parsed.map((f: Partial<CertificateField>) => ({
      ...DEFAULT_FIELDS.find((d) => d.key === f.key)!,
      ...f,
    })) as CertificateField[];
  } catch {
    return DEFAULT_FIELDS;
  }
}

/** Merge saved field overrides with defaults so new fields always appear. */
export function normalizeFields(fields: CertificateField[]): CertificateField[] {
  return DEFAULT_FIELDS.map((base) => {
    const saved = fields.find((f) => f.key === base.key);
    return saved ? { ...base, ...saved } : base;
  });
}
