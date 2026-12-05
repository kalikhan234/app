"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, EmptyState, inputClass, statusTone } from "@/components/ui/kit";
import { CERTIFICATE_STATUS, EMAIL_STATUS, ERROR_FA, faNum } from "@/lib/fa";

export type CertificateRow = {
  certificateId: string;
  participantName: string;
  participantEmail: string;
  webinarTitle: string;
  issuedAt: string;
  status: string;
  emailStatus: string;
  downloadUrl: string;
  revokeReason: string | null;
};

const PAGE = 25;

export function CertificateTable({ rows }: { rows: CertificateRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [revoking, setRevoking] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(1);

  const needle = query.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      !needle ||
      row.certificateId.toLowerCase().includes(needle) ||
      row.participantName.toLowerCase().includes(needle) ||
      row.participantEmail.toLowerCase().includes(needle) ||
      row.webinarTitle.toLowerCase().includes(needle)
  );
  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE));
  const current = Math.min(page, pageCount);
  const pageRows = visible.slice((current - 1) * PAGE, current * PAGE);

  async function revoke(certificateId: string) {
    setBusy(true);
    setNotice("");
    setFailed(false);
    try {
      const response = await fetch(`/api/admin/certificates/${certificateId}/revoke`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? ERROR_FA.generic);
      setNotice(`گواهی‌نامه ${certificateId} باطل شد؛ در صفحه تأیید به‌عنوان نامعتبر نمایش داده می‌شود.`);
      setRevoking(null);
      setReason("");
      router.refresh();
    } catch {
      setFailed(true);
      setNotice(ERROR_FA.network);
    } finally {
      setBusy(false);
    }
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        title="هنوز گواهی‌نامه‌ای ساخته نشده"
        body="حضور شرکت‌کنندگان را در صفحه حضور و غیاب ثبت کنید و سپس گواهی‌نامه‌ها را بسازید."
      />
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder="جست‌وجوی نام، کد گواهی‌نامه یا وبینار"
          className={`${inputClass} h-9 w-full sm:w-80`}
        />
        <span className="text-[11.5px] text-ink-faint">{faNum(visible.length)} مورد</span>
      </div>
      {notice && <p className={`mt-2 text-[12px] ${failed ? "text-danger" : "text-ink-soft"}`}>{notice}</p>}

      <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full min-w-[900px] text-right text-[13px]">
          <thead className="border-b border-line bg-tint text-[11.5px] text-ink-faint">
            <tr>
              <th className="px-4 py-2.5 font-medium">کد گواهی‌نامه</th>
              <th className="px-4 py-2.5 font-medium">شرکت‌کننده</th>
              <th className="px-4 py-2.5 font-medium">وبینار</th>
              <th className="px-4 py-2.5 font-medium">تاریخ صدور</th>
              <th className="px-4 py-2.5 font-medium">وضعیت</th>
              <th className="px-4 py-2.5 font-medium">ایمیل</th>
              <th className="px-4 py-2.5 font-medium">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {pageRows.map((row) => (
              <tr key={row.certificateId} className="hover:bg-tint/50">
                <td dir="ltr" className="px-4 py-2.5 text-right font-mono text-[11.5px] text-ink">
                  {row.certificateId}
                </td>
                <td className="px-4 py-2.5">
                  <p className="font-medium text-ink">{row.participantName}</p>
                  <p dir="ltr" className="text-right text-[11px] text-ink-faint">
                    {row.participantEmail}
                  </p>
                </td>
                <td className="px-4 py-2.5 text-[12px] text-ink-soft">{row.webinarTitle}</td>
                <td className="px-4 py-2.5 text-[11px] text-ink-faint">{row.issuedAt}</td>
                <td className="px-4 py-2.5">
                  <Badge tone={statusTone(row.status)}>
                    {CERTIFICATE_STATUS[row.status] ?? row.status}
                  </Badge>
                </td>
                <td className="px-4 py-2.5">
                  <Badge tone={statusTone(row.emailStatus)}>
                    {EMAIL_STATUS[row.emailStatus] ?? row.emailStatus}
                  </Badge>
                </td>
                <td className="px-4 py-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-[12px]">
                    <a href={row.downloadUrl} className="text-brand hover:underline">
                      دانلود PDF
                    </a>
                    <a href={`/verify/${row.certificateId}`} className="text-brand hover:underline">
                      تأیید
                    </a>
                    {row.status !== "revoked" && (
                      <button
                        type="button"
                        onClick={() => setRevoking(revoking === row.certificateId ? null : row.certificateId)}
                        className="text-danger hover:underline"
                      >
                        باطل کردن
                      </button>
                    )}
                  </div>
                  {revoking === row.certificateId && (
                    <div className="mt-2 flex flex-col gap-1.5">
                      <input
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        placeholder="دلیل باطل کردن"
                        className={`${inputClass} h-8 w-56 text-[12px]`}
                      />
                      <div className="flex gap-1.5">
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={busy || reason.trim().length < 4}
                          onClick={() => revoke(row.certificateId)}
                        >
                          تأیید باطل کردن
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setRevoking(null)}>
                          انصراف
                        </Button>
                      </div>
                    </div>
                  )}
                  {row.revokeReason && (
                    <p className="mt-1 text-[11px] text-ink-faint">دلیل باطل شدن: {row.revokeReason}</p>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pageCount > 1 && (
        <div className="mt-3 flex items-center justify-between text-[12px] text-ink-soft">
          <span>
            صفحه {faNum(current)} از {faNum(pageCount)}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
              className="rounded-md border border-line px-2.5 py-1 disabled:opacity-40"
            >
              قبلی
            </button>
            <button
              type="button"
              disabled={current === pageCount}
              onClick={() => setPage(current + 1)}
              className="rounded-md border border-line px-2.5 py-1 disabled:opacity-40"
            >
              بعدی
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
