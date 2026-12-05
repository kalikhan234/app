import Link from "next/link";
import { Badge, ButtonLink, Card } from "@/components/ui/kit";
import { getPublicStats, getUpcomingWebinars } from "@/lib/queries";
import { faDate, faNum, faTime, faDuration } from "@/lib/fa";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "فریوو — وبینارهای زنده و گواهی‌نامه معتبر",
};

export default async function HomePage() {
  const [upcoming, stats] = await Promise.all([getUpcomingWebinars(3), getPublicStats()]);

  return (
    <>
      {/* ------------------------------- hero ------------------------------- */}
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:py-20">
          <Badge tone="brand">وبینارهای زنده برای کارشناسان مستقل</Badge>

          <h1 className="mt-5 max-w-2xl text-[30px] font-bold leading-[1.35] text-ink sm:text-[42px] sm:leading-[1.25]">
            آزاد کار کن. فراتر رشد کن.
          </h1>

          <p className="mt-4 max-w-xl text-[14.5px] leading-[1.9] text-ink-soft">
            فریوو جلسه‌های آموزشی زنده برگزار می‌کند و پس از هر جلسه، گواهی‌نامه‌ای با شناسه یکتا
            صادر می‌کند که هر کسی می‌تواند درستی آن را تأیید کند.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <ButtonLink href="/webinars">دیدن وبینارهای پیش‌رو</ButtonLink>
            <ButtonLink href="/verify" variant="secondary">
              تأیید گواهی‌نامه
            </ButtonLink>
          </div>

          <dl className="mt-12 grid max-w-2xl grid-cols-3 gap-4 border-t border-line pt-6">
            <div>
              <dt className="text-[11.5px] text-ink-muted">جلسه‌های برگزارشده</dt>
              <dd className="fa-num mt-1 text-xl font-bold text-ink">{faNum(stats.sessions)}</dd>
            </div>
            <div>
              <dt className="text-[11.5px] text-ink-muted">شرکت‌کنندگان</dt>
              <dd className="fa-num mt-1 text-xl font-bold text-ink">{faNum(stats.registrations)}</dd>
            </div>
            <div>
              <dt className="text-[11.5px] text-ink-muted">گواهی‌نامه‌های فعال</dt>
              <dd className="fa-num mt-1 text-xl font-bold text-ink">{faNum(stats.certificates)}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* ---------------------------- upcoming ----------------------------- */}
      <section className="mx-auto max-w-6xl px-5 py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[19px] font-bold text-ink">وبینارهای پیش‌رو</h2>
            <p className="mt-1.5 text-[13px] text-ink-muted">ثبت‌نام آزاد است و نیازی به ساختن حساب کاربری نیست.</p>
          </div>
          <Link href="/webinars" className="text-[13px] font-medium text-brand hover:text-brand-hover">
            همه وبینارها ←
          </Link>
        </div>

        {upcoming.length === 0 ? (
          <Card className="mt-6 px-6 py-12 text-center">
            <p className="text-sm font-semibold text-ink">در حال حاضر وبیناری برای ثبت‌نام نیست.</p>
            <p className="mt-1.5 text-[13px] text-ink-muted">به‌زودی جلسه‌های تازه اعلام می‌شود.</p>
          </Card>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((webinar) => (
              <Card key={webinar.id} className="flex flex-col p-5">
                <div className="flex items-center gap-2 text-[12px] text-ink-muted">
                  <span className="fa-num">{faDate(webinar.startsAt, webinar.timezone)}</span>
                  <span aria-hidden>·</span>
                  <span className="fa-num">{faTime(webinar.startsAt, webinar.timezone)}</span>
                </div>
                <h3 className="mt-2.5 text-[15px] font-semibold leading-relaxed text-ink">{webinar.title}</h3>
                <p className="mt-2 line-clamp-3 flex-1 text-[12.5px] leading-[1.9] text-ink-muted">{webinar.description}</p>
                <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                  <span className="text-[11.5px] text-ink-faint">{webinar.speakerName}</span>
                  <ButtonLink href={`/webinars/${webinar.slug}`} size="sm" variant="secondary">
                    جزئیات و ثبت‌نام
                  </ButtonLink>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* --------------------------- how it works -------------------------- */}
      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="text-[19px] font-bold text-ink">چطور کار می‌کند</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            {[
              {
                step: "۱",
                title: "ثبت‌نام در وبینار",
                body: "نام، تخلص و ایمیل خود را وارد کنید. لینک ورود به جلسه به ایمیل شما فرستاده می‌شود.",
              },
              {
                step: "۲",
                title: "شرکت در جلسه زنده",
                body: "در زمان اعلام‌شده در جلسه شرکت کنید. حضور شما توسط برگزارکننده ثبت می‌شود.",
              },
              {
                step: "۳",
                title: "دریافت گواهی‌نامه",
                body: "پس از تأیید حضور، گواهی‌نامه شخصی شما با شناسه یکتا صادر و ایمیل می‌شود.",
              },
            ].map((item) => (
              <div key={item.step} className="rounded-xl border border-line bg-page p-5">
                <span className="fa-num inline-flex h-8 w-8 items-center justify-center rounded-full bg-tint-strong text-[13px] font-bold text-brand">
                  {item.step}
                </span>
                <h3 className="mt-3 text-[14px] font-semibold text-ink">{item.title}</h3>
                <p className="mt-1.5 text-[12.5px] leading-[1.9] text-ink-muted">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* -------------------------- verifiability -------------------------- */}
      <section className="mx-auto max-w-6xl px-5 py-14">
        <div className="grid items-center gap-8 lg:grid-cols-2">
          <div>
            <Badge tone="accent">قابل تأیید برای همیشه</Badge>
            <h2 className="mt-4 text-[22px] font-bold leading-relaxed text-ink">
              هر گواهی‌نامه یک شناسه یکتا دارد
            </h2>
            <p className="mt-3 text-[13.5px] leading-[1.95] text-ink-soft">
              کارفرما یا هر شخص دیگری می‌تواند با وارد کردن شناسه گواهی‌نامه، نام دارنده، عنوان وبینار و
              تاریخ صدور را ببیند. این کار جعل گواهی‌نامه را ناممکن می‌سازد.
            </p>
            <div className="mt-5">
              <ButtonLink href="/verify" variant="secondary">
                یک گواهی‌نامه را تأیید کنید
              </ButtonLink>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-surface p-6">
            <p className="text-[11.5px] font-medium text-ink-muted">نمونه شناسه گواهی‌نامه</p>
            <p className="mt-2 rounded-lg border border-line bg-page px-3 py-2.5 text-[13px] font-medium tracking-wide text-ink" dir="ltr">
              FRV-C-8K2M4Q7T
            </p>
            <div className="mt-4 space-y-2.5 border-t border-line pt-4 text-[12.5px]">
              <div className="flex justify-between gap-4">
                <span className="text-ink-muted">دارنده</span>
                <span className="font-medium text-ink">سودیس وحیدی</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-ink-muted">وضعیت</span>
                <Badge tone="success">معتبر</Badge>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-ink-muted">مدت جلسه</span>
                <span className="fa-num text-ink">{faDuration(60)}</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
