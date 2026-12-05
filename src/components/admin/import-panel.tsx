"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Field, selectClass, textareaClass } from "@/components/ui/kit";

export function ImportPanel({ webinars }: { webinars: Array<{ id: string; title: string }> }) {
  const router = useRouter();
  const [webinarId, setWebinarId] = useState(webinars[0]?.id ?? "");
  const [csv, setCsv] = useState("");
  const [sendConfirmation, setSendConfirmation] = useState(true);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");

  async function submit() {
    setBusy(true);
    setResult("");
    try {
      const response = await fetch("/api/admin/registrations/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ webinarId, csv, sendConfirmation }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Import failed");
      const { created, skipped, invalidCount, emailsQueued } = payload.data;
      setResult(
        `Imported ${created}, skipped ${skipped} duplicate${skipped === 1 ? "" : "s"}, ${invalidCount} invalid row${invalidCount === 1 ? "" : "s"}. ${emailsQueued} confirmation email(s) queued.`
      );
      setCsv("");
      router.refresh();
    } catch (error) {
      setResult(error instanceof Error ? error.message : "Import failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="p-4">
      <p className="text-sm font-semibold text-ink">Import participants</p>
      <p className="mt-1 text-xs text-ink-muted">
        Paste CSV rows as <code className="rounded bg-tint px-1">firstName,lastName,email</code>. A header row is detected
        automatically and duplicates are skipped.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
        <Field label="Webinar">
          <select value={webinarId} onChange={(event) => setWebinarId(event.target.value)} className={selectClass}>
            {webinars.map((webinar) => (
              <option key={webinar.id} value={webinar.id}>
                {webinar.title}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <textarea
        value={csv}
        onChange={(event) => setCsv(event.target.value)}
        rows={5}
        placeholder={"firstName,lastName,email\nAmara,Okafor,amara@example.com"}
        className={`${textareaClass} mt-3 font-mono text-xs`}
      />
      <label className="mt-2 flex items-center gap-2 text-xs text-ink-soft">
        <input type="checkbox" checked={sendConfirmation} onChange={(event) => setSendConfirmation(event.target.checked)} />
        Send confirmation emails to imported participants
      </label>
      <div className="mt-3 flex items-center gap-2">
        <Button size="sm" variant="primary" onClick={submit} disabled={busy || !csv.trim() || !webinarId}>
          {busy ? "Importing…" : "Import"}
        </Button>
        {result && <p className="text-xs text-ink-soft">{result}</p>}
      </div>
    </Card>
  );
}
