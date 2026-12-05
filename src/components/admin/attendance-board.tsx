"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, EmptyState, inputClass, selectClass, statusTone } from "@/components/ui/kit";
import { ATTENDANCE_STATUS, ERROR_FA, REGISTRATION_STATUS, faNum } from "@/lib/fa";

export type AttendanceRow = {
  id: string;
  code: string;
  name: string;
  email: string;
  status: string;
  approvalStatus: string;
  attendanceStatus: string;
  minutesAttended: number | null;
  eligible: boolean;
  reasons: string[];
  certificateId: string | null;
};

type Draft = { attendance: string; minutes: string };

export function AttendanceBoard({
  rows,
  webinarId,
  minMinutes,
}: {
  rows: AttendanceRow[];
  webinarId: string;
  minMinutes: number;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<Record<string, Draft>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);

  const current = (row: AttendanceRow): Draft =>
    draft[row.id] ?? {
      attendance: row.attendanceStatus,
      minutes: row.minutesAttended === null ? "" : String(row.minutesAttended),
    };

  function set(row: AttendanceRow, patch: Partial<Draft>) {
    setDraft((prev) => ({ ...prev, [row.id]: { ...current(row), ...patch } }));
  }

  const dirty = useMemo(
    () =>
      rows.filter((row) => {
        const value = draft[row.id];
        if (!value) return false;
        const baseMinutes = row.minutesAttended === null ? "" : String(row.minutesAttended);
        return value.attendance !== row.attendanceStatus || value.minutes !== baseMinutes;
      }),
    [rows, draft]
  );

  const attendedCount = rows.filter((row) => current(row).attendance === "attended").length;
  const eligibleCount = rows.filter((row) => row.eligible).length;

  async function save() {
    setBusy(true);
    setNotice("");
    setFailed(false);
    try {
      const updates = dirty.map((row) => {
        const value = current(row);
        return {
          registrationId: row.id,
          attendance: value.attendance,
          minutes: value.minutes === "" ? null : Number(value.minutes),
        };
      });
      const response = await fetch("/api/admin/registrations/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updates }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? ERROR_FA.generic);
      setNotice(`حضور ${faNum(payload.data.updated)} شرکت‌کننده ذخیره شد.`);
      setDraft({});
      router.refresh();
    } catch {
      setFailed(true);
      setNotice(ERROR_FA.network);
    } finally {
      setBusy(false);
    }
  }

  function markAllPresent() {
    setDraft((prev) => {
      const next = { ...prev };
      for (const row of rows) {
        if (row.status === "cancelled") continue;
        next[row.id] = {
          attendance: "attended",
          minutes: String(Math.max(minMinutes, row.minutesAttended ?? minMinutes)),
        };
      }
      return next;
    });
  }

  async function generateCertificates() {
    setBusy(true);
    setNotice("");
    setFailed(false);
    try {
      const response = await fetch("/api/admin/certificates/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ webinarId, email: true }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? ERROR_FA.generic);
      setNotice(
        `${faNum(payload.data.issued)} گواهی‌نامه ساخته شد و ${faNum(payload.data.emailsQueued)} ایمیل در صف قرار گرفت.`
      );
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
        title="هنوز شرکت‌کننده‌ای نیست"
        body="به‌محض ثبت‌نام افراد در این وبینار، نام‌ها در اینجا نمایش داده می‌شود."
      />
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface px-4 py-3">
        <p className="text-[12px] text-ink-muted">
          <strong className="text-ink">{faNum(attendedCount)}</strong> حاضر ·{" "}
          <strong className="text-ink">{faNum(eligibleCount)}</strong> واجد شرایط · حداقل {faNum(minMinutes)} دقیقه
        </p>
        <div className="ms-auto flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={markAllPresent} disabled={busy}>
            همه حاضر
          </Button>
          <Button size="sm" variant="primary" onClick={save} disabled={busy || dirty.length === 0}>
            ذخیره تغییرات{dirty.length > 0 ? ` (${faNum(dirty.length)})` : ""}
          </Button>
          <Button size="sm" variant="secondary" onClick={generateCertificates} disabled={busy}>
            ساخت گواهی‌نامه‌ها
          </Button>
        </div>
      </div>
      {notice && <p className={`mt-2 text-[12px] ${failed ? "text-danger" : "text-ink-soft"}`}>{notice}</p>}

      <Card className="mt-4 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[840px] text-right text-[13px]">
            <thead className="border-b border-line bg-tint text-[11.5px] text-ink-faint">
              <tr>
                <th className="px-4 py-2.5 font-medium">شرکت‌کننده</th>
                <th className="px-4 py-2.5 font-medium">ثبت‌نام</th>
                <th className="px-4 py-2.5 font-medium">حضور</th>
                <th className="px-4 py-2.5 font-medium">دقیقه</th>
                <th className="px-4 py-2.5 font-medium">گواهی‌نامه</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row) => {
                const value = current(row);
                return (
                  <tr key={row.id} className="hover:bg-tint/40">
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-ink">{row.name}</p>
                      <p dir="ltr" className="text-right text-[11px] text-ink-faint">
                        {row.email}
                      </p>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        <Badge tone={statusTone(row.status)}>{REGISTRATION_STATUS[row.status] ?? row.status}</Badge>
                        {row.approvalStatus !== "approved" && (
                          <Badge tone={statusTone(row.approvalStatus)}>
                            {REGISTRATION_STATUS[row.approvalStatus] ?? row.approvalStatus}
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <select
                        aria-label={`حضور ${row.name}`}
                        value={value.attendance}
                        onChange={(event) => set(row, { attendance: event.target.value })}
                        className={`${selectClass} h-8 w-36 text-[12px]`}
                      >
                        <option value="unknown">ثبت نشده</option>
                        <option value="attended">حاضر</option>
                        <option value="absent">غایب</option>
                      </select>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1">
                        <input
                          aria-label={`دقیقه حضور ${row.name}`}
                          type="number"
                          min={0}
                          max={1440}
                          dir="ltr"
                          value={value.minutes}
                          onChange={(event) => set(row, { minutes: event.target.value })}
                          className={`${inputClass} h-8 w-20 text-[12px]`}
                        />
                        <button
                          type="button"
                          className="rounded border border-line px-1.5 py-1 text-[10px] text-ink-muted hover:border-line-strong"
                          onClick={() => set(row, { minutes: String(minMinutes) })}
                        >
                          {faNum(minMinutes)}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-[12px]">
                      {row.certificateId ? (
                        <a href={`/verify/${row.certificateId}`} dir="ltr" className="text-brand hover:underline">
                          {row.certificateId}
                        </a>
                      ) : row.eligible ? (
                        <span className="text-success">واجد شرایط</span>
                      ) : (
                        <span className="text-ink-faint">{row.reasons[0] ?? "واجد شرایط نیست"}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
