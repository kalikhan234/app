"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, EmptyState, inputClass, statusTone } from "@/components/ui/kit";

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

export function CertificateTable({ rows }: { rows: CertificateRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [revoking, setRevoking] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const needle = query.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      !needle ||
      row.certificateId.toLowerCase().includes(needle) ||
      row.participantName.toLowerCase().includes(needle) ||
      row.participantEmail.toLowerCase().includes(needle) ||
      row.webinarTitle.toLowerCase().includes(needle)
  );

  async function revoke(certificateId: string) {
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch(`/api/admin/certificates/${certificateId}/revoke`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Could not revoke");
      setNotice(`${certificateId} revoked. Verification now shows it as invalid.`);
      setRevoking(null);
      setReason("");
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not revoke");
    } finally {
      setBusy(false);
    }
  }

  if (rows.length === 0) {
    return <EmptyState title="No certificates yet" description="Mark attendance and generate certificates from the attendance board." />;
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search participant, certificate ID or webinar"
          className={`${inputClass} h-9 w-80`}
        />
        <span className="text-xs text-ink-faint">{visible.length} shown</span>
      </div>
      {notice && <p className="mt-2 text-xs text-ink-soft">{notice}</p>}

      <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="border-b border-line bg-tint text-[11px] uppercase tracking-[0.08em] text-ink-faint">
            <tr>
              <th className="px-4 py-2.5 font-medium">Certificate</th>
              <th className="px-4 py-2.5 font-medium">Participant</th>
              <th className="px-4 py-2.5 font-medium">Webinar</th>
              <th className="px-4 py-2.5 font-medium">Issued</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 font-medium">Email</th>
              <th className="px-4 py-2.5 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {visible.map((row) => (
              <tr key={row.certificateId} className="hover:bg-tint/50">
                <td className="px-4 py-2.5 font-mono text-xs text-ink">{row.certificateId}</td>
                <td className="px-4 py-2.5">
                  <p className="font-medium text-ink">{row.participantName}</p>
                  <p className="text-[11px] text-ink-faint">{row.participantEmail}</p>
                </td>
                <td className="px-4 py-2.5 text-xs text-ink-soft">{row.webinarTitle}</td>
                <td className="px-4 py-2.5 text-[11px] text-ink-faint">{row.issuedAt}</td>
                <td className="px-4 py-2.5">
                  <Badge tone={statusTone(row.status)}>{row.status}</Badge>
                </td>
                <td className="px-4 py-2.5">
                  <Badge tone={statusTone(row.emailStatus)}>{row.emailStatus.replace(/_/g, " ")}</Badge>
                </td>
                <td className="px-4 py-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <a href={row.downloadUrl} className="text-brand hover:underline">
                      PDF
                    </a>
                    <a href={`/verify/${row.certificateId}`} className="text-brand hover:underline">
                      Verify
                    </a>
                    {row.status !== "revoked" && (
                      <button
                        type="button"
                        onClick={() => setRevoking(revoking === row.certificateId ? null : row.certificateId)}
                        className="text-danger hover:underline"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                  {revoking === row.certificateId && (
                    <div className="mt-2 flex flex-col gap-1.5">
                      <input
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        placeholder="Reason for revocation"
                        className={`${inputClass} h-8 w-56 text-xs`}
                      />
                      <div className="flex gap-1.5">
                        <Button size="sm" variant="danger" disabled={busy || reason.trim().length < 4} onClick={() => revoke(row.certificateId)}>
                          Confirm
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setRevoking(null)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                  {row.revokeReason && <p className="mt-1 text-[11px] text-ink-faint">Revoked: {row.revokeReason}</p>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
