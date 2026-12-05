import Link from "next/link";
import { Badge, Card, EmptyState, statusTone } from "@/components/ui/kit";
import { WebinarActions } from "@/components/admin/webinar-actions";
import { db } from "@/lib/db";
import { formatInZone } from "@/lib/dates";

export const dynamic = "force-dynamic";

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
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">Webinars</h1>
          <p className="mt-1 text-sm text-ink-muted">Create sessions, control visibility and open registration.</p>
        </div>
        <Link href="/admin/webinars/new" className="inline-flex h-9 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover">
          New webinar
        </Link>
      </div>

      {webinars.length === 0 ? (
        <div className="mt-8">
          <EmptyState title="No webinars yet" description="Create your first session to open registration and start collecting participants." />
        </div>
      ) : (
        <Card className="mt-6 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="border-b border-line bg-tint text-[11px] uppercase tracking-[0.08em] text-ink-faint">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Session</th>
                  <th className="px-4 py-2.5 font-medium">When</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Registered</th>
                  <th className="px-4 py-2.5 font-medium">Certificates</th>
                  <th className="px-4 py-2.5 font-medium">Template</th>
                  <th className="px-4 py-2.5 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {webinars.map((webinar) => (
                  <tr key={webinar.id} className="align-middle hover:bg-tint/60">
                    <td className="px-4 py-3">
                      <Link href={`/admin/webinars/${webinar.id}`} className="font-medium text-ink hover:text-brand">
                        {webinar.title}
                      </Link>
                      <p className="text-[11px] text-ink-faint">/webinars/{webinar.slug}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-soft">
                      {formatInZone(webinar.startsAt, webinar.timezone)}
                      <p className="text-[11px] text-ink-faint">{webinar.durationMinutes} min · {webinar.timezone.replace(/_/g, " ")}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone(webinar.status)}>{webinar.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{webinar._count.registrations}</td>
                    <td className="px-4 py-3 text-ink-soft">{webinar._count.certificates}</td>
                    <td className="px-4 py-3 text-xs text-ink-muted">{webinar.template?.name ?? "Default"}</td>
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
