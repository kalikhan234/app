"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/kit";

export function TemplateUpload() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [makeDefault, setMakeDefault] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function upload() {
    const file = inputRef.current?.files?.[0];
    if (!file) {
      setNotice("Choose a PNG, JPEG or PDF file first.");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("name", name || file.name.replace(/\.[^.]+$/, ""));
      form.append("isDefault", String(makeDefault));
      const response = await fetch("/api/admin/templates", { method: "POST", body: form });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Upload failed");
      setNotice("Template uploaded. Position the fields below.");
      router.push(`/admin/templates?templateId=${payload.data.id}`);
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-line bg-white p-4">
      <p className="text-sm font-semibold text-ink">Upload artwork</p>
      <p className="mt-1 text-xs text-ink-muted">
        Upload the certificate background without type. Names, dates and IDs are drawn by the PDF engine at issue time.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,application/pdf"
          className="text-xs text-ink-soft file:mr-2 file:rounded-md file:border file:border-line file:bg-white file:px-2.5 file:py-1.5 file:text-xs"
        />
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Template name"
          className="h-9 w-48 rounded-lg border border-line px-3 text-sm"
        />
        <label className="flex items-center gap-1.5 text-xs text-ink-soft">
          <input type="checkbox" checked={makeDefault} onChange={(event) => setMakeDefault(event.target.checked)} />
          Set as default
        </label>
        <Button size="sm" variant="primary" onClick={upload} disabled={busy}>
          {busy ? "Uploading…" : "Upload"}
        </Button>
      </div>
      {notice && <p className="mt-2 text-xs text-ink-soft">{notice}</p>}
    </div>
  );
}
