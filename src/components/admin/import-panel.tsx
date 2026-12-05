"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Field, selectClass, textareaClass } from "@/components/ui/kit";
import { ERROR_FA, faNum } from "@/lib/fa";

export function ImportPanel({ webinars }: { webinars: Array<{ id: string; title: string }> }) {
  const router = useRouter();
  const [webinarId, setWebinarId] = useState(webinars[0]?.id ?? "");
  const [csv, setCsv] = useState("");
  const [sendConfirmation, setSendConfirmation] = useState(true);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [failed, setFailed] = useState(false);

  async function submit() {
    setBusy(true);
    setResult("");
    setFailed(false);
    try {
      const response = await fetch("/api/admin/registrations/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ webinarId, csv, sendConfirmation }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? ERROR_FA.generic);
      const { created, skipped, invalidCount, emailsQueued } = payload.data;
      setResult(
        `${faNum(created)} نفر افزوده شد، ${faNum(skipped)} رکورد تکراری نادیده گرفته شد و ${faNum(
          invalidCount
        )} سطر نادرست بود. ${faNum(emailsQueued)} ایمیل تأیید در صف قرار گرفت.`
      );
      setCsv("");
      router.refresh();
    } catch {
      setFailed(true);
      setResult(ERROR_FA.network);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="p-4">
      <p className="text-[13.5px] font-semibold text-ink">افزودن گروهی شرکت‌کنندگان (CSV)</p>
      <p className="mt-1 text-[12px] leading-[1.85] text-ink-muted">
        سطرهای CSV را به شکل{" "}
        <code dir="ltr" className="rounded bg-tint px-1">
          firstName,lastName,email
        </code>{" "}
        وارد کنید. سطر عنوان به‌صورت خودکار تشخیص داده می‌شود و رکوردهای تکراری نادیده گرفته می‌شوند.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
        <Field label="وبینار">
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
        dir="ltr"
        placeholder={"firstName,lastName,email\nAhmad,Zahir,ahmad@example.com"}
        className={`${textareaClass} mt-3 font-mono text-[12px]`}
      />
      <label className="mt-2 flex items-center gap-2 text-[12px] text-ink-soft">
        <input
          type="checkbox"
          checked={sendConfirmation}
          onChange={(event) => setSendConfirmation(event.target.checked)}
        />
        ارسال ایمیل تأیید برای افراد افزوده‌شده
      </label>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="primary" onClick={submit} disabled={busy || !csv.trim() || !webinarId}>
          {busy ? "در حال افزودن…" : "افزودن"}
        </Button>
        {result && <p className={`text-[12px] ${failed ? "text-danger" : "text-ink-soft"}`}>{result}</p>}
      </div>
    </Card>
  );
}
