"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, EmptyState, statusTone, inputClass, selectClass } from "@/components/ui/kit";
import { ATTENDANCE_STATUS, ERROR_FA, REGISTRATION_STATUS, faNum } from "@/lib/fa";

export type RegistrationRow = {
  id: string;
  code: string;
  firstName: string;
  lastName: string;
  email: string;
  status: string;
  approvalStatus: string;
  attendanceStatus: string;
  minutesAttended: number | null;
  createdAt: string;
  webinarId: string;
  webinarTitle: string;
  certificateId: string | null;
};

type Props = { rows: RegistrationRow[]; mode: "registrations" | "participants" };

const PAGE = 25;

export function RegistrationTable({ rows, mode }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState(1);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesQuery =
        !needle ||
        `${row.firstName} ${row.lastName}`.toLowerCase().includes(needle) ||
        row.email.toLowerCase().includes(needle) ||
        row.code.toLowerCase().includes(needle);
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "approved" && row.approvalStatus === "approved") ||
        (statusFilter === "pending" && row.approvalStatus === "pending") ||
        (statusFilter === "attended" && row.attendanceStatus === "attended") ||
        (statusFilter === "not-attended" && row.attendanceStatus !== "attended") ||
        row.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [rows, query, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE));
  const current = Math.min(page, pageCount);
  const pageRows = visible.slice((current - 1) * PAGE, current * PAGE);

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id]));
  }

  async function apply(updates: Array<Record<string, unknown>>) {
    if (updates.length === 0) return;
    setBusy(true);
    setNotice("");
    setFailed(false);
    try {
      const response = await fetch("/api/admin/registrations/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updates }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? ERROR_FA.generic);
      setNotice(`${faNum(payload.data.updated)} رکورد ذخیره شد.`);
      setSelected([]);
      router.refresh();
    } catch {
      setFailed(true);
      setNotice(ERROR_FA.network);
    } finally {
      setBusy(false);
    }
  }

  async function resend(ids: string[]) {
    if (ids.length === 0) return;
    setBusy(true);
    setNotice("");
    setFailed(false);
    try {
      const response = await fetch("/api/admin/emails/queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "confirmation", registrationIds: ids }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? ERROR_FA.generic);
      setNotice(`${faNum(payload.data.jobs)} ایمیل تأیید در صف قرار گرفت.`);
      setSelected([]);
      router.refresh();
    } catch {
      setFailed(true);
      setNotice(ERROR_FA.network);
    } finally {
      setBusy(false);
    }
  }

  const allVisibleSelected = pageRows.length > 0 && pageRows.every((row) => selected.includes(row.id));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder="جست‌وجوی نام، ایمیل یا کد"
          className={`${inputClass} h-9 w-full sm:w-64`}
        />
        <select
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value);
            setPage(1);
          }}
          className={`${selectClass} h-9 w-full sm:w-48`}
        >
          <option value="all">همه رکوردها</option>
          <option value="pending">در انتظار تأیید</option>
          <option value="approved">تأییدشده</option>
          <option value="attended">حاضر</option>
          <option value="not-attended">حضور ثبت‌نشده</option>
          <option value="waitlisted">لیست انتظار</option>
          <option value="cancelled">لغوشده</option>
        </select>
        <span className="text-[11.5px] text-ink-faint">{faNum(visible.length)} مورد</span>
      </div>

      {selected.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-brand/30 bg-brand-soft px-3 py-2 text-[12px]">
          <span className="font-medium text-brand">{faNum(selected.length)} انتخاب‌شده</span>
          {mode === "registrations" && (
            <>
              <Button
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() =>
                  apply(selected.map((id) => ({ registrationId: id, approval: "approved", status: "confirmed" })))
                }
              >
                تأیید
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() => apply(selected.map((id) => ({ registrationId: id, approval: "rejected" })))}
              >
                رد
              </Button>
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => resend(selected)}>
                ارسال دوباره ایمیل تأیید
              </Button>
            </>
          )}
          {mode === "participants" && (
            <Button
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => apply(selected.map((id) => ({ registrationId: id, attendance: "attended" })))}
            >
              ثبت به‌عنوان حاضر
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => apply(selected.map((id) => ({ registrationId: id, status: "cancelled" })))}
          >
            لغو ثبت‌نام
          </Button>
        </div>
      )}

      {notice && (
        <p className={`mt-2 text-[12px] ${failed ? "text-danger" : "text-ink-soft"}`}>{notice}</p>
      )}

      {visible.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="رکوردی یافت نشد" body="جست‌وجو یا فیلتر را تغییر دهید." />
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full min-w-[860px] text-right text-[13px]">
            <thead className="border-b border-line bg-tint text-[11.5px] text-ink-faint">
              <tr>
                <th className="w-10 px-3 py-2.5">
                  <input
                    type="checkbox"
                    aria-label="انتخاب همه"
                    checked={allVisibleSelected}
                    onChange={() => setSelected(allVisibleSelected ? [] : pageRows.map((row) => row.id))}
                  />
                </th>
                <th className="px-3 py-2.5 font-medium">شرکت‌کننده</th>
                {mode === "registrations" && <th className="px-3 py-2.5 font-medium">وبینار</th>}
                <th className="px-3 py-2.5 font-medium">وضعیت</th>
                <th className="px-3 py-2.5 font-medium">حضور</th>
                <th className="px-3 py-2.5 font-medium">گواهی‌نامه</th>
                <th className="px-3 py-2.5 font-medium">ثبت‌نام</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {pageRows.map((row) => (
                <tr key={row.id} className="hover:bg-tint/50">
                  <td className="px-3 py-2.5">
                    <input
                      type="checkbox"
                      aria-label={`انتخاب ${row.firstName} ${row.lastName}`}
                      checked={selected.includes(row.id)}
                      onChange={() => toggle(row.id)}
                    />
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="font-medium text-ink">
                      {row.firstName} {row.lastName}
                    </p>
                    <p dir="ltr" className="text-right text-[11px] text-ink-faint">
                      {row.email} · {row.code}
                    </p>
                  </td>
                  {mode === "registrations" && (
                    <td className="px-3 py-2.5 text-[12px] text-ink-soft">{row.webinarTitle}</td>
                  )}
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap gap-1">
                      <Badge tone={statusTone(row.status)}>{REGISTRATION_STATUS[row.status] ?? row.status}</Badge>
                      {row.approvalStatus !== "approved" && (
                        <Badge tone={statusTone(row.approvalStatus)}>
                          {REGISTRATION_STATUS[row.approvalStatus] ?? row.approvalStatus}
                        </Badge>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-[12px] text-ink-soft">
                    {row.attendanceStatus === "attended" ? (
                      <span className="text-success">
                        حاضر{row.minutesAttended ? ` · ${faNum(row.minutesAttended)} دقیقه` : ""}
                      </span>
                    ) : (
                      (ATTENDANCE_STATUS[row.attendanceStatus] ?? row.attendanceStatus)
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-[12px]">
                    {row.certificateId ? (
                      <a href={`/verify/${row.certificateId}`} dir="ltr" className="text-brand hover:underline">
                        {row.certificateId}
                      </a>
                    ) : (
                      <span className="text-ink-faint">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-[11px] text-ink-faint">{row.createdAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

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
