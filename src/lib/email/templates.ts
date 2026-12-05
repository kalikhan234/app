import { formatInZone } from "@/lib/dates";

export type EmailKind =
  | "confirmation"
  | "reminder_24h"
  | "day_of"
  | "start_notice"
  | "certificate"
  | "thank_you"
  | "custom";

export type EmailContext = {
  kind: EmailKind;
  participantName: string;
  webinarTitle: string;
  webinarDescription?: string | null;
  speakerName?: string | null;
  startsAt: Date;
  durationMinutes: number;
  timezone: string;
  meetingUrl?: string | null;
  registrationCode?: string | null;
  certificateUrl?: string | null;
  certificateId?: string | null;
  supportEmail: string;
  siteName: string;
  siteUrl: string;
  customSubject?: string | null;
  customBody?: string | null;
};

const GREEN = "#253819";
const GREEN_MID = "#314A22";
const ACCENT = "#5B8446";
const PAGE = "#F7F8F5";
const BORDER = "#DDE1D9";
const TEXT = "#101010";
const MUTED = "#6F776A";

export const KIND_LABELS: Record<EmailKind, string> = {
  confirmation: "Registration confirmation",
  reminder_24h: "24-hour reminder",
  day_of: "Day-of reminder",
  start_notice: "Start notice",
  certificate: "Certificate delivery",
  thank_you: "Thank-you / follow-up",
  custom: "Custom message",
};

function subjectFor(ctx: EmailContext): string {
  switch (ctx.kind) {
    case "confirmation":
      return `You're registered: ${ctx.webinarTitle}`;
    case "reminder_24h":
      return `Tomorrow: ${ctx.webinarTitle}`;
    case "day_of":
      return `Today: ${ctx.webinarTitle}`;
    case "start_notice":
      return `Starting soon: ${ctx.webinarTitle}`;
    case "certificate":
      return `Your certificate for ${ctx.webinarTitle}`;
    case "thank_you":
      return `Thank you for joining ${ctx.webinarTitle}`;
    case "custom":
      return ctx.customSubject || ctx.webinarTitle;
  }
}

function introFor(ctx: EmailContext): string {
  const first = ctx.participantName.split(" ")[0] || ctx.participantName;
  switch (ctx.kind) {
    case "confirmation":
      return `Hi ${first}, your place is confirmed. Here are the details so you can plan ahead.`;
    case "reminder_24h":
      return `Hi ${first}, this is a friendly reminder that the webinar starts tomorrow.`;
    case "day_of":
      return `Hi ${first}, the webinar is happening today. We look forward to seeing you there.`;
    case "start_notice":
      return `Hi ${first}, we are starting shortly — join the room now so you do not miss the opening.`;
    case "certificate":
      return `Hi ${first}, thank you for taking part. Your certificate is ready to download.`;
    case "thank_you":
      return `Hi ${first}, thank you for joining us. Here is a short recap and a way to keep learning.`;
    case "custom":
      return ctx.customBody || "";
  }
}

