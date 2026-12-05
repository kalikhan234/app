import { Badge, Card, EmptyState } from "@/components/ui/kit";
import Link from "next/link";
import { getPublicWebinars, webinarIsUpcoming } from "@/lib/queries";
import { faDate, faDuration, faNum, faTime, WEBINAR_STATUS } from "@/lib/fa";

export const dynamic = "force-dynamic";

export const metadata = { title: "وبینارها" };

export default async function WebinarsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const { filter } = await searchParams;
  const all = await getPublicWebinars();

  const upcoming = all.filter((webinar) => webinarIsUpcoming(webinar.startsAt));
  const past = all.filter((webinar) => !webinarIsUpcoming(webinar.startsAt));
  const showPast = filter === "past";
  const list = showPast ? past : upcoming;

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <header>
        <h1 className="text-[26px] font-bold text-ink">وبینارها</h1>
        <p className="mt-2 max-w-2xl text-[13.5px] leading-[1.9] text-ink-soft">
          جلسه‌های زنده درباره کار مستقل، مهارت‌های حرفه‌ای و ساختن درآمد پایدار. ثبت‌نام در چند ثانیه
          انجام می‌شود.
        </p>
      </header>

      <nav className="mt-6 flex gap-2" aria-label="صافی وبینارها">
        <Link
          href="/webinars"
          className={`inline-flex h-8 items-center rounded-lg px-3 text-[12.5px] font-medium ${
            showPast ? "border border-line text-ink-soft" : "bg-brand text-white"
          }`}
        >
          پیش‌رو ({faNum(upcoming.length)})
        </Link>
        <Link
          href="/webinars?filter=past"
          className={`inline-flex h-8 items-center rounded-lg px-3 text-[12.5px] font-medium ${
            showPast ? "bg-brand text-white" : "border border-line text-ink-soft"
          }`}
        >
          برگزارشده ({faNum(past.length)})
        </Link>
      </nav>

      {list.length === 0 ? (
        <Card className="mt-6">
          <EmptyState
            title={showPast ? "هنوز جلسه‌ای برگزار نشده است." : "وبینار پیش‌رویی وجود ندارد."}
            body={
              showPast
                ? "پس از برگزاری نخستین جلسه، فهرست آن در همین بخش نمایش داده می‌شود."
                : "به‌زودی جلسه‌های تازه اعلام می‌شود. می‌توانید جلسه‌های گذشته را ببینید."
            }
          />
        </Card>
      ) : (
        <div className="mt-6 space-y-3">
          {list.map((webinar) => (
            <Card key={webinar.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={webinar.status === "completed" ? "neutral" : "success"}>
                      {WEBINAR_STATUS[webinar.status] ?? webinar.status}
                    </Badge>
                    <span className="fa-num text-[12px] text-ink-muted">
                      {faDate(webinar.startsAt, webinar.timezone)} · {faTime(webinar.startsAt, webinar.timezone)}
                    </span>
                    <span className="fa-num text-[12px] text-ink-faint">{faDuration(webinar.durationMinutes)}</span>
                  </div>

                  <h2 className="mt-2.5 text-[16px] font-semibold leading-relaxed text-ink">
                    <Link href={`/webinars/${webinar.slug}`} className="hover:text-brand">
                      {webinar.title}
                    </Link>
                  </h2>

                  <p className="mt-2 max-w-2xl text-[12.5px] leading-[1.9] text-ink-muted">{webinar.description}</p>

                  <p className="mt-3 text-[12px] text-ink-faint">
                    ارائه‌دهنده: {webinar.speakerName}
                    {webinar.speakerTitle ? ` — ${webinar.speakerTitle}` : ""}
                  </p>
                </div>

                <Link
                  href={`/webinars/${webinar.slug}`}
                  className="inline-flex h-9 shrink-0 items-center rounded-lg border border-line-strong px-4 text-[12.5px] font-medium text-ink hover:bg-muted-surface"
                >
                  {webinarIsUpcoming(webinar.startsAt) ? "ثبت‌نام" : "جزئیات"}
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
