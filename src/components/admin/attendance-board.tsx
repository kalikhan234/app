"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, EmptyState, Field, inputClass, selectClass, statusTone } from "@/components/ui/kit";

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
      if (!response.ok) throw new Error(payload?.error?.message ?? "Could not save attendance");
      setNotice(`Saved attendance for ${payload.data.updated} participant${payload.data.updated === 1 ? "" : "s"}.`);
      setDraft({});
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save attendance");
    } finally {
      setBusy(false);
    }
  }

  async function markAllPresent() {
    setDraft((prev) => {
      const next = { ...prev };
      for (const row of rows) {
        if (row.status === "cancelled") continue;
        next[row.id] = { attendance: "attended", minutes: String(Math.max(minMinutes, row.minutesAttended ?? minMinutes)) };
      }
      return next;
    });
  }

  async function generateCertificates() {
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/certificates/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ webinarId, email: true }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Generation failed");
      setNotice(
        `Issued ${payload.data.issued} certificate${payload.data.issued === 1 ? "" : "s"}; ${payload.data.emailsQueued} email(s) queued.`
      );
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Generation failed");
    } finally {
      setBusy(false);
    }
  }

  if (rows.length === 0) {
    return <EmptyState title="No participants yet" description="Registrations will appear here once people sign up for this webinar." />;
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white px-4 py-3">
        <p className="text-xs text-ink-muted">
          <strong className="text-ink">{attendedCount}</strong> attended ·{" "}
          <strong className="text-ink">{eligibleCount}</strong> eligible · minimum {minMinutes} min
        </p>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={markAllPresent} disabled={busy}>
            Mark all present
          </Button>
          <Button size="sm" variant="primary" onClick={save} disabled={busy || dirty.length === 0}>
            Save changes{dirty.length > 0 ? ` (${dirty.length})` : ""}
          </Button>
          <Button size="sm" variant="secondary" onClick={generateCertificates} disabled={busy}>
            Generate certificates
          </Button>
        </div>
      </div>
      {notice && <p className="mt-2 text-xs text-ink-soft">{notice}</p>}

      <Card className="mt-4 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead className="border-b border-line bg-tint text-[11px] uppercase tracking-[0.08em] text-ink-faint">
              <tr>
                <th className="px-4 py-2.5 font-medium">Participant</th>
                <th className="px-4 py-2.5 font-medium">Registration</th>
                <th className="px-4 py-2.5 font-medium">Attendance</th>
                <th className="px-4 py-2.5 font-medium">Minutes</th>
                <th className="px-4 py-2.5 font-medium">Certificate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row) => {
                const value = current(row);
                return (
                  <tr key={row.id} className="hover:bg-tint/40">
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-ink">{row.name}</p>
                      <p className="text-[11px] text-ink-faint">{row.email}</p>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        <Badge tone={statusTone(row.status)}>{row.status}</Badge>
                        {row.approvalStatus !== "approved" && <Badge tone={statusTone(row.approvalStatus)}>{row.approvalStatus}</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <select
                        aria-label={`Attendance for ${row.name}`}
                        value={value.attendance}
                        onChange={(event) => set(row, { attendance: event.target.value })}
                        className={`${selectClass} h-8 w-36 text-xs`}
                      >
                        <option value="unknown">Not recorded</option>
                        <option value="attended">Attended</option>
                        <option value="absent">Absent</option>
                      </select>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1">
                        <input
                          aria-label={`Minutes attended for ${row.name}`}
                          type="number"
                          min={0}
                          max={1440}
                          value={value.minutes}
                          onChange={(event) => set(row, { minutes: event.target.value })}
                          className={`${inputClass} h-8 w-20 text-xs`}
                        />
                        <button type="button" className="rounded border border-line px-1.5 py-1 text-[10px] text-ink-muted hover:border-line-strong" onClick={() => set(row, { minutes: String(minMinutes) })}>
                          {minMinutes}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      {row.certificateId ? (
                        <a href={`/verify/${row.certificateId}`} className="text-brand hover:underline">
                          {row.certificateId}
                        </a>
                      ) : row.eligible ? (
                        <span className="text-ok">Eligible</span>
                      ) : (
                        <span className="text-ink-faint">{row.reasons[0] ?? "Not eligible"}</span>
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
