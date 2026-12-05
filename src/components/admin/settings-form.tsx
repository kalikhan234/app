"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardHeader, Field, inputClass, selectClass } from "@/components/ui/kit";
import { TIMEZONES } from "@/lib/form-dates";
import { ERROR_FA } from "@/lib/fa";

type Group = {
  title: string;
  description: string;
  fields: Array<{ key: string; label: string; type?: "text" | "email" | "number" | "timezone"; hint?: string }>;
};

const GROUPS: Group[] = [
  {
    title: "هویت سیستم",
    description: "در وب‌سایت عمومی، ایمیل‌ها و گواهی‌نامه‌ها استفاده می‌شود.",
    fields: [
      { key: "site_name", label: "نام سیستم" },
      { key: "tagline", label: "شعار کوتاه" },
    ],
  },
  {
    title: "هویت فرستنده",
    description: "نام و نشانی‌ای که شرکت‌کنندگان در ایمیل می‌بینند.",
    fields: [
      { key: "sender_name", label: "نام فرستنده" },
      { key: "sender_email", label: "ایمیل فرستنده", type: "email" },
      { key: "reply_to", label: "نشانی پاسخ", type: "email" },
      { key: "support_email", label: "ایمیل پشتیبانی", type: "email" },
    ],
  },
  {
    title: "پیش‌فرض وبینارها",
    description: "برای وبینارهای تازه اعمال می‌شود.",
    fields: [
      { key: "default_timezone", label: "منطقه زمانی پیش‌فرض", type: "timezone" },
      { key: "min_attendance_minutes", label: "حداقل حضور (دقیقه)", type: "number" },
    ],
  },
  {
    title: "خودکارسازی",
    description: "زمان‌بندی یادآوری‌ها و اندازه دسته‌های ارسال را کنترل می‌کند.",
    fields: [
      { key: "reminder_24h_hours_before", label: "یادآوری یک‌روزه (چند ساعت پیش)", type: "number" },
      { key: "start_notice_minutes_before", label: "یادآوری آغاز (چند دقیقه پیش)", type: "number" },
      {
        key: "max_batch_size",
        label: "تعداد ایمیل در هر دسته",
        type: "number",
        hint: "بیشتر از ۱۰ ایمیل در چند نوبت زمان‌بندی‌شده فرستاده می‌شود.",
      },
    ],
  },
  {
    title: "صفحات حقوقی",
    description: "در صفحه‌های حریم خصوصی و شرایط استفاده نشان داده می‌شود.",
    fields: [
      { key: "privacy_last_updated", label: "آخرین به‌روزرسانی حریم خصوصی" },
      { key: "terms_last_updated", label: "آخرین به‌روزرسانی شرایط استفاده" },
    ],
  },
];

export function SettingsForm({ settings }: { settings: Record<string, string> }) {
  const router = useRouter();
  const [draft, setDraft] = useState(settings);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);

  async function save() {
    setBusy(true);
    setNotice("");
    setFailed(false);
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? ERROR_FA.generic);
      setNotice("تنظیمات ذخیره شد.");
      router.refresh();
    } catch {
      setFailed(true);
      setNotice(ERROR_FA.network);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {GROUPS.map((group) => (
        <Card key={group.title}>
          <CardHeader title={group.title} description={group.description} />
          <div className="grid gap-4 p-4 sm:grid-cols-2">
            {group.fields.map((field) => (
              <Field key={field.key} label={field.label} hint={field.hint}>
                {field.type === "timezone" ? (
                  <select
                    value={draft[field.key] ?? "Asia/Kabul"}
                    onChange={(event) => setDraft((prev) => ({ ...prev, [field.key]: event.target.value }))}
                    className={`${selectClass} h-10`}
                  >
                    {TIMEZONES.map((zone) => (
                      <option key={zone} value={zone}>
                        {zone}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={field.type === "number" ? "number" : field.type === "email" ? "email" : "text"}
                    dir={field.type === "email" || field.type === "number" ? "ltr" : undefined}
                    value={draft[field.key] ?? ""}
                    onChange={(event) => setDraft((prev) => ({ ...prev, [field.key]: event.target.value }))}
                    className={`${inputClass} h-10`}
                  />
                )}
              </Field>
            ))}
          </div>
        </Card>
      ))}

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={save} disabled={busy}>
          {busy ? "در حال ذخیره…" : "ذخیره تنظیمات"}
        </Button>
        {notice && <p className={`text-[12px] ${failed ? "text-danger" : "text-ink-soft"}`}>{notice}</p>}
      </div>
    </div>
  );
}
