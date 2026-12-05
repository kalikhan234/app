"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, Field, inputClass, selectClass } from "@/components/ui/kit";
import { TIMEZONES } from "@/lib/form-dates";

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
        setError(json?.error?.message || "Could not save the webinar.");
        setSaving(false);
        return;
      }
      router.push(`/admin/webinars/${json.data.id}`);
      router.refresh();
    } catch {
      setError("Network error — please try again.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Card className="p-6">
        <h2 className="text-sm font-semibold text-ink">Session details</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Title" htmlFor="title">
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
          <Field label="URL slug" htmlFor="slug" hint={`/webinars/${values.slug || "your-session"}`}>
            <input
              id="slug"
              className={inputClass}
              value={values.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", slugify(e.target.value));
              }}
              required
            />
          </Field>
          <Field label="Speaker" htmlFor="speakerName">
            <input id="speakerName" className={inputClass} value={values.speakerName} onChange={(e) => set("speakerName", e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Speaker role" htmlFor="speakerTitle">
              <input id="speakerTitle" className={inputClass} value={values.speakerTitle} onChange={(e) => set("speakerTitle", e.target.value)} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Description" htmlFor="description" hint="Shown on the public webinar page.">
              <textarea id="description" rows={5} className={inputClass} value={values.description} onChange={(e) => set("description", e.target.value)} />
            </Field>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-sm font-semibold text-ink">Schedule</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Starts at" htmlFor="startsAt" hint="Wall-clock time in the session timezone.">
            <input id="startsAt" type="datetime-local" className={inputClass} value={values.startsAtLocal} onChange={(e) => set("startsAtLocal", e.target.value)} required />
          </Field>
          <Field label="Timezone" htmlFor="timezone">
            <select id="timezone" className={selectClass} value={values.timezone} onChange={(e) => set("timezone", e.target.value)}>
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Duration (minutes)" htmlFor="durationMinutes">
            <input id="durationMinutes" type="number" min={5} max={600} className={inputClass} value={values.durationMinutes} onChange={(e) => set("durationMinutes", Number(e.target.value))} />
          </Field>
          <Field label="Registration deadline" htmlFor="deadline" hint="Optional — leave empty to accept registrations until start.">
            <input id="deadline" type="datetime-local" className={inputClass} value={values.registrationDeadlineLocal} onChange={(e) => set("registrationDeadlineLocal", e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Meeting link" htmlFor="meetingUrl" hint="Included in the confirmation, reminder and start-notice emails.">
              <input id="meetingUrl" className={inputClass} value={values.meetingUrl} onChange={(e) => set("meetingUrl", e.target.value)} placeholder="https://zoom.us/j/…" />
            </Field>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-sm font-semibold text-ink">Certificates &amp; email timing</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Certificate template" htmlFor="templateId" hint="Falls back to the default template.">
            <select id="templateId" className={selectClass} value={values.templateId} onChange={(e) => set("templateId", e.target.value)}>
              <option value="">Use default template</option>
              {templates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name}
                  {template.isDefault ? " (default)" : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Minimum attendance (minutes)" htmlFor="minAttendance">
            <input id="minAttendance" type="number" min={0} max={600} className={inputClass} value={values.minAttendanceMinutes} onChange={(e) => set("minAttendanceMinutes", Number(e.target.value))} />
          </Field>
          <Field label="Day-of email hour" htmlFor="dayOfHour" hint="Local hour in the session timezone.">
            <input id="dayOfHour" type="number" min={0} max={23} className={inputClass} value={values.dayOfSendHour} onChange={(e) => set("dayOfSendHour", Number(e.target.value))} />
          </Field>
          <Field label="Start notice (minutes before)" htmlFor="startNotice">
            <input id="startNotice" type="number" min={1} max={240} className={inputClass} value={values.startNoticeMinutes} onChange={(e) => set("startNoticeMinutes", Number(e.target.value))} />
          </Field>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="text-sm font-semibold text-ink">Visibility</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {["draft", "published", "completed", "archived"].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => set("status", status)}
              className={`rounded-lg border px-3.5 py-2 text-sm capitalize transition ${
                values.status === status ? "border-brand bg-brand-soft font-medium text-brand" : "border-line bg-white text-ink-soft hover:border-line-strong"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-muted">
          Published sessions accept registrations and appear on the public site. Drafts stay hidden.
        </p>
      </Card>

      {error && <p className="rounded-lg border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : values.id ? "Save changes" : "Create webinar"}
        </Button>
        <button type="button" onClick={() => router.back()} className="text-sm text-ink-muted hover:text-ink">
          Cancel
        </button>
      </div>
    </form>
  );
}
