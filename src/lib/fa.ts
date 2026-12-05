// Dari (Afghan Persian) presentation helpers.
// Every user-facing string lives here or inline in the Dari UI. Technical
// identifiers, database columns and code stay in English.

const NUMBER_FORMATTER = new Intl.NumberFormat("fa-AF");

/** Persian digits for any count shown in the interface. */
export function faNum(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "۰";
  const n = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(n)) return String(value);
  return NUMBER_FORMATTER.format(n);
}

/** Persian percent, e.g. ۸۵٪ */
export function faPercent(value: number): string {
  return `${faNum(Math.round(value))}٪`;
}

function fmt(date: Date, timeZone: string, opts: Intl.DateTimeFormatOptions): string {
  try {
    return new Intl.DateTimeFormat("fa-AF-u-ca-persian", { timeZone, ...opts }).format(date);
  } catch {
    return new Intl.DateTimeFormat("fa-AF-u-ca-persian", opts).format(date);
  }
}

/** ۲ حمل ۱۴۰۵ — Afghan month names, Persian calendar. */
export function faDate(date: Date, timeZone = "Asia/Kabul"): string {
  return fmt(date, timeZone, { dateStyle: "long" });
}

/** ۲ حمل ۱۴۰۵، ساعت ۱۵:۰۰ */
export function faDateTime(date: Date, timeZone = "Asia/Kabul"): string {
  return fmt(date, timeZone, { dateStyle: "long", timeStyle: "short" });
}

/** ۱۵:۰۰ */
export function faTime(date: Date, timeZone = "Asia/Kabul"): string {
  return fmt(date, timeZone, { hour: "2-digit", minute: "2-digit", hour12: false });
}

/** ۱۴۰۵/۰۱/۰۲ for compact table cells. */
export function faDateShort(date: Date, timeZone = "Asia/Kabul"): string {
  return fmt(date, timeZone, { year: "numeric", month: "2-digit", day: "2-digit" });
}

export function faDuration(minutes: number): string {
  if (minutes < 60) return `${faNum(minutes)} دقیقه`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${faNum(h)} ساعت و ${faNum(m)} دقیقه` : `${faNum(h)} ساعت`;
}

/** Local wall-clock string for <input type="datetime-local">. */
export function toLocalInput(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour") === "24" ? "00" : get("hour")}:${get("minute")}`;
}

export const WEBINAR_STATUS: Record<string, string> = {
  draft: "پیش‌نویس",
  published: "منتشر شده",
  completed: "برگزار شده",
  archived: "بایگانی",
};

export const REGISTRATION_STATUS: Record<string, string> = {
  confirmed: "ثبت‌شده",
  waitlisted: "لیست انتظار",
  cancelled: "لغو شده",
};

export const APPROVAL_STATUS: Record<string, string> = {
  pending: "در انتظار تأیید",
  approved: "تأیید شده",
  rejected: "رد شده",
};

export const ATTENDANCE_STATUS: Record<string, string> = {
  unknown: "نامعلوم",
  attended: "حاضر",
  absent: "غایب",
};

export const CERTIFICATE_STATUS: Record<string, string> = {
  active: "فعال",
  revoked: "باطل شده",
  superseded: "جایگزین شده",
};

/** Certificate generation lifecycle shown in the admin workflow. */
export const GENERATION_STATUS: Record<string, string> = {
  ready: "آماده",
  generating: "در حال ساخت",
  generated: "ساخته شد",
  sent: "ارسال شد",
  failed: "ناموفق",
};

export const EMAIL_STATUS: Record<string, string> = {
  queued: "در صف",
  sending: "در حال ارسال",
  sent: "ارسال شد",
  failed: "ناموفق",
  cancelled: "لغو شده",
};

export const EMAIL_KIND: Record<string, string> = {
  confirmation: "تأیید ثبت‌نام",
  reminder_24h: "یادآوری ۲۴ ساعته",
  reminder_day: "یادآوری روز برگزاری",
  reminder_start: "یادآوری آغاز جلسه",
  certificate: "ارسال گواهی‌نامه",
  contact_reply: "پاسخ به پیام",
};

export const ROLE_LABEL: Record<string, string> = {
  admin: "مدیر",
  super_admin: "مدیر ارشد",
};

export const AUDIT_ACTION: Record<string, string> = {
  "webinar.created": "ساخت وبینار",
  "webinar.updated": "ویرایش وبینار",
  "webinar.deleted": "حذف وبینار",
  "webinar.duplicated": "کاپی وبینار",
  "registrations.bulk_updated": "تغییر گروهی ثبت‌نام‌ها",
  "registrations.exported": "خروجی ثبت‌نام‌ها",
  "registrations.imported": "ورود حضور از فایل",
  "certificates.generated": "ساخت گواهی‌نامه‌ها",
  "certificate.revoked": "لغو گواهی‌نامه",
  "emails.queued": "صف‌بندی ایمیل‌ها",
  "emails.retried": "تلاش دوباره ارسال ایمیل",
  "settings.updated": "تغییر تنظیمات",
  "template.uploaded": "بارگذاری طرح گواهی‌نامه",
  "template.updated": "ویرایش طرح گواهی‌نامه",
  "template.deleted": "حذف طرح گواهی‌نامه",
  "user.created": "افزودن مدیر",
  "user.updated": "ویرایش مدیر",
};

export function label(map: Record<string, string>, key: string): string {
  return map[key] ?? key;
}

export const TZ_LABEL: Record<string, string> = {
  "Asia/Kabul": "کابل (AFT)",
  "Asia/Tehran": "تهران (IRST)",
  UTC: "UTC",
  "Asia/Dubai": "دبی (GST)",
  "Asia/Karachi": "کراچی (PKT)",
};

export function tzLabel(tz: string): string {
  return TZ_LABEL[tz] ?? tz;
}

/** Join first + last name exactly as it will appear on the certificate. */
export function fullName(firstName: string, lastName: string): string {
  return `${firstName.trim()} ${lastName.trim()}`.replace(/\s+/g, " ").trim();
}

/** Persian-aware initials for avatar chips. */
export function initials(firstName: string, lastName: string): string {
  const a = firstName.trim().charAt(0);
  const b = lastName.trim().charAt(0);
  return `${a}${b}`.trim();
}

export const ERROR_FA: Record<string, string> = {
  validation_failed: "اطلاعات وارد شده کامل یا درست نیست.",
  email_invalid: "ایمیل وارد شده معتبر نیست.",
  already_registered: "این ایمیل قبلاً برای این وبینار ثبت شده است.",
  registration_closed: "ثبت‌نام این وبینار بسته شده است.",
  not_found: "موردی یافت نشد.",
  unauthorized: "برای انجام این کار دسترسی ندارید.",
  rate_limited: "درخواست‌های زیاد. لطفاً کمی بعد دوباره تلاش کنید.",
  server_error: "خطای سرور. لطفاً دوباره تلاش کنید.",
  network_error: "اتصال اینترنت قطع است. دوباره تلاش کنید.",
  file_too_large: "حجم فایل بیش از حد مجاز است.",
  file_type_invalid: "فرمت فایل پشتیبانی نمی‌شود.",
};

export function errorFa(code: string | undefined, fallback = "خطایی رخ داد. لطفاً دوباره تلاش کنید."): string {
  if (!code) return fallback;
  return ERROR_FA[code] ?? fallback;
}
