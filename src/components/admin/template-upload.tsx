"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/kit";
import { ERROR_FA } from "@/lib/fa";

export function TemplateUpload() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [makeDefault, setMakeDefault] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);

  async function upload() {
    const file = inputRef.current?.files?.[0];
    if (!file) {
      setFailed(true);
      setNotice("ابتدا یک فایل PNG، JPEG یا PDF انتخاب کنید.");
      return;
    }
    setBusy(true);
    setNotice("");
    setFailed(false);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("name", name || file.name.replace(/\.[^.]+$/, ""));
      form.append("isDefault", String(makeDefault));
      const response = await fetch("/api/admin/templates", { method: "POST", body: form });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? ERROR_FA.generic);
      setNotice("طرح بارگذاری شد. جایگاه نام را در پایین تنظیم کنید.");
      router.push(`/admin/templates?templateId=${payload.data.id}`);
      router.refresh();
    } catch {
      setFailed(true);
      setNotice(ERROR_FA.network);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="text-[13.5px] font-semibold text-ink">بارگذاری طرح گواهی‌نامه</p>
      <p className="mt-1 text-[12px] leading-[1.85] text-ink-muted">
        طرح اصلی گواهی‌نامه FREVO را بدون تغییر بارگذاری کنید. فقط نام و تخلص شرکت‌کننده در جایگاه تعیین‌شده روی
        همان طرح نوشته می‌شود و سایر بخش‌های طرح دست‌نخورده می‌مانند.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,application/pdf"
          className="text-[12px] text-ink-soft file:me-2 file:rounded-md file:border file:border-line file:bg-surface file:px-2.5 file:py-1.5 file:text-[12px]"
        />
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="نام طرح"
          className="h-9 w-44 rounded-lg border border-line px-3 text-[13px]"
        />
        <label className="flex items-center gap-1.5 text-[12px] text-ink-soft">
          <input type="checkbox" checked={makeDefault} onChange={(event) => setMakeDefault(event.target.checked)} />
          تعیین به‌عنوان طرح پیش‌فرض
        </label>
        <Button size="sm" variant="primary" onClick={upload} disabled={busy}>
          {busy ? "در حال بارگذاری…" : "بارگذاری"}
        </Button>
      </div>
      {notice && <p className={`mt-2 text-[12px] ${failed ? "text-danger" : "text-ink-soft"}`}>{notice}</p>}
    </div>
  );
}
