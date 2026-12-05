import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card } from "@/components/ui/kit";
import { RegisterForm } from "@/components/site/register-form";
import { getWebinarBySlug, getWebinarPublicState, isRegistrationOpen } from "@/lib/queries";
import { faDate, faDuration, faNum, faTime, WEBINAR_STATUS } from "@/lib/fa";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const webinar = await getWebinarBySlug(slug);
  return { title: webinar ? webinar.title : "وبینار یافت نشد" };
}

export default async function WebinarDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const webinar = await getWebinarBySlug(slug);
  if (!webinar || (webinar.status !== "published" && webinar.status !== "completed")) notFound();

  const state = await getWebinarPublicState(webinar.id);
  const open = isRegistrationOpen(webinar);
  const seatsLeft = webinar.seats ? Math.max(webinar.seats - state.registered, 0) : null;

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <Link href="/webinars" className="text-[12.5px] text-ink-muted hover:text-brand">
        → همه وبینارها
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Badge tone={webinar.status === "completed" ? "neutral" : "success"}>
          {WEBINAR_STATUS[webinar.status] ?? webinar.status}
        </Badge>
        <span className="fa-num text-[12px] text-ink-muted">{faDuration(webinar.durationMinutes)}</span>
        <span className="fa-num text-[12px] text-ink-faint">
          {faNum(state.registered)} نفر ثبت‌نام کرده‌اند
        </span>
      </div>

      <h1 className="mt-3 text-[26px] font-bold leading-[1.5] text-ink">{webinar.title}</h1>
      <p className="mt-3 text-[14px] leading-[1.95] text-ink-soft">{webinar.summary}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="text-[14px] font-semibold text-ink">مشخصات جلسه</h2>
            <dl className="mt-3 space-y-2.5 text-[13px]">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">تاریخ</dt>
                <dd className="fa-num font-medium text-ink">{faDate(webinar.startsAt, webinar.timezone)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">ساعت</dt>
                <dd className="fa-num font-medium text-ink">{faTime(webinar.startsAt, webinar.timezone)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">مدت</dt>
                <dd className="fa-num font-medium text-ink">{faDuration(webinar.durationMinutes)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">ارائه‌دهنده</dt>
                <dd className="font-medium text-ink">
                  {webinar.speakerName}
                  {webinar.speakerTitle ? ` — ${webinar.speakerTitle}` : ""}
                </dd>
              </div>
              {webinar.registrationDeadline && (
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-muted">آخرین مهلت ثبت‌نام</dt>
                  <dd className="fa-num font-medium text-ink">
                    {faDate(webinar.registrationDeadline, webinar.timezone)}
                  </dd>
                </div>
              )}
            </dl>
          </Card>

          {webinar.description && (
            <Card className="p-5">
              <h2 className="text-[14px] font-semibold text-ink">درباره این وبینار</h2>
              <div className="mt-3 space-y-3 text-[13px] leading-[1.95] text-ink-soft">
                {webinar.description.split(/\n{2,}/).map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </Card>
          )}

          <Card className="p-5">
            <h2 className="text-[14px] font-semibold text-ink">گواهی‌نامه</h2>
            <p className="mt-2 text-[13px] leading-[1.95] text-ink-soft">
              پس از شرکت در جلسه و تأیید حضور شما توسط برگزارکننده، گواهی‌نامه شخصی با نام و تخلص شما
              صادر و به ایمیل ثبت‌شده فرستاده می‌شود. هر گواهی‌نامه شناسه یکتا دارد و در صفحه
              «تأیید گواهی‌نامه» قابل بررسی است.
            </p>
          </Card>
        </div>

        <aside>
          <Card className="p-5">
            {open ? (
              <>
                <h2 className="text-[14px] font-semibold text-ink">ثبت‌نام</h2>
                <p className="mt-1.5 text-[12px] leading-relaxed text-ink-muted">
                  فقط نام، تخلص و ایمیل لازم است. نیازی به ساختن حساب کاربری نیست.
                </p>
                <div className="mt-4">
                  <RegisterForm webinarId={webinar.id} slug={webinar.slug} seatsLeft={seatsLeft} />
                </div>
              </>
            ) : (
              <>
                <h2 className="text-[14px] font-semibold text-ink">ثبت‌نام بسته است</h2>
                <p className="mt-2 text-[12.5px] leading-[1.9] text-ink-muted">
                  {webinar.status === "completed"
                    ? "این جلسه برگزار شده است. گواهی‌نامه‌های صادرشده قابل تأیید هستند."
                    : "مهلت ثبت‌نام این وبینار به پایان رسیده است."}
                </p>
                <Link href="/webinars" className="mt-4 inline-block text-[12.5px] font-medium text-brand">
                  دیدن وبینارهای دیگر ←
                </Link>
              </>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
