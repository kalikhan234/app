"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, selectClass } from "@/components/ui/kit";

const KINDS = [
  { value: "confirmation", label: "Confirmation" },
  { value: "reminder_24h", label: "24-hour reminder" },
  { value: "day_of", label: "Day-of reminder" },
  { value: "start_notice", label: "Starting soon notice" },
  { value: "certificate", label: "Certificate ready" },
  { value: "thank_you", label: "Thank you / follow-up" },
];

export function EmailComposer({ webinars }: { webinars: Array<{ id: string; title: string }> }) {
  const router = useRouter();
  const [webinarId, setWebinarId] = useState(webinars[0]?.id ?? "");
  const [kind, setKind] = useState("reminder_24h");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");

  async function queue() {
    setBusy("queue");
    setNotice("");
    try {
      const response = await fetch("/api/admin/emails/queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ webinarId, kind }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Could not queue emails");
      setNotice(
        payload.data.jobs === 0
          ? "No eligible recipients for this email type."
          : `Queued ${payload.data.jobs} email(s); ${payload.data.sent} sent, ${payload.data.failed} failed.`
      );
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not queue emails");
    } finally {
      setBusy("");
    }
  }

  async function drain() {
    setBusy("drain");
    setNotice("");
    try {
      const response = await fetch("/api/admin/emails/process", { method: "POST" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Could not process queue");
      setNotice(`Processed ${payload.data.processed} job(s): ${payload.data.sent} sent, ${payload.data.failed} failed.`);
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not process queue");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="rounded-xl border border-line bg-white p-4">
      <p className="text-sm font-semibold text-ink">Send a notification batch</p>
      <p className="mt-1 text-xs text-ink-muted">
        Emails go to each participant individually in small batches. Certificate emails only reach participants with an
        issued certificate.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_200px_auto]">
        <select value={webinarId} onChange={(event) => setWebinarId(event.target.value)} className={`${selectClass} h-9`} aria-label="Webinar">
          {webinars.map((webinar) => (
            <option key={webinar.id} value={webinar.id}>
              {webinar.title}
            </option>
          ))}
        </select>
        <select value={kind} onChange={(event) => setKind(event.target.value)} className={`${selectClass} h-9`} aria-label="Email type">
          {KINDS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <Button size="sm" variant="primary" onClick={queue} disabled={!webinarId || busy !== ""}>
            {busy === "queue" ? "Queuing…" : "Queue & send"}
          </Button>
          <Button size="sm" variant="secondary" onClick={drain} disabled={busy !== ""}>
            {busy === "drain" ? "Working…" : "Drain queue"}
          </Button>
        </div>
      </div>
      {notice && <p className="mt-2 text-xs text-ink-soft">{notice}</p>}
    </div>
  );
}

export function RetryButton({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function retry() {
    setBusy(true);
    await fetch("/api/admin/emails/retry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId }),
    });
    setBusy(false);
    router.refresh();
  }

  return (
    <button type="button" onClick={retry} disabled={busy} className="text-brand hover:underline disabled:opacity-50">
      {busy ? "Retrying…" : "Retry"}
    </button>
  );
}
