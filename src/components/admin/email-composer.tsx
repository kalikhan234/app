"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, selectClass } from "@/components/ui/kit";
import { EMAIL_KIND, ERROR_FA, faNum } from "@/lib/fa";

export function EmailComposer({ webinars }: { webinars: Array<{ id: string; title: string }> }) {
  const router = useRouter();
  const [webinarId, setWebinarId] = useState(webinars[0]?.id ?? "");
  const [kind, setKind] = useState("reminder_24h");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);

  async function queue() {
    setBusy("queue");
    setNotice("");
    setFailed(false);
    try {
      const response = await fetch("/api/admin/emails/queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ webinarId, kind }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? ERROR_FA.generic);
      setNotice(
        payload.data.jobs === 0
          ? "برای این نوع ایمیل گیرنده واجد شرایط وجود ندارد."
          : `${faNum(payload.data.jobs)} ایمیل در صف قرار گرفت؛ ${faNum(payload.data.sent)} ارسال شد و ${faNum(payload.data.failed)} ناموفق بود.`
      );
      router.refresh();
    } catch {
      setFailed(true);
      setNotice(ERROR_FA.network);
    } finally {
      setBusy("");
    }
  }

  async function drain() {
    setBusy("drain");
    setNotice("");
    setFailed(false);
    try {
      const response = await fetch("/api/admin/emails/process", { method: "POST" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? ERROR_FA.generic);
      setNotice(
        `${faNum(payload.data.processed)} ایمیل پردازش شد؛ ${faNum(payload.data.sent)} ارسال و ${faNum(payload.data.failed)} ناموفق.`
      );
      router.refresh();
    } catch {
      setFailed(true);
      setNotice(ERROR_FA.network);
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="text-[13.5px] font-semibold text-ink">ارسال گروهی اطلاعیه</p>
      <p className="mt-1 text-[12px] leading-[1.85] text-ink-muted">
        ایمیل‌ها به‌صورت جداگانه و در بسته‌های کوچک برای هر شرکت‌کننده ارسال می‌شوند. ایمیل گواهی‌نامه فقط برای کسانی
        ارسال می‌شود که گواهی‌نامه‌شان ساخته شده است.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_200px_auto]">
        <select
          value={webinarId}
          onChange={(event) => setWebinarId(event.target.value)}
          className={`${selectClass} h-9`}
          aria-label="وبینار"
        >
          {webinars.map((webinar) => (
            <option key={webinar.id} value={webinar.id}>
              {webinar.title}
            </option>
          ))}
        </select>
        <select
          value={kind}
          onChange={(event) => setKind(event.target.value)}
          className={`${selectClass} h-9`}
          aria-label="نوع ایمیل"
        >
          {Object.entries(EMAIL_KIND).map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="primary" onClick={queue} disabled={!webinarId || busy !== ""}>
            {busy === "queue" ? "در حال صف‌بندی…" : "صف‌بندی و ارسال"}
          </Button>
          <Button size="sm" variant="secondary" onClick={drain} disabled={busy !== ""}>
            {busy === "drain" ? "در حال پردازش…" : "پردازش صف"}
          </Button>
        </div>
      </div>
      {notice && <p className={`mt-2 text-[12px] ${failed ? "text-danger" : "text-ink-soft"}`}>{notice}</p>}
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
    <button
      type="button"
      onClick={retry}
      disabled={busy}
      className="text-brand hover:underline disabled:opacity-50"
    >
      {busy ? "در حال تلاش دوباره…" : "تلاش دوباره"}
    </button>
  );
}
