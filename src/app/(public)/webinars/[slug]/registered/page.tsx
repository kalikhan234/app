import Link from "next/link";
import { Badge, Card } from "@/components/ui/kit";

export const metadata = { title: "Registration received" };

export default function RegisteredPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-20">
      <Card className="p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-tint-strong">
          <svg viewBox="0 0 24 24" className="h-7 w-7 text-brand" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 12.5l5 5L20 6.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <Badge tone="success" className="mt-5">
          You&apos;re on the list
        </Badge>
        <h1 className="mt-4 text-2xl font-semibold tracking-[-0.01em] text-ink">Registration complete</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
          Check your inbox for the confirmation email. It includes your registration code, the joining link, and the
          times in your timezone.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/webinars"
            className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover"
          >
            Browse more webinars
          </Link>
          <Link
            href="/verify"
            className="inline-flex h-10 items-center rounded-lg border border-line-strong bg-white px-4 text-sm font-medium text-brand hover:bg-tint"
          >
            Verify a certificate
          </Link>
        </div>
      </Card>
    </div>
  );
}
