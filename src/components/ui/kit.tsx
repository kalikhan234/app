import Link from "next/link";
import type { ReactNode } from "react";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/* ---------------------------------- logo ---------------------------------- */

export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-flex items-center justify-center rounded-[9px] bg-brand text-white"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 24 24" width={size * 0.56} height={size * 0.56} fill="none" aria-hidden>
        <path d="M6 18V6h9.5a3.5 3.5 0 0 1 0 7H9.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="7.4" cy="18" r="1.9" fill="currentColor" />
      </svg>
    </span>
  );
}

export function Wordmark({ size = 30 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="flex flex-col leading-none">
        <span className="text-[15px] font-bold text-brand">فریوو</span>
        <span className="mt-1 text-[10px] font-medium text-ink-faint">FREVO</span>
      </span>
    </span>
  );
}

/* --------------------------------- badges --------------------------------- */

export type Tone = "brand" | "neutral" | "success" | "warning" | "danger" | "accent";

const TONE_CLASS: Record<Tone, string> = {
  brand: "bg-tint-strong text-brand",
  accent: "bg-tint text-accent",
  neutral: "bg-muted-surface text-ink-soft",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium leading-none",
        TONE_CLASS[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

/** Maps any domain status string to a colour tone. */
export function statusTone(status: string): Tone {
  switch (status) {
    case "published":
    case "confirmed":
    case "approved":
    case "attended":
    case "active":
    case "sent":
    case "generated":
    case "ready":
      return "success";
    case "draft":
    case "pending":
    case "unknown":
    case "queued":
    case "generating":
      return "warning";
    case "cancelled":
    case "rejected":
    case "absent":
    case "revoked":
    case "failed":
    case "superseded":
      return "danger";
    case "completed":
      return "brand";
    default:
      return "neutral";
  }
}

export function StatusPill({ status, label }: { status: string; label: string }) {
  return <Badge tone={statusTone(status)}>{label}</Badge>;
}

/* --------------------------------- surfaces -------------------------------- */

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border border-line bg-surface", className)}>{children}</section>
  );
}

export function CardHeader({
  title,
  description,
  action,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
      <div>
        <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        {description && <p className="mt-1 text-[12.5px] leading-relaxed text-ink-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-muted-surface text-ink-faint">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden>
          <path d="M4 7h16M4 12h10M4 17h7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </div>
      <p className="text-sm font-semibold text-ink">{title}</p>
      {body && <p className="mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-ink-muted">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: Tone;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="text-[11.5px] font-medium text-ink-muted">{label}</p>
      <p
        className={cn(
          "fa-num mt-2 text-2xl font-bold leading-none",
          tone === "danger" ? "text-danger" : tone === "warning" ? "text-warning" : "text-ink"
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-2 text-[11.5px] leading-relaxed text-ink-faint">{hint}</p>}
    </div>
  );
}

/* --------------------------------- buttons -------------------------------- */

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "quiet";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-brand text-white hover:bg-brand-hover",
  secondary: "border border-line-strong bg-surface text-ink hover:bg-muted-surface",
  ghost: "border border-line bg-transparent text-ink-soft hover:bg-muted-surface",
  danger: "border border-danger/25 bg-danger-soft text-danger hover:bg-danger/10",
  quiet: "text-ink-muted hover:text-brand",
};

const BASE =
  "inline-flex items-center justify-center gap-1.5 rounded-lg text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-55";

export function Button({
  children,
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: "sm" | "md";
}) {
  return (
    <button
      {...props}
      className={cn(BASE, VARIANTS[variant], size === "sm" ? "h-8 px-3" : "h-10 px-4", className)}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  children,
  href,
  variant = "primary",
  size = "md",
  className,
  prefetch,
}: {
  children: ReactNode;
  href: string;
  variant?: ButtonVariant;
  size?: "sm" | "md";
  className?: string;
  prefetch?: boolean;
}) {
  return (
    <Link
      href={href}
      prefetch={prefetch}
      className={cn(BASE, VARIANTS[variant], size === "sm" ? "h-8 px-3" : "h-10 px-4", className)}
    >
      {children}
    </Link>
  );
}

/* ---------------------------------- forms --------------------------------- */

export const inputClass =
  "h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-[13.5px] text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:bg-muted-surface";

export const selectClass =
  "h-10 w-full rounded-lg border border-line-strong bg-surface px-2.5 text-[13.5px] text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

export const textareaClass =
  "w-full rounded-lg border border-line-strong bg-surface px-3 py-2.5 text-[13.5px] leading-relaxed text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-[12.5px] font-medium text-ink">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-[11.5px] leading-relaxed text-ink-faint">{hint}</p>}
      {error && <p className="text-[11.5px] font-medium text-danger">{error}</p>}
    </div>
  );
}
