"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardHeader, Field, inputClass, selectClass } from "@/components/ui/kit";
import { TIMEZONES } from "@/lib/form-dates";

type Group = {
  title: string;
  description: string;
  fields: Array<{ key: string; label: string; type?: "text" | "email" | "number" | "timezone"; hint?: string }>;
};

const GROUPS: Group[] = [
  {
    title: "Brand",
    description: "Used across the public site, emails and certificates.",
    fields: [
      { key: "site_name", label: "Site name" },
      { key: "tagline", label: "Tagline" },
    ],
  },
  {
    title: "Sending identity",
    description: "How notification emails appear to participants.",
    fields: [
      { key: "sender_name", label: "Sender name" },
      { key: "sender_email", label: "Sender email", type: "email" },
      { key: "reply_to", label: "Reply-to address", type: "email" },
      { key: "support_email", label: "Support email", type: "email" },
    ],
  },
  {
    title: "Webinar defaults",
    description: "Applied to newly created webinars.",
    fields: [
      { key: "default_timezone", label: "Default timezone", type: "timezone" },
      { key: "min_attendance_minutes", label: "Minimum attendance (minutes)", type: "number" },
    ],
  },
  {
    title: "Automation",
    description: "Controls the reminder schedule and batch delivery.",
    fields: [
      { key: "reminder_24h_hours_before", label: "24h reminder lead time (hours)", type: "number" },
      { key: "start_notice_minutes_before", label: "Starting-soon notice (minutes)", type: "number" },
      { key: "max_batch_size", label: "Emails per batch", type: "number", hint: "Batch sizes above 10 are sent across multiple scheduler ticks." },
    ],
  },
  {
    title: "Legal",
    description: "Shown on the privacy and terms pages.",
    fields: [
      { key: "privacy_last_updated", label: "Privacy last updated" },
      { key: "terms_last_updated", label: "Terms last updated" },
    ],
  },
];

export function SettingsForm({ settings }: { settings: Record<string, string> }) {
  const router = useRouter();
  const [draft, setDraft] = useState(settings);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function save() {
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Could not save settings");
      setNotice(`Saved ${payload.data.updated} setting(s).`);
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save settings");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {GROUPS.map((group) => (
        <Card key={group.title}>
          <CardHeader title={group.title} subtitle={group.description} />
          <div className="grid gap-4 p-4 sm:grid-cols-2">
            {group.fields.map((field) => (
              <Field key={field.key} label={field.label} hint={field.hint}>
                {field.type === "timezone" ? (
                  <select
                    value={draft[field.key] ?? "UTC"}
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

      <div className="flex items-center gap-3">
        <Button variant="primary" onClick={save} disabled={busy}>
          {busy ? "Saving…" : "Save settings"}
        </Button>
        {notice && <p className="text-xs text-ink-soft">{notice}</p>}
      </div>
    </div>
  );
}
