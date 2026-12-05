import Link from "next/link";
import { Badge, ButtonLink, Card } from "@/components/ui/kit";
import { getPublicStats, getUpcomingWebinars } from "@/lib/queries";
import { formatInZone } from "@/lib/dates";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function CertificatePreview() {
  return (
    <div className="relative">
      <div className="absolute -inset-4 rounded-2xl bg-[radial-gradient(60%_60%_at_50%_40%,rgba(91,132,70,0.16),transparent_70%)]" />
      <div className="relative rotate-[-1.2deg] rounded-xl border border-line-strong bg-white p-1 shadow-[0_24px_60px_-28px_rgba(37,56,25,0.45)]">
        <div className="relative overflow-hidden rounded-lg border border-[#253819]/25 bg-[linear-gradient(135deg,#FCFDFB_0%,#F7F8F5_55%,#F1F4EE_100%)] px-6 py-7">
          <div className="absolute inset-0 border border-line-strong/60 [margin:10px] rounded" />
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-brand">
                <svg width="15" height="15" viewBox="0 0 46 46" aria-hidden="true">
                  <path d="M14 32 C14 22, 22 14, 33 13 C33 24, 25 32, 14 32 Z" fill="#C8D9BA" />
                </svg>
              </div>
              <span className="text-[10px] font-bold tracking-[0.18em] text-brand">FREVO</span>
            </div>
            <div className="h-14 w-14 rounded-full border border-accent/40 bg-[radial-gradient(circle,#E3ECDC,#C8D9BA)] opacity-80" />
          </div>
          <p className="mt-6 text-[8px] font-semibold uppercase tracking-[0.28em] text-accent">
            Certificate of completion
          </p>
          <p className="mt-3 font-serif text-[26px] leading-tight text-brand">Amara Okafor</p>
          <div className="mt-1 h-[3px] w-16 rounded bg-[linear-gradient(90deg,#253819,#5B8446)]" />
          <p className="mt-3 text-[9px] uppercase tracking-[0.12em] text-ink-muted">
            has successfully completed
          </p>
          <p className="mt-1 text-[13px] font-semibold text-ink">Building a Career You Own</p>
          <div className="mt-6 flex items-end justify-between">
            <div>
              <div className="h-px w-24 bg-line-strong" />
              <p className="mt-1 text-[7px] uppercase tracking-[0.14em] text-ink-faint">Programme Director</p>
            </div>
            <p className="tabular text-[7px] tracking-[0.08em] text-ink-faint">FRV-C-2026-7K4M2QXB</p>
          </div>
        </div>
      </div>
      <div className="absolute -bottom-4 -right-3 rounded-lg border border-line bg-white px-3 py-2 shadow-sm">
        <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-faint">Verifiable</p>
        <p className="tabular text-[11px] text-ink-soft">frevo.org/verify</p>
      </div>
    </div>
  );
}

const steps = [
  {
    n: "01",
    title: "Register in a minute",
    body: "Pick a session and reserve your place. You get a confirmation email with the join link and a calendar file immediately.",
  },
  {
    n: "02",
    title: "Show up and take part",
    body: "Join live, ask questions, and download the worksheets. We track attendance automatically so you never chase a certificate.",
  },
  {
    n: "03",
    title: "Receive your certificate",
    body: "Attend the minimum time and your certificate is issued automatically — a PDF with a unique ID anyone can verify.",
  },
];

