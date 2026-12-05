import Link from "next/link";
import { Badge, ButtonLink, Card, EmptyState } from "@/components/ui/kit";
import { getPublicWebinars } from "@/lib/queries";
import { formatInZone } from "@/lib/dates";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Webinars",
  description: "Upcoming and past FREVO webinar sessions.",
};

export default async function WebinarsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const { filter } = await searchParams;
  const showPast = filter === "past";

  const webinars = await getPublicWebinars();
  const now = Date.now();
  const filtered = webinars.filter((webinar) =>
    showPast
      ? webinar.status === "completed" || webinar.startsAt.getTime() <= now
      : webinar.status === "published" && webinar.startsAt.getTime() > now
  );

  const counts = await db.registration.groupBy({
    by: ["webinarId"],
    where: { status: "confirmed" },
    _count: { _all: true },
  });
  const countMap = new Map(counts.map((c) => [c.webinarId, c._count._all]));

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">Programme</p>
          <h1 className="mt-2 text-[30px] font-semibold tracking-[-0.02em] text-ink">
            {showPast ? "Past sessions" : "Upcoming webinars"}
          </h1>
          <p className="mt-2 max-w-xl text-[14px] text-ink-muted">
            {showPast
              ? "Sessions that have already run. Certificates remain verifiable permanently."
              : "Live, practical sessions with a certificate when you meet the attendance threshold."}
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-line bg-white p-1">
          <Link
            href="/webinars"
            className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
              !showPast ? "bg-brand text-white" : "text-ink-soft hover:text-ink"
            }`}
          >
            Upcoming
          </Link>
          <Link
            href="/webinars?filter=past"
            className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
              showPast ? "bg-brand text-white" : "text-ink-soft hover:text-ink"
            }`}
          >
            Past
          </Link>
        </div>
      </div>

      <div className="mt-8">
        {filtered.length === 0 ? (
          <EmptyState
            title={showPast ? "No past sessions yet" : "No sessions scheduled right now"}
            description={
              showPast
                ? "Completed sessions and their certificates will appear here."
                : "New sessions are announced regularly — check back soon or get in touch."
            }
            action={
              <ButtonLink href="/contact" variant="secondary" size="sm">
                Get notified
              </ButtonLink>
            }
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {filtered.map((webinar) => {
              const registered = countMap.get(webinar.id) ?? 0;
              const isPast = webinar.startsAt.getTime() <= now;
              return (
                <Card key={webinar.id} className="flex flex-col p-6">
                  <div className="flex items-center justify-between gap-3">
                    <Badge tone={isPast ? "neutral" : "brand"}>
                      {isPast ? "Completed" : "Live session"}
                    </Badge>
                    <span className="tabular text-[12px] text-ink-faint">
                      {formatInZone(webinar.startsAt, webinar.timezone)}
                    </span>
                  </div>
                  <h2 className="mt-4 text-[19px] font-semibold leading-snug text-ink">{webinar.title}</h2>
                  <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-ink-muted">
                    {webinar.description}
                  </p>
                  <div className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4 text-[12px]">
                    <div>
                      <p className="text-ink-faint">Speaker</p>
                      <p className="mt-0.5 font-medium text-ink">{webinar.speakerName}</p>
                    </div>
                    <div>
                      <p className="text-ink-faint">Duration</p>
                      <p className="mt-0.5 font-medium text-ink">{webinar.durationMinutes} min</p>
                    </div>
                    <div>
                      <p className="text-ink-faint">Registered</p>
                      <p className="tabular mt-0.5 font-medium text-ink">{registered}</p>
                    </div>
                  </div>
                  <div className="mt-5 flex items-center justify-between">
                    <span className="text-[12px] text-ink-faint">
                      {isPast ? "Certificate available to attendees" : `${webinar.timezone}`}
                    </span>
                    <ButtonLink
                      href={`/webinars/${webinar.slug}`}
                      size="sm"
                      variant={isPast ? "secondary" : "primary"}
                    >
                      {isPast ? "View session" : "Register"}
                    </ButtonLink>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
