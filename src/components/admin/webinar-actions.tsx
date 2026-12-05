"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function WebinarActions({ id, slug, status }: { id: string; slug: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function duplicate() {
    setBusy("duplicate");
    await fetch(`/api/admin/webinars/${id}/duplicate`, { method: "POST" });
    setBusy("");
    router.refresh();
  }

  async function remove() {
    setBusy("delete");
    const response = await fetch(`/api/admin/webinars/${id}`, { method: "DELETE" });
    setBusy("");
    if (response.ok) router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <a href={`/webinars/${slug}`} target="_blank" rel="noreferrer" className="rounded-md border border-line px-2.5 py-1.5 text-ink-soft hover:border-line-strong">
        View
      </a>
      <button onClick={duplicate} disabled={busy !== ""} className="rounded-md border border-line px-2.5 py-1.5 text-ink-soft hover:border-line-strong disabled:opacity-50">
        {busy === "duplicate" ? "Copying…" : "Duplicate"}
      </button>
      {confirmDelete ? (
        <span className="flex items-center gap-1.5">
          <button onClick={remove} disabled={busy !== ""} className="rounded-md bg-danger px-2.5 py-1.5 font-medium text-white disabled:opacity-50">
            {busy === "delete" ? "Deleting…" : "Confirm"}
          </button>
          <button onClick={() => setConfirmDelete(false)} className="text-ink-muted hover:text-ink">
            Cancel
          </button>
        </span>
      ) : (
        <button onClick={() => setConfirmDelete(true)} className="rounded-md border border-line px-2.5 py-1.5 text-ink-muted hover:border-danger/40 hover:text-danger">
          Delete
        </button>
      )}
      {status === "draft" && <span className="text-[11px] text-ink-faint">Not public</span>}
    </div>
  );
}