function button(label: string, href: string, background = GREEN): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 8px;">
    <tr><td style="border-radius:8px;background:${background};">
      <a href="${href}" style="display:inline-block;padding:13px 26px;font-family:Inter,Arial,sans-serif;font-size:15px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:8px;">${label}</a>
    </td></tr>
  </table>`;
}

export function renderEmail(ctx: EmailContext): { subject: string; html: string; text: string } {
  const when = formatInZone(ctx.startsAt, ctx.timezone);
  const tzLabel = ctx.timezone.replace(/_/g, " ");
  const subject = subjectFor(ctx);

  const rows: Array<[string, string]> = [
    ["When", `${when} (${tzLabel})`],
    ["Duration", `${ctx.durationMinutes} minutes`],
  ];
  if (ctx.speakerName) rows.unshift(["Speaker", ctx.speakerName]);
  if (ctx.registrationCode) rows.push(["Registration", ctx.registrationCode]);

  const detailTable = `
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:22px 0;border:1px solid ${BORDER};border-radius:10px;background:#FFFFFF;">
    ${rows
      .map(
        ([k, v], i) => `<tr>
        <td style="padding:13px 18px;border-top:${i === 0 ? "0" : `1px solid ${BORDER}`};font-family:Inter,Arial,sans-serif;font-size:13px;color:${MUTED};width:38%;">${k}</td>
        <td style="padding:13px 18px;border-top:${i === 0 ? "0" : `1px solid ${BORDER}`};font-family:Inter,Arial,sans-serif;font-size:14px;color:${TEXT};font-weight:500;">${v}</td>
      </tr>`
      )
      .join("")}
  </table>`;

  let action = "";
  if (ctx.kind === "certificate" && ctx.certificateUrl) {
    action = button("Download certificate", ctx.certificateUrl);
  } else if (ctx.meetingUrl && ctx.kind !== "thank_you") {
    action = button(
      ctx.kind === "start_notice" ? "Join the webinar now" : "Join the webinar",
      ctx.meetingUrl,
      ctx.kind === "start_notice" ? ACCENT : GREEN
    );
  }

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${subject}</title></head>
<body style="margin:0;padding:0;background:${PAGE};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${subject}</div>
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:${PAGE};padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;background:#FFFFFF;border:1px solid ${BORDER};border-radius:14px;overflow:hidden;">
        <tr><td style="background:${GREEN};padding:22px 28px;">
          <span style="font-family:Inter,Arial,sans-serif;font-size:19px;font-weight:700;color:#FFFFFF;letter-spacing:0.14em;">${ctx.siteName.toUpperCase()}</span>
          <div style="font-family:Inter,Arial,sans-serif;font-size:12px;color:#C8D9BA;margin-top:4px;letter-spacing:0.02em;">Work Free. Grow Beyond.</div>
        </td></tr>
        <tr><td style="padding:30px 28px 8px;">
          <div style="font-family:Inter,Arial,sans-serif;font-size:12px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;color:${ACCENT};margin-bottom:10px;">${KIND_LABELS[ctx.kind]}</div>
          <h1 style="margin:0 0 14px;font-family:Inter,Arial,sans-serif;font-size:23px;line-height:1.28;color:${GREEN};font-weight:600;">${ctx.webinarTitle}</h1>
          <p style="margin:0 0 6px;font-family:Inter,Arial,sans-serif;font-size:15px;line-height:1.65;color:${TEXT};">${introFor(ctx)}</p>
          ${ctx.kind === "custom" ? "" : detailTable}
          ${ctx.certificateId ? `<p style="margin:0;font-family:Inter,Arial,sans-serif;font-size:13px;color:${MUTED};">Certificate ID <strong style="color:${TEXT};">${ctx.certificateId}</strong></p>` : ""}
          ${action}
          ${
            ctx.kind === "start_notice" && ctx.meetingUrl
              ? `<p style="margin:8px 0 0;font-family:Inter,Arial,sans-serif;font-size:12px;color:${MUTED};word-break:break-all;">${ctx.meetingUrl}</p>`
              : ""
          }
        </td></tr>
        <tr><td style="padding:26px 28px 30px;">
          <div style="border-top:1px solid ${BORDER};padding-top:18px;font-family:Inter,Arial,sans-serif;font-size:12px;line-height:1.7;color:${MUTED};">
            Questions? Reply to this email or write to <a href="mailto:${ctx.supportEmail}" style="color:${GREEN_MID};">${ctx.supportEmail}</a>.<br>
            ${ctx.siteName} · Work Free. Grow Beyond.<br>
            <a href="${ctx.siteUrl}/privacy" style="color:${MUTED};">Privacy</a> · <a href="${ctx.siteUrl}/terms" style="color:${MUTED};">Terms</a>
          </div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

  const text = [
    `${KIND_LABELS[ctx.kind]} — ${ctx.webinarTitle}`,
    "",
    introFor(ctx),
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    ctx.certificateId ? `Certificate ID: ${ctx.certificateId}` : "",
    ctx.certificateUrl ? `Download: ${ctx.certificateUrl}` : ctx.meetingUrl ? `Join: ${ctx.meetingUrl}` : "",
    "",
    `Questions? ${ctx.supportEmail}`,
  ]
    .filter(Boolean)
    .join("\n");

  return { subject, html, text };
}
