import Link from "next/link";
import { Badge, Card, EmptyState, statusTone } from "@/components/ui/kit";
import { WebinarActions } from "@/components/admin/webinar-actions";
import { db } from "@/lib/db";
import { faDuration, faNum, WEBINAR_STATUS, label, tzLabel } from "@/lib/fa";
import { formatInZone } from "@/lib/dates";

export const dynamic = "force-dynamic";

export const metadata = { title: "وبینارها" };

export default async function WebinarsPage() {
  const webinars = await db.webinar.findMany({
    orderBy: [{ startsAt: "desc" }],
    include: {
      _count: { select: { registrations: true, certificates: true } },
      template: { select: { name: true } },
    },
  });

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-ink">وبینارها</h1>
          <p className="mt-1 text-[13px] text-ink-muted">
            جلسه بسازید، نمایش آن را کنترل کنید و ثبت‌نام را باز کنید.
          </p>
        </div>
        <Link
          href="/admin/webinars/new"
          className="inline-flex h-9 items-center rounded-lg bg-brand px-4 text-[13px] font-medium text-white hover:bg-brand-hover"
        >
          وبینار جدید
        </Link>
      </div>

      {webinars.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="هنوز وبیناری ساخته نشده"
            body="اولین جلسه را بسازید تا ثبت‌نام باز شود و شرکت‌کنندگان ثبت شوند."
          />
        </div>
      ) : (
        <Card className="mt-6 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-right text-[13px]">
              <thead className="border-b border-line bg-tint text-[11.5px] text-ink-faint">
                <tr>
                  <th className="px-4 py-2.5 font-medium">جلسه</th>
                  <th className="px-4 py-2.5 font-medium">زمان</th>
                  <th className="px-4 py-2.5 font-medium">وضعیت</th>
                  <th className="px-4 py-2.5 font-medium">ثبت‌نام</th>
                  <th className="px-4 py-2.5 font-medium">گواهی‌نامه</th>
                  <th className="px-4 py-2.5 font-medium">قالب</th>
                  <th className="px-4 py-2.5 font-medium">کارها</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {webinars.map((webinar) => (
                  <tr key={webinar.id} className="align-middle hover:bg-tint/60">
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/webinars/${webinar.id}`}
                        className="font-medium text-ink hover:text-brand"
                      >
                        {webinar.title}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-ink-faint" dir="ltr">
                        /webinars/{webinar.slug}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[12px] text-ink-soft">
                      {formatInZone(webinar.startsAt, webinar.timezone)}
                      <p className="mt-0.5 text-[11px] text-ink-faint">
                        {faDuration(webinar.durationMinutes)} · {tzLabel(webinar.timezone)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone(webinar.status)}>
                        {label(WEBINAR_STATUS, webinar.status)}
                      </Badge>
                    </td>
                    <td className="fa-num px-4 py-3 text-ink-soft">{faNum(webinar._count.registrations)}</td>
                    <td className="fa-num px-4 py-3 text-ink-soft">{faNum(webinar._count.certificates)}</td>
                    <td className="px-4 py-3 text-[12px] text-ink-muted">{webinar.template?.name ?? "پیش‌فرض"}</td>
                    <td className="px-4 py-3">
                      <WebinarActions id={webinar.id} slug={webinar.slug} status={webinar.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
