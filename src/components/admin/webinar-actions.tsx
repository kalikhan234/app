"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function WebinarActions({ id, slug, status }: { id: string; slug: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");

  async function duplicate() {
    setBusy("duplicate");
    setError("");
    try {
      const response = await fetch(`/api/admin/webinars/${id}/duplicate`, { method: "POST" });
      if (!response.ok) setError("تکثیر نشد");
      router.refresh();
    } catch {
      setError("خطای شبکه");
    } finally {
      setBusy("");
    }
  }

  async function remove() {
    setBusy("delete");
    setError("");
    try {
      const response = await fetch(`/api/admin/webinars/${id}`, { method: "DELETE" });
      if (response.ok) {
        setConfirmDelete(false);
        router.refresh();
      } else {
        setError("حذف نشد");
      }
    } catch {
      setError("خطای شبکه");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-[12px]">
      <a
        href={`/webinars/${slug}`}
        target="_blank"
        rel="noreferrer"
        className="rounded-md border border-line px-2.5 py-1.5 text-ink-soft hover:border-line-strong"
      >
        دیدن صفحه
      </a>
      <button
        onClick={duplicate}
        disabled={busy !== ""}
        className="rounded-md border border-line px-2.5 py-1.5 text-ink-soft hover:border-line-strong disabled:opacity-50"
      >
        {busy === "duplicate" ? "در حال تکثیر…" : "تکثیر"}
      </button>
      {confirmDelete ? (
        <span className="flex items-center gap-1.5">
          <button
            onClick={remove}
            disabled={busy !== ""}
            className="rounded-md bg-danger px-2.5 py-1.5 font-medium text-white disabled:opacity-50"
          >
            {busy === "delete" ? "در حال حذف…" : "تأیید حذف"}
          </button>
          <button onClick={() => setConfirmDelete(false)} className="text-ink-muted hover:text-ink">
            انصراف
          </button>
        </span>
      ) : (
        <button
          onClick={() => setConfirmDelete(true)}
          className="rounded-md border border-line px-2.5 py-1.5 text-ink-muted hover:border-danger/40 hover:text-danger"
        >
          حذف
        </button>
      )}
      {error && <span className="text-[11px] text-danger">{error}</span>}
    </div>
  );
}
