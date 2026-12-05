import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card } from "@/components/ui/kit";
import { RegisterForm } from "@/components/site/register-form";
import { db } from "@/lib/db";
import { formatInZone } from "@/lib/dates";
import { isRegistrationOpen } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const webinar = await db.webinar.findUnique({ where: { slug } });
  if (!webinar) return { title: "Webinar not found" };
  return { title: webinar.title, description: webinar.description.slice(0, 155) };
}

export default async function WebinarDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const webinar = await db.webinar.findUnique({
    where: { slug },
    include: { _count: { select: { registrations: true } } },
  });

  if (!webinar || (webinar.status !== "published" && webinar.status !== "completed")) notFound();

  const open = isRegistrationOpen(webinar);
  const isCompleted = webinar.status === "completed";
  const spotsLeft = null; // No capacity limit in this release.

  const disabledReason = isCompleted
    ? "This session has finished. Registered participants can download their certificate from the link in their inbox."
    : !open
      ? "Registration for this session has closed."
      : undefined;

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 lg:py-16">
      <nav className="mb-8 flex items-center gap-2 text-sm text-ink-faint">
        <Link href="/webinars" className="hover:text-brand">
          Webinars
        </Link>
        <span aria-hidden>/</span>
        <span className="truncate text-ink-muted">{webinar.title}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1fr_400px]">
        <article>
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone={isCompleted ? "neutral" : "brand"}>{isCompleted ? "Completed" : open ? "Registration open" : "Registration closed"}</Badge>
            <span className="text-xs font-medium uppercase tracking-[0.14em] text-ink-faint">
              Live webinar · {webinar.durationMinutes} minutes
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-semibold leading-[1.15] tracking-[-0.02em] text-ink sm:text-[2.6rem]">
            {webinar.title}
          </h1>

          <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 border-y border-line py-4 text-sm">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-faint">Date & time</p>
              <p className="mt-0.5 font-medium text-ink">{formatInZone(webinar.startsAt, webinar.timezone)}</p>
              <p className="text-xs text-ink-muted">{webinar.timezone.replace("_", " ")}</p>
            </div>
            {webinar.speakerName && (
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-faint">Hosted by</p>
                <p className="mt-0.5 font-medium text-ink">{webinar.speakerName}</p>
                {webinar.speakerTitle && <p className="text-xs text-ink-muted">{webinar.speakerTitle}</p>}
              </div>
            )}
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-faint">Registered</p>
              <p className="mt-0.5 font-medium text-ink tabular">{webinar._count.registrations}</p>
            </div>
          </div>

          <div className="prose-frevo mt-8 space-y-4 text-[15px] leading-relaxed text-ink-soft">
            {webinar.description.split(/\n{2,}/).map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <section className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              { title: "Live session", body: `Join on the day for ${webinar.durationMinutes} minutes of practical, no-fluff content.` },
              { title: "Attendance recorded", body: `Stay for at least ${webinar.minAttendanceMinutes} minutes to qualify for a certificate.` },
              { title: "Verified certificate", body: "Issued automatically after the session, with a public verification link." },
            ].map((item) => (
              <div key={item.title} className="rounded-xl border border-line bg-white p-4">
                <p className="text-sm font-semibold text-ink">{item.title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{item.body}</p>
              </div>
            ))}
          </section>

          <section className="mt-10 rounded-xl border border-line bg-tint p-5">
            <p className="text-sm font-semibold text-brand">What happens after you register</p>
            <ol className="mt-3 space-y-2 text-sm text-ink-soft">
              <li>1. A confirmation email arrives immediately with your registration code.</li>
              <li>2. We send a reminder 24 hours before, a morning-of note, and a start notice 10 minutes before.</li>
              <li>3. After attendance is confirmed, your certificate PDF arrives by email and can be verified publicly.</li>
            </ol>
          </section>
        </article>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-ink">{isCompleted ? "Session finished" : "Reserve your place"}</h2>
            <p className="mt-1 text-sm text-ink-muted">
              {isCompleted
                ? "This webinar has ended."
                : "Free registration. No credit card, no sales calls."}
            </p>
            <div className="mt-5">
              <RegisterForm
                webinarId={webinar.id}
                slug={webinar.slug}
                disabled={!open}
                disabledReason={disabledReason}
              />
            </div>
            {spotsLeft !== null && <p className="mt-4 text-xs text-ink-faint">{spotsLeft} places left</p>}
          </Card>

          <div className="mt-4 rounded-xl border border-line bg-white p-4 text-xs leading-relaxed text-ink-muted">
            <p className="font-semibold text-ink">Already registered?</p>
            <p className="mt-1">
              Check your certificate status with your registration code on the{" "}
              <Link href="/verify" className="font-medium text-brand underline decoration-line-strong underline-offset-2">
                verification page
              </Link>
              .
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
