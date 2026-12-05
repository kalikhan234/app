"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, EmptyState, statusTone, inputClass, selectClass } from "@/components/ui/kit";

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

export function RegistrationTable({ rows, mode }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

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

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id]));
  }

  async function apply(updates: Array<Record<string, unknown>>) {
    if (updates.length === 0) return;
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/registrations/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updates }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Update failed");
      setNotice(`Saved ${payload.data.updated} record${payload.data.updated === 1 ? "" : "s"}.`);
      setSelected([]);
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Update failed");
    } finally {
      setBusy(false);
    }
  }

  async function resend(ids: string[]) {
    if (ids.length === 0) return;
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/admin/emails/queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "confirmation", registrationIds: ids }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Could not queue email");
      setNotice(`${payload.data.jobs} confirmation email${payload.data.jobs === 1 ? "" : "s"} queued.`);
      setSelected([]);
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not queue email");
    } finally {
      setBusy(false);
    }
  }

  const allVisibleSelected = visible.length > 0 && visible.every((row) => selected.includes(row.id));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search name, email or code"
          className={`${inputClass} h-9 w-64`}
        />
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={`${selectClass} h-9 w-44`}>
          <option value="all">All records</option>
          <option value="pending">Awaiting approval</option>
          <option value="approved">Approved</option>
          <option value="attended">Attended</option>
          <option value="not-attended">Not marked attended</option>
          <option value="waitlisted">Waitlisted</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <span className="text-xs text-ink-faint">{visible.length} shown</span>
      </div>

      {selected.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-brand/30 bg-brand/5 px-3 py-2 text-xs">
          <span className="font-medium text-brand-deep">{selected.length} selected</span>
          {mode === "registrations" && (
            <>
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => apply(selected.map((id) => ({ registrationId: id, approval: "approved", status: "confirmed" })))}>
                Approve
              </Button>
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => apply(selected.map((id) => ({ registrationId: id, approval: "rejected" })))}>
                Reject
              </Button>
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => resend(selected)}>
                Resend confirmation
              </Button>
            </>
          )}
          {mode === "participants" && (
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => apply(selected.map((id) => ({ registrationId: id, attendance: "attended" })))}>
              Mark attended
            </Button>
          )}
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => apply(selected.map((id) => ({ registrationId: id, status: "cancelled" })))}>
            Cancel registration
          </Button>
        </div>
      )}

      {notice && <p className="mt-2 text-xs text-ink-soft">{notice}</p>}

      {visible.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="No records match" description="Adjust the search or filters to see registrations." />
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-white">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-line bg-tint text-[11px] uppercase tracking-[0.08em] text-ink-faint">
              <tr>
                <th className="w-10 px-3 py-2.5">
                  <input
                    type="checkbox"
                    aria-label="Select all"
                    checked={allVisibleSelected}
                    onChange={() => setSelected(allVisibleSelected ? [] : visible.map((row) => row.id))}
                  />
                </th>
                <th className="px-3 py-2.5 font-medium">Participant</th>
                {mode === "registrations" && <th className="px-3 py-2.5 font-medium">Webinar</th>}
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="px-3 py-2.5 font-medium">Attendance</th>
                <th className="px-3 py-2.5 font-medium">Certificate</th>
                <th className="px-3 py-2.5 font-medium">Registered</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {visible.map((row) => (
                <tr key={row.id} className="hover:bg-tint/50">
                  <td className="px-3 py-2.5">
                    <input type="checkbox" aria-label={`Select ${row.firstName} ${row.lastName}`} checked={selected.includes(row.id)} onChange={() => toggle(row.id)} />
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="font-medium text-ink">
                      {row.firstName} {row.lastName}
                    </p>
                    <p className="text-[11px] text-ink-faint">
                      {row.email} · {row.code}
                    </p>
                  </td>
                  {mode === "registrations" && <td className="px-3 py-2.5 text-xs text-ink-soft">{row.webinarTitle}</td>}
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap gap-1">
                      <Badge tone={statusTone(row.status)}>{row.status}</Badge>
                      {row.approvalStatus !== "approved" && <Badge tone={statusTone(row.approvalStatus)}>{row.approvalStatus}</Badge>}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-ink-soft">
                    {row.attendanceStatus === "attended" ? (
                      <span className="text-ok">
                        Attended{row.minutesAttended ? ` · ${row.minutesAttended} min` : ""}
                      </span>
                    ) : (
                      row.attendanceStatus
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-xs">
                    {row.certificateId ? (
                      <a href={`/verify/${row.certificateId}`} className="text-brand hover:underline">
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
    </div>
  );
}
