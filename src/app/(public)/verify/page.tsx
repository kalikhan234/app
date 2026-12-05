import Link from "next/link";
import { Badge, Card, Field, inputClass } from "@/components/ui/kit";
import { db } from "@/lib/db";
import { formatInZone } from "@/lib/dates";
import { normalizeEmail } from "@/lib/ids";

export const dynamic = "force-dynamic";
export const metadata = { title: "Verify a certificate" };

type Lookup =
  | { kind: "none" }
  | { kind: "not_found"; query: string }
  | {
      kind: "certificate";
      certificate: {
        certificateId: string;
        participantName: string;
        webinarTitle: string;
        issueDate: Date;
        status: string;
        sha256: string;
        timezone: string;
        webinarSlug: string;
        revokedReason: string | null;
      };
    }
  | { kind: "pending"; code: string; webinarTitle: string; webinarSlug: string; status: string };

async function lookup(rawCode: string | undefined, rawCert: string | undefined): Promise<Lookup> {
  const certId = rawCert?.trim().toUpperCase();
  if (certId) {
    const certificate = await db.certificate.findUnique({
      where: { certificateId: certId },
      include: { webinar: true },
    });
    if (!certificate) return { kind: "not_found", query: certId };
    return {
      kind: "certificate",
      certificate: {
        certificateId: certificate.certificateId,
        participantName: certificate.participantName,
        webinarTitle: certificate.webinarTitle,
        issueDate: certificate.issueDate,
        status: certificate.status,
        sha256: certificate.sha256,
        timezone: certificate.webinar.timezone,
        webinarSlug: certificate.webinar.slug,
        revokedReason: certificate.revokeReason,
      },
    };
  }

  const code = rawCode?.trim().toUpperCase();
  if (code) {
    const registration = await db.registration.findUnique({
      where: { code },
      include: { webinar: true, certificate: true },
    });
    if (!registration) return { kind: "not_found", query: code };
    if (registration.certificate) {
      return {
        kind: "certificate",
        certificate: {
          certificateId: registration.certificate.certificateId,
          participantName: registration.certificate.participantName,
          webinarTitle: registration.certificate.webinarTitle,
          issueDate: registration.certificate.issueDate,
          status: registration.certificate.status,
          sha256: registration.certificate.sha256,
          timezone: registration.webinar.timezone,
          webinarSlug: registration.webinar.slug,
          revokedReason: registration.certificate.revokeReason,
        },
      };
    }
    return {
      kind: "pending",
      code: registration.code,
      webinarTitle: registration.webinar.title,
      webinarSlug: registration.webinar.slug,
      status: registration.attendanceStatus,
    };
  }

  return { kind: "none" };
}

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; cert?: string }>;
}) {
  const params = await searchParams;
  const result = await lookup(params.code, params.cert);

  return (
    <div className="mx-auto max-w-3xl px-6 py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Certificate verification</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-[-0.02em] text-ink">Check a FREVO certificate</h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">
        Every certificate carries a unique ID. Enter it below, or use the registration code from your confirmation
        email, to confirm that a certificate is genuine and still active.
      </p>

      <Card className="mt-8 p-6">
        <form method="get" action="/verify" className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <Field label="Certificate ID or registration code" htmlFor="cert" hint="Example: FRV-C-2026-7K2M9QRT or FRV-R-4HGT8WQZ">
            <input
              id="cert"
              name="cert"
              defaultValue={params.cert || params.code || ""}
              className={inputClass}
              placeholder="FRV-C-2026-XXXXXXXX"
              autoComplete="off"
            />
          </Field>
          <button
            type="submit"
            className="h-10 rounded-lg bg-brand px-5 text-sm font-medium text-white transition hover:bg-brand-hover"
          >
            Verify
          </button>
        </form>
      </Card>

      {result.kind === "not_found" && (
        <div className="mt-6 rounded-xl border border-warning/30 bg-warning-soft px-5 py-4">
          <p className="text-sm font-semibold text-warning">No certificate found for “{result.query}”</p>
          <p className="mt-1 text-sm text-ink-soft">
            Check for typos — the IDs use digits and letters without I, L, O or U. If it still fails,{" "}
            <Link href="/contact" className="font-medium text-brand underline decoration-line-strong underline-offset-2">
              contact support
            </Link>
            .
          </p>
        </div>
      )}

      {result.kind === "pending" && (
        <Card className="mt-6 p-6">
          <Badge tone="warning">No certificate issued yet</Badge>
          <p className="mt-3 text-sm text-ink-soft">
            Registration <span className="font-mono text-ink">{result.code}</span> is valid for{" "}
            <span className="font-medium text-ink">{result.webinarTitle}</span>, but no certificate has been issued.
            Certificates are issued after the session once attendance is confirmed.
          </p>
          <Link href={`/webinars/${result.webinarSlug}`} className="mt-4 inline-block text-sm font-medium text-brand underline decoration-line-strong underline-offset-2">
            View the webinar
          </Link>
        </Card>
      )}

      {result.kind === "certificate" && (
        <Card className="mt-6 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-tint px-6 py-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">Certificate record</p>
              <p className="mt-1 font-mono text-sm text-brand">{result.certificate.certificateId}</p>
            </div>
            <Badge tone={result.certificate.status === "active" ? "success" : "danger"}>
              {result.certificate.status === "active" ? "Active · genuine" : result.certificate.status === "revoked" ? "Revoked" : "Superseded"}
            </Badge>
          </div>
          <dl className="grid gap-x-8 gap-y-5 px-6 py-6 sm:grid-cols-2">
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-faint">Awarded to</dt>
              <dd className="mt-1 text-lg font-semibold text-ink">{result.certificate.participantName}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-faint">Webinar</dt>
              <dd className="mt-1 text-sm font-medium text-ink">{result.certificate.webinarTitle}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-faint">Issue date</dt>
              <dd className="mt-1 text-sm text-ink-soft">{formatInZone(result.certificate.issueDate, result.certificate.timezone, { dateStyle: "long", timeStyle: undefined })}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-faint">Document fingerprint</dt>
              <dd className="mt-1 break-all font-mono text-[11px] leading-relaxed text-ink-muted">
                {result.certificate.sha256.slice(0, 32)}…
              </dd>
            </div>
            {result.certificate.status !== "active" && result.certificate.revokedReason && (
              <div className="sm:col-span-2">
                <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-faint">Revocation reason</dt>
                <dd className="mt-1 text-sm text-danger">{result.certificate.revokedReason}</dd>
              </div>
            )}
          </dl>
          <div className="border-t border-line px-6 py-4 text-xs text-ink-muted">
            Certificate holders can download the PDF from their certificate email. Need a copy?{" "}
            <Link href="/contact" className="font-medium text-brand underline decoration-line-strong underline-offset-2">
              Contact support
            </Link>{" "}
            with this certificate ID.
          </div>
        </Card>
      )}
    </div>
  );
}

export function normaliseQuery(value: string): string {
  return normalizeEmail(value);
}
