import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card } from "@/components/ui/kit";
import { db } from "@/lib/db";
import { faDate, faTime } from "@/lib/fa";

export const dynamic = "force-dynamic";

export const metadata = { title: "ثبت‌نام انجام شد" };

export default async function RegisteredPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ code?: string }>;
}) {
  const { slug } = await params;
  const { code } = await searchParams;

  const webinar = await db.webinar.findUnique({ where: { slug } });
  if (!webinar) notFound();

  const registration = code
    ? await db.registration.findFirst({ where: { code, webinarId: webinar.id } })
    : null;

  return (
    <div className="mx-auto max-w-xl px-5 py-14">
      <Card className="p-7 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success-soft text-success">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden>
            <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>

        <h1 className="mt-4 text-[21px] font-bold text-ink">ثبت‌نام شما انجام شد</h1>
        <p className="mt-2 text-[13px] leading-[1.95] text-ink-soft">
          اطلاعات ورود به جلسه به ایمیل شما فرستاده می‌شود. لطفاً پیش از زمان جلسه ایمیل خود را بررسی کنید.
        </p>

        {registration && (
          <div className="mt-5 rounded-lg border border-line bg-page p-4 text-right">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] text-ink-muted">کد ثبت‌نام</span>
              <span className="text-[13px] font-semibold text-ink" dir="ltr">
                {registration.code}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] text-ink-muted">نام</span>
              <span className="text-[13px] font-medium text-ink">
                {registration.firstName} {registration.lastName}
              </span>
            </div>
            {registration.status === "waitlisted" && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] text-ink-muted">وضعیت</span>
                <Badge tone="warning">فهرست انتظار</Badge>
              </div>
            )}
          </div>
        )}

        <div className="mt-5 rounded-lg border border-line bg-surface p-4 text-right">
          <p className="text-[13px] font-semibold text-ink">{webinar.title}</p>
          <p className="fa-num mt-1.5 text-[12.5px] text-ink-muted">
            {faDate(webinar.startsAt, webinar.timezone)} · {faTime(webinar.startsAt, webinar.timezone)}
          </p>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/webinars"
            className="inline-flex h-10 items-center rounded-lg border border-line-strong px-4 text-[13px] font-medium text-ink hover:bg-muted-surface"
          >
            بازگشت به وبینارها
          </Link>
          <Link
            href="/verify"
            className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-[13px] font-medium text-white hover:bg-brand-hover"
          >
            تأیید گواهی‌نامه
          </Link>
        </div>
      </Card>
    </div>
  );
}
