import Link from "next/link";
import { Badge, Card, CardHeader, EmptyState } from "@/components/ui/kit";
import { db } from "@/lib/db";
import { formatInZone } from "@/lib/dates";
import { AUDIT_ACTION, faNum, label } from "@/lib/fa";

export const dynamic = "force-dynamic";

export const metadata = { title: "سابقه رویدادها" };

const PAGE_SIZE = 50;

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ action?: string; page?: string }>;
}) {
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
    db.auditLog.groupBy({
      by: ["action"],
      _count: { action: true },
      orderBy: { _count: { action: "desc" } },
      take: 10,
    }),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-bold text-ink">سابقه رویدادها</h1>
        <p className="mt-1 max-w-2xl text-[13px] leading-[1.9] text-ink-muted">
          هر ورود، ویرایش، ارسال و اقدام گواهی‌نامه همراه با نام مدیر ثبت می‌شود.
        </p>
      </div>

      <Card>
        <CardHeader
          title={`${faNum(total)} رویداد ثبت‌شده`}
          description="تازه‌ترین‌ها اول، ۵۰ رویداد در هر صفحه."
          action={
            <div className="flex flex-wrap gap-1.5">
              <Link
                href="/admin/audit"
                className={`rounded-full border px-2.5 py-1 text-[11px] ${
                  !action ? "border-brand bg-brand-soft text-brand" : "border-line text-ink-soft hover:border-brand/40"
                }`}
              >
                همه
              </Link>
              {actions.map((entry) => (
                <Link
                  key={entry.action}
                  href={`/admin/audit?action=${encodeURIComponent(entry.action)}`}
                  className={`rounded-full border px-2.5 py-1 text-[11px] ${
                    action === entry.action
                      ? "border-brand bg-brand-soft text-brand"
                      : "border-line text-ink-soft hover:border-brand/40"
                  }`}
                >
                  {label(AUDIT_ACTION, entry.action)} · {faNum(entry._count.action)}
                </Link>
              ))}
            </div>
          }
        />
        {logs.length === 0 ? (
          <EmptyState title="هنوز رویدادی نیست" body="فعالیت مدیران به‌محض انجام در اینجا ثبت می‌شود." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-right text-[13px]">
              <thead className="border-b border-line bg-tint text-[11.5px] text-ink-faint">
                <tr>
                  <th className="px-4 py-2 font-medium">زمان</th>
                  <th className="px-4 py-2 font-medium">مدیر</th>
                  <th className="px-4 py-2 font-medium">اقدام</th>
                  <th className="px-4 py-2 font-medium">موضوع</th>
                  <th className="px-4 py-2 font-medium">جزئیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap px-4 py-2.5 text-[11.5px] text-ink-soft">
                      {formatInZone(log.createdAt, "Asia/Kabul", { dateStyle: "short", timeStyle: "short" })}
                    </td>
                    <td className="px-4 py-2.5 text-[11.5px] text-ink-soft">{log.actorEmail ?? "سیستم"}</td>
                    <td className="px-4 py-2.5">
                      <Badge tone="neutral">{label(AUDIT_ACTION, log.action)}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-[11.5px] text-ink-soft">
                      {log.entityType}
                      {log.entityId && <span className="ms-1 text-ink-faint">#{log.entityId.slice(0, 8)}</span>}
                    </td>
                    <td className="max-w-[300px] truncate px-4 py-2.5 font-mono text-[10.5px] text-ink-faint">
                      {log.metadata}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-line px-4 py-3 text-[12px] text-ink-soft">
            <span>
              صفحه {faNum(current)} از {faNum(pages)}
            </span>
            <div className="flex gap-2">
              {current > 1 && (
                <Link
                  href={`/admin/audit?page=${current - 1}${action ? `&action=${encodeURIComponent(action)}` : ""}`}
                  className="rounded-md border border-line px-2.5 py-1 hover:border-brand/40"
                >
                  قبلی
                </Link>
              )}
              {current < pages && (
                <Link
                  href={`/admin/audit?page=${current + 1}${action ? `&action=${encodeURIComponent(action)}` : ""}`}
                  className="rounded-md border border-line px-2.5 py-1 hover:border-brand/40"
                >
                  بعدی
                </Link>
              )}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
