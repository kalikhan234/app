"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, Field, inputClass, selectClass, textareaClass } from "@/components/ui/kit";
import { TIMEZONES } from "@/lib/form-dates";
import { ERROR_FA, WEBINAR_STATUS } from "@/lib/fa";

export type WebinarFormValues = {
  id?: string;
  title: string;
  slug: string;
  description: string;
  speakerName: string;
  speakerTitle: string;
  startsAtLocal: string;
  durationMinutes: number;
  timezone: string;
  meetingUrl: string;
  registrationDeadlineLocal: string;
  status: string;
  templateId: string;
  dayOfSendHour: number;
  startNoticeMinutes: number;
  minAttendanceMinutes: number;
};

const STATUS_ORDER = ["draft", "published", "completed", "archived"];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export function WebinarForm({
  initial,
  templates,
}: {
  initial: WebinarFormValues;
  templates: Array<{ id: string; name: string; isDefault: boolean }>;
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function set<K extends keyof WebinarFormValues>(key: K, value: WebinarFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const payload = {
      title: values.title,
      slug: values.slug,
      description: values.description,
      speakerName: values.speakerName,
      speakerTitle: values.speakerTitle,
      startsAt: values.startsAtLocal,
      durationMinutes: Number(values.durationMinutes),
      timezone: values.timezone,
      meetingUrl: values.meetingUrl,
      registrationDeadline: values.registrationDeadlineLocal || null,
      status: values.status,
      templateId: values.templateId || null,
      dayOfSendHour: Number(values.dayOfSendHour),
      startNoticeMinutes: Number(values.startNoticeMinutes),
      minAttendanceMinutes: Number(values.minAttendanceMinutes),
    };
    try {
      const response = await fetch(values.id ? `/api/admin/webinars/${values.id}` : "/api/admin/webinars", {
        method: values.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await response.json();
      if (!response.ok || !json.ok) {
        setError(json?.error?.message || ERROR_FA.generic);
        setSaving(false);
        return;
      }
      router.push(`/admin/webinars/${json.data.id}`);
      router.refresh();
    } catch {
      setError(ERROR_FA.network);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Card className="p-5 sm:p-6">
        <h2 className="text-[14px] font-semibold text-ink">مشخصات وبینار</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="عنوان وبینار" htmlFor="title">
              <input
                id="title"
                className={inputClass}
                value={values.title}
                onChange={(e) => {
                  set("title", e.target.value);
                  if (!slugTouched) set("slug", slugify(e.target.value));
                }}
                required
                maxLength={160}
              />
            </Field>
          </div>
          <Field label="نشانی صفحه" htmlFor="slug" hint={`/webinars/${values.slug || "session"}`}>
            <input
              id="slug"
              dir="ltr"
              className={inputClass}
              value={values.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", slugify(e.target.value));
              }}
              required
            />
          </Field>
          <Field label="سخنران" htmlFor="speakerName">
            <input
              id="speakerName"
              className={inputClass}
              value={values.speakerName}
              onChange={(e) => set("speakerName", e.target.value)}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="سمت یا تخصص سخنران" htmlFor="speakerTitle">
              <input
                id="speakerTitle"
                className={inputClass}
                value={values.speakerTitle}
                onChange={(e) => set("speakerTitle", e.target.value)}
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="توضیحات" htmlFor="description" hint="در صفحه عمومی وبینار نمایش داده می‌شود.">
              <textarea
                id="description"
                rows={5}
                className={textareaClass}
                value={values.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </Field>
          </div>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="text-[14px] font-semibold text-ink">زمان‌بندی</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="زمان آغاز" htmlFor="startsAt" hint="به وقت محلی منطقه زمانی انتخاب‌شده.">
            <input
              id="startsAt"
              type="datetime-local"
              dir="ltr"
              className={inputClass}
              value={values.startsAtLocal}
              onChange={(e) => set("startsAtLocal", e.target.value)}
              required
            />
          </Field>
          <Field label="منطقه زمانی" htmlFor="timezone">
            <select
              id="timezone"
              className={selectClass}
              value={values.timezone}
              onChange={(e) => set("timezone", e.target.value)}
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </Field>
          <Field label="مدت (دقیقه)" htmlFor="durationMinutes">
            <input
              id="durationMinutes"
              type="number"
              min={5}
              max={600}
              dir="ltr"
              className={inputClass}
              value={values.durationMinutes}
              onChange={(e) => set("durationMinutes", Number(e.target.value))}
            />
          </Field>
          <Field label="مهلت ثبت‌نام" htmlFor="deadline" hint="اختیاری — اگر خالی بماند تا آغاز وبینار باز است.">
            <input
              id="deadline"
              type="datetime-local"
              dir="ltr"
              className={inputClass}
              value={values.registrationDeadlineLocal}
              onChange={(e) => set("registrationDeadlineLocal", e.target.value)}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field
              label="لینک جلسه"
              htmlFor="meetingUrl"
              hint="در ایمیل تأیید، یادآوری و اعلان آغاز فرستاده می‌شود."
            >
              <input
                id="meetingUrl"
                dir="ltr"
                className={inputClass}
                value={values.meetingUrl}
                onChange={(e) => set("meetingUrl", e.target.value)}
                placeholder="https://zoom.us/j/…"
              />
            </Field>
          </div>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="text-[14px] font-semibold text-ink">گواهی‌نامه و زمان ایمیل</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="قالب گواهی‌نامه" htmlFor="templateId" hint="اگر خالی بماند، قالب پیش‌فرض استفاده می‌شود.">
            <select
              id="templateId"
              className={selectClass}
              value={values.templateId}
              onChange={(e) => set("templateId", e.target.value)}
            >
              <option value="">قالب پیش‌فرض</option>
              {templates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name}
                  {template.isDefault ? " (پیش‌فرض)" : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field label="حداقل حضور (دقیقه)" htmlFor="minAttendance">
            <input
              id="minAttendance"
              type="number"
              min={0}
              max={600}
              dir="ltr"
              className={inputClass}
              value={values.minAttendanceMinutes}
              onChange={(e) => set("minAttendanceMinutes", Number(e.target.value))}
            />
          </Field>
          <Field label="ساعت ارسال ایمیل روز وبینار" htmlFor="dayOfHour" hint="به وقت محلی منطقه زمانی وبینار.">
            <input
              id="dayOfHour"
              type="number"
              min={0}
              max={23}
              dir="ltr"
              className={inputClass}
              value={values.dayOfSendHour}
              onChange={(e) => set("dayOfSendHour", Number(e.target.value))}
            />
          </Field>
          <Field label="اعلان آغاز (چند دقیقه پیش)" htmlFor="startNotice">
            <input
              id="startNotice"
              type="number"
              min={1}
              max={240}
              dir="ltr"
              className={inputClass}
              value={values.startNoticeMinutes}
              onChange={(e) => set("startNoticeMinutes", Number(e.target.value))}
            />
          </Field>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="text-[14px] font-semibold text-ink">وضعیت انتشار</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {STATUS_ORDER.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => set("status", status)}
              className={`rounded-lg border px-3.5 py-2 text-[13px] transition-colors ${
                values.status === status
                  ? "border-brand bg-brand-soft font-medium text-brand"
                  : "border-line bg-surface text-ink-soft hover:border-line-strong"
              }`}
            >
              {WEBINAR_STATUS[status] ?? status}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[12px] leading-[1.9] text-ink-muted">
          وبینار منتشرشده ثبت‌نام می‌گیرد و در سایت عمومی دیده می‌شود. پیش‌نویس پنهان می‌ماند.
        </p>
      </Card>

      {error && (
        <p className="rounded-lg border border-danger/25 bg-danger-soft px-4 py-3 text-[13px] text-danger">{error}</p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? "در حال ذخیره…" : values.id ? "ذخیره تغییرات" : "ساخت وبینار"}
        </Button>
        <button type="button" onClick={() => router.back()} className="text-[13px] text-ink-muted hover:text-ink">
          بازگشت
        </button>
      </div>
    </form>
  );
}
