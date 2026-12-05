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
const FONT = "Vazirmatn,Tahoma,'Segoe UI',Arial,sans-serif";

export const KIND_LABELS: Record<EmailKind, string> = {
  confirmation: "تأیید ثبت‌نام",
  reminder_24h: "یادآوری ۲۴ ساعت پیش از وبینار",
  day_of: "یادآوری روز برگزاری",
  start_notice: "اطلاعیه شروع وبینار",
  certificate: "ارسال گواهی‌نامه",
  thank_you: "تشکر و پیگیری",
  custom: "پیام دلخواه",
};

function subjectFor(ctx: EmailContext): string {
  switch (ctx.kind) {
    case "confirmation":
      return `ثبت‌نام شما در «${ctx.webinarTitle}» تأیید شد`;
    case "reminder_24h":
      return `یادآوری: فردا «${ctx.webinarTitle}»`;
    case "day_of":
      return `امروز: «${ctx.webinarTitle}»`;
    case "start_notice":
      return `وبینار «${ctx.webinarTitle}» به‌زودی آغاز می‌شود`;
    case "certificate":
      return `گواهی‌نامه شما برای «${ctx.webinarTitle}»`;
    case "thank_you":
      return `تشکر از حضور شما در «${ctx.webinarTitle}»`;
    case "custom":
      return ctx.customSubject || ctx.webinarTitle;
  }
}

function introFor(ctx: EmailContext): string {
  const first = ctx.participantName.split(" ")[0] || ctx.participantName;
  switch (ctx.kind) {
    case "confirmation":
      return `${first} جان، ثبت‌نام شما تأیید شد. جزئیات وبینار در زیر آمده است تا بتوانید از پیش برنامه‌ریزی کنید.`;
    case "reminder_24h":
      return `${first} جان، یادآوری می‌کنیم که وبینار فردا برگزار می‌شود.`;
    case "day_of":
      return `${first} جان، وبینار امروز برگزار می‌شود. منتظر حضور شما هستیم.`;
    case "start_notice":
      return `${first} جان، وبینار به‌زودی آغاز می‌شود؛ همین حالا وارد شوید تا شروع آن را از دست ندهید.`;
    case "certificate":
      return `${first} جان، از شرکت شما سپاسگزاریم. گواهی‌نامه‌تان آماده دانلود است.`;
    case "thank_you":
      return `${first} جان، از حضور شما سپاسگزاریم. در ادامه چند نکته و راه ادامه یادگیری آمده است.`;
    case "custom":
      return ctx.customBody || "";
  }
}

function button(label: string, href: string, background = GREEN): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 8px;">
    <tr><td style="border-radius:8px;background:${background};">
      <a href="${href}" style="display:inline-block;padding:13px 26px;font-family:${FONT};font-size:15px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:8px;">${label}</a>
    </td></tr>
  </table>`;
}

export function renderEmail(ctx: EmailContext): { subject: string; html: string; text: string } {
  const when = formatInZone(ctx.startsAt, ctx.timezone);
  const tz = ctx.timezone.replace(/_/g, " ");
  const subject = subjectFor(ctx);

  const rows: Array<[string, string]> = [
    ["زمان برگزاری", `${when} (${tz})`],
    ["مدت وبینار", `${ctx.durationMinutes} دقیقه`],
  ];
  if (ctx.speakerName) rows.unshift(["ارائه‌دهنده", ctx.speakerName]);
  if (ctx.registrationCode) rows.push(["کد ثبت‌نام", ctx.registrationCode]);

  const detailTable = `
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:22px 0;border:1px solid ${BORDER};border-radius:10px;background:#FFFFFF;">
    ${rows
      .map(
        ([k, v], i) => `<tr>
        <td style="padding:13px 18px;border-top:${i === 0 ? "0" : `1px solid ${BORDER}`};font-family:${FONT};font-size:13px;color:${MUTED};width:38%;">${k}</td>
        <td style="padding:13px 18px;border-top:${i === 0 ? "0" : `1px solid ${BORDER}`};font-family:${FONT};font-size:14px;color:${TEXT};font-weight:500;">${v}</td>
      </tr>`
      )
      .join("")}
  </table>`;

  let action = "";
  if (ctx.kind === "certificate" && ctx.certificateUrl) {
    action = button("دانلود گواهی‌نامه", ctx.certificateUrl);
  } else if (ctx.meetingUrl && ctx.kind !== "thank_you") {
    action = button(
      ctx.kind === "start_notice" ? "همین حالا وارد وبینار شوید" : "ورود به وبینار",
      ctx.meetingUrl,
      ctx.kind === "start_notice" ? ACCENT : GREEN
    );
  }

  const html = `<!doctype html>
