import Link from "next/link";
import { Badge, Card, CardHeader, EmptyState } from "@/components/ui/kit";
import { db } from "@/lib/db";
import { formatInZone } from "@/lib/dates";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ action?: string; page?: string }> }) {
  const { action, page } = await searchParams;
  const current = Math.max(1, Number(page ?? "1") || 1);

  const where = action ? { action: { contains: action } } : {};
  const [logs, total, actions] = await Promise.all([
    db.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (current - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.auditLog.count({ where }),
    db.auditLog.groupBy({ by: ["action"], _count: { action: true }, orderBy: { _count: { action: "desc" } }, take: 12 }),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Audit log</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Every sign-in, edit, send and certificate action is recorded with the acting administrator.
        </p>
      </div>

      <Card>
        <CardHeader
          title={`${total} recorded event${total === 1 ? "" : "s"}`}
          subtitle="Newest first, 50 per page."
          action={
            <div className="flex flex-wrap gap-1.5">
              <Link
                href="/admin/audit"
                className={`rounded-full border px-2.5 py-1 text-[11px] ${
                  !action ? "border-brand bg-brand/10 text-brand-ink" : "border-line text-ink-soft hover:border-brand/40"
                }`}
              >
                All
              </Link>
              {actions.map((entry) => (
                <Link
                  key={entry.action}
                  href={`/admin/audit?action=${encodeURIComponent(entry.action)}`}
                  className={`rounded-full border px-2.5 py-1 text-[11px] ${
                    action === entry.action ? "border-brand bg-brand/10 text-brand-ink" : "border-line text-ink-soft hover:border-brand/40"
                  }`}
                >
                  {entry.action} · {entry._count.action}
                </Link>
              ))}
            </div>
          }
        />
        {logs.length === 0 ? (
          <EmptyState title="No events yet" body="Administrative activity will appear here as soon as it happens." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-tint text-left text-[11px] uppercase tracking-wide text-ink-faint">
                <tr>
                  <th className="px-4 py-2 font-medium">When</th>
                  <th className="px-4 py-2 font-medium">Actor</th>
                  <th className="px-4 py-2 font-medium">Action</th>
                  <th className="px-4 py-2 font-medium">Entity</th>
                  <th className="px-4 py-2 font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap px-4 py-2.5 text-xs text-ink-soft">
                      {formatInZone(log.createdAt, "UTC", { dateStyle: "short", timeStyle: "short" })}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-ink-soft">{log.actorEmail ?? "system"}</td>
                    <td className="px-4 py-2.5">
                      <Badge tone="neutral">{log.action}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-ink-soft">
                      {log.entityType}
                      {log.entityId && <span className="ml-1 text-ink-faint">#{log.entityId.slice(0, 8)}</span>}
                    </td>
                    <td className="max-w-[320px] truncate px-4 py-2.5 font-mono text-[11px] text-ink-faint">{log.metadata}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-line px-4 py-3 text-xs text-ink-soft">
            <span>
              Page {current} of {pages}
            </span>
            <div className="flex gap-2">
              {current > 1 && (
                <Link
                  href={`/admin/audit?page=${current - 1}${action ? `&action=${encodeURIComponent(action)}` : ""}`}
                  className="rounded-md border border-line px-2.5 py-1 hover:border-brand/40"
                >
                  Previous
                </Link>
              )}
              {current < pages && (
                <Link
                  href={`/admin/audit?page=${current + 1}${action ? `&action=${encodeURIComponent(action)}` : ""}`}
                  className="rounded-md border border-line px-2.5 py-1 hover:border-brand/40"
                >
                  Next
                </Link>
              )}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
