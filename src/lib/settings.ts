import { db } from "@/lib/db";

export const SETTING_DEFAULTS: Record<string, string> = {
  site_name: "FREVO",
  tagline: "Work Free. Grow Beyond.",
  support_email: "hello@frevo.org",
  sender_name: "FREVO Webinars",
  sender_email: "webinars@frevo.org",
  reply_to: "hello@frevo.org",
  default_timezone: "UTC",
  reminder_24h_hours_before: "24",
  start_notice_minutes_before: "10",
  min_attendance_minutes: "30",
  max_batch_size: "10",
  privacy_last_updated: "2026-11-26",
  terms_last_updated: "2026-11-26",
};

export type Settings = Record<string, string>;

export async function getSettings(): Promise<Settings> {
  const rows = await db.appSetting.findMany();
  const map: Settings = { ...SETTING_DEFAULTS };
  for (const row of rows) map[row.key] = row.value;
  return map;
}

export async function getSetting(key: string): Promise<string> {
  const row = await db.appSetting.findUnique({ where: { key } });
  return row?.value ?? SETTING_DEFAULTS[key] ?? "";
}

export async function setSetting(key: string, value: string): Promise<void> {
  await db.appSetting.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
}

export async function setSettings(values: Settings): Promise<void> {
  for (const [key, value] of Object.entries(values)) {
    if (key in SETTING_DEFAULTS || key.startsWith("template_")) {
      await setSetting(key, value);
    }
  }
}