<html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${subject}</title></head>
<body dir="rtl" style="margin:0;padding:0;background:${PAGE};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${subject}</div>
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" dir="rtl" style="background:${PAGE};padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" dir="rtl" style="max-width:600px;background:#FFFFFF;border:1px solid ${BORDER};border-radius:14px;overflow:hidden;">
        <tr><td style="background:${GREEN};padding:22px 28px;">
          <span style="font-family:${FONT};font-size:19px;font-weight:700;color:#FFFFFF;letter-spacing:0.02em;">${ctx.siteName}</span>
          <div style="font-family:${FONT};font-size:12px;color:#C8D9BA;margin-top:4px;">آزاد کار کن، فراتر رشد کن</div>
        </td></tr>
        <tr><td style="padding:30px 28px 8px;">
          <div style="font-family:${FONT};font-size:12px;font-weight:600;color:${ACCENT};margin-bottom:10px;">${KIND_LABELS[ctx.kind]}</div>
          <h1 style="margin:0 0 14px;font-family:${FONT};font-size:23px;line-height:1.5;color:${GREEN};font-weight:600;">${ctx.webinarTitle}</h1>
          <p style="margin:0 0 6px;font-family:${FONT};font-size:15px;line-height:1.85;color:${TEXT};">${introFor(ctx)}</p>
          ${ctx.kind === "custom" ? "" : detailTable}
          ${
            ctx.certificateId
              ? `<p style="margin:0;font-family:${FONT};font-size:13px;color:${MUTED};">کد گواهی‌نامه: <strong dir="ltr" style="color:${TEXT};">${ctx.certificateId}</strong></p>`
              : ""
          }
          ${action}
          ${
            ctx.kind === "start_notice" && ctx.meetingUrl
              ? `<p dir="ltr" style="margin:8px 0 0;text-align:left;font-family:${FONT};font-size:12px;color:${MUTED};word-break:break-all;">${ctx.meetingUrl}</p>`
              : ""
          }
        </td></tr>
        <tr><td style="padding:26px 28px 30px;">
          <div style="border-top:1px solid ${BORDER};padding-top:18px;font-family:${FONT};font-size:12px;line-height:1.9;color:${MUTED};">
            پرسشی دارید؟ به همین ایمیل پاسخ دهید یا با <a href="mailto:${ctx.supportEmail}" dir="ltr" style="color:${GREEN_MID};">${ctx.supportEmail}</a> در تماس باشید.<br>
            ${ctx.siteName} · آزاد کار کن، فراتر رشد کن<br>
            <a href="${ctx.siteUrl}/privacy" style="color:${MUTED};">حریم خصوصی</a> · <a href="${ctx.siteUrl}/terms" style="color:${MUTED};">شرایط استفاده</a>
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
    ctx.certificateId ? `کد گواهی‌نامه: ${ctx.certificateId}` : "",
    ctx.certificateUrl ? `دانلود: ${ctx.certificateUrl}` : ctx.meetingUrl ? `ورود: ${ctx.meetingUrl}` : "",
    "",
    `پرسش‌ها: ${ctx.supportEmail}`,
  ]
    .filter(Boolean)
    .join("\n");

  return { subject, html, text };
}