export default async function HomePage() {
  const [upcoming, stats, totalWebinars] = await Promise.all([
    getUpcomingWebinars(3),
    getPublicStats(),
    db.webinar.count({ where: { status: { in: ["published", "completed"] } } }),
  ]);

  const featured = upcoming[0];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line bg-page">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_85%_-10%,rgba(91,132,70,0.13),transparent_60%)]" />
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div>
            <Badge tone="brand" className="mb-5">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Live webinars · Verifiable certificates
            </Badge>
            <h1 className="text-[42px] font-semibold leading-[1.05] tracking-[-0.03em] text-brand sm:text-[54px]">
              Work free.
              <br />
              Grow beyond.
            </h1>
            <p className="mt-5 max-w-lg text-[16px] leading-relaxed text-ink-soft">
              FREVO runs focused live sessions for independent professionals — then issues a
              verifiable certificate the moment you qualify. No chasing, no paperwork.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <ButtonLink href="/webinars" size="lg">
                Browse upcoming sessions
                <span aria-hidden="true">→</span>
              </ButtonLink>
              <ButtonLink href="/verify" size="lg" variant="secondary">
                Verify a certificate
              </ButtonLink>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-line pt-6">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-faint">Sessions</dt>
                <dd className="tabular mt-1 text-[24px] font-semibold text-ink">{totalWebinars}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-faint">Participants</dt>
                <dd className="tabular mt-1 text-[24px] font-semibold text-ink">{stats.registrations}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-faint">Certificates</dt>
                <dd className="tabular mt-1 text-[24px] font-semibold text-ink">{stats.certificates}</dd>
              </div>
            </dl>
          </div>
          <div className="lg:pl-6">
            <CertificatePreview />
          </div>
        </div>
      </section>

      {/* Upcoming */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">Programme</p>
            <h2 className="mt-2 text-[26px] font-semibold tracking-[-0.01em] text-ink">Upcoming sessions</h2>
            <p className="mt-1.5 text-[13.5px] text-ink-muted">
              Small, practical sessions. Each one includes a live Q&amp;A and a certificate when you qualify.
            </p>
          </div>
          <Link href="/webinars" className="text-[13px] font-medium text-accent hover:text-brand">
            View all sessions →
          </Link>
        </div>

        {upcoming.length === 0 ? (
          <Card className="mt-8 px-6 py-12 text-center">
            <p className="text-sm font-semibold text-ink">The next programme is being scheduled</p>
            <p className="mt-1 text-[13px] text-ink-muted">
              Join the list and we&apos;ll email you as soon as new sessions are announced.
            </p>
            <ButtonLink href="/contact" className="mt-4" variant="secondary" size="sm">
              Get notified
            </ButtonLink>
          </Card>
        ) : (
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {upcoming.map((webinar) => (
              <Link key={webinar.id} href={`/webinars/${webinar.slug}`} className="group">
                <Card className="flex h-full flex-col p-5 transition-shadow group-hover:shadow-[0_18px_40px_-24px_rgba(37,56,25,0.4)]">
                  <div className="flex items-center justify-between">
                    <Badge tone="info">
                      {formatInZone(webinar.startsAt, webinar.timezone, { dateStyle: "medium" })}
                    </Badge>
                    <span className="tabular text-[12px] text-ink-faint">{webinar.durationMinutes} min</span>
                  </div>
                  <h3 className="mt-4 text-[17px] font-semibold leading-snug text-ink group-hover:text-brand">
                    {webinar.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 flex-1 text-[13px] leading-relaxed text-ink-muted">
                    {webinar.description}
                  </p>
                  <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
                    <div>
                      <p className="text-[12px] font-medium text-ink">{webinar.speakerName}</p>
                      <p className="text-[11px] text-ink-faint">{webinar.speakerTitle}</p>
                    </div>
                    <span className="text-[12px] font-medium text-accent">Register →</span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* How it works */}
      <section className="border-y border-line bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">How it works</p>
            <h2 className="mt-2 text-[26px] font-semibold tracking-[-0.01em] text-ink">
              From registration to certificate in three steps
            </h2>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map((step) => (
              <div key={step.n} className="rounded-xl border border-line bg-page p-6">
                <span className="tabular text-[12px] font-semibold tracking-[0.1em] text-accent">{step.n}</span>
                <h3 className="mt-3 text-[15px] font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Verification */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid items-center gap-10 rounded-2xl border border-line bg-[linear-gradient(120deg,#F2F6EF_0%,#FFFFFF_60%)] p-8 lg:grid-cols-[1.1fr_0.9fr] lg:p-12">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">Trust, built in</p>
            <h2 className="mt-2 text-[26px] font-semibold tracking-[-0.01em] text-brand">
              Every certificate carries a verifiable ID
            </h2>
            <p className="mt-3 max-w-lg text-[14px] leading-relaxed text-ink-soft">
              Each certificate is issued with a unique ID and a tamper-evident SHA-256 checksum.
              Employers can confirm a credential in seconds — no account required.
            </p>
            <ButtonLink href="/verify" className="mt-6" variant="primary">
              Verify a certificate
            </ButtonLink>
          </div>
          <div className="rounded-xl border border-line bg-white p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-faint">
              Verification record
            </p>
            <dl className="mt-4 space-y-3 text-[13px]">
              {[
                ["Certificate ID", "FRV-C-2026-7K4M2QXB"],
                ["Participant", "Amara Okafor"],
                ["Webinar", "Building a Career You Own"],
                ["Status", "Active"],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-4 border-b border-line pb-3 last:border-0 last:pb-0">
                  <dt className="text-ink-muted">{label}</dt>
                  <dd className={label === "Status" ? "font-medium text-success" : "tabular font-medium text-ink"}>
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {featured ? (
        <section className="mx-auto max-w-6xl px-5 pb-20">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-brand px-8 py-10 sm:flex-row sm:items-center">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C8D9BA]">
                Next session
              </p>
              <h2 className="mt-2 max-w-lg text-[24px] font-semibold text-white">{featured.title}</h2>
              <p className="mt-2 text-[13px] text-[#C8D9BA]">
                {formatInZone(featured.startsAt, featured.timezone)} · {featured.speakerName}
              </p>
            </div>
            <ButtonLink
              href={`/webinars/${featured.slug}`}
              size="lg"
              className="bg-white text-brand hover:bg-[#EEF0EC]"
            >
              Reserve your place
            </ButtonLink>
          </div>
        </section>
      ) : null}
    </>
  );
}
