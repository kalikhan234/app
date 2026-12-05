import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/* ---------------------------------------------------------------- Logo --- */

export function LogoMark({ size = 34, tone = "brand" }: { size?: number; tone?: "brand" | "light" }) {
  const bg = tone === "brand" ? "#253819" : "#F7F8F5";
  const leaf = tone === "brand" ? "#C8D9BA" : "#253819";
  return (
    <svg width={size} height={size} viewBox="0 0 46 46" aria-hidden="true">
      <rect width="46" height="46" rx="11" fill={bg} />
      <path d="M14 32 C14 22, 22 14, 33 13 C33 24, 25 32, 14 32 Z" fill={leaf} />
      <path d="M15 33 L28 20" stroke={bg} strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

export function Wordmark({ tone = "brand", size = 34 }: { tone?: "brand" | "light"; size?: number }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark size={size} tone={tone} />
      <span
        className={cn(
          "text-[19px] font-bold tracking-[0.16em]",
          tone === "brand" ? "text-brand" : "text-white"
        )}
      >
        FREVO
      </span>
    </span>
  );
}

/* -------------------------------------------------------------- Button --- */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "accent";
type ButtonSize = "sm" | "md" | "lg";

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap";

const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-brand text-white hover:bg-brand-hover",
  secondary: "border border-line-strong bg-white text-ink hover:bg-tint",
  ghost: "text-ink-soft hover:bg-muted-surface hover:text-ink",
  danger: "border border-danger/25 bg-danger-soft text-danger hover:bg-danger/10",
  accent: "bg-accent text-white hover:bg-[#4d7339]",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-[15px]",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button className={cn(buttonBase, buttonVariants[variant], buttonSizes[size], className)} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <Link className={cn(buttonBase, buttonVariants[variant], buttonSizes[size], className)} {...props} />;
}

/* --------------------------------------------------------------- Badge --- */

export type BadgeTone =
  | "neutral"
  | "success"
  | "warning"
  | "danger"
  | "brand"
  | "info"
  | "ok"
  | "warn"
  | "muted";

const badgeTones: Record<BadgeTone, string> = {
  neutral: "bg-muted-surface text-ink-soft border-line",
  success: "bg-success-soft text-success border-success/20",
  warning: "bg-warning-soft text-warning border-warning/20",
  danger: "bg-danger-soft text-danger border-danger/20",
  brand: "bg-tint-strong text-brand border-brand/15",
  info: "bg-tint text-ink-soft border-line",
  ok: "bg-success-soft text-success border-success/20",
  warn: "bg-warning-soft text-warning border-warning/20",
  muted: "bg-muted-surface text-ink-soft border-line",
};

export function Badge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide",
        badgeTones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function statusTone(status: string): BadgeTone {
  switch (status) {
    case "published":
    case "sent":
    case "delivered":
    case "active":
    case "ready":
    case "approved":
    case "attended":
    case "completed":
      return "success";
    case "draft":
    case "pending":
    case "unknown":
    case "queued":
    case "scheduled":
    case "sending":
      return "warning";
    case "failed":
    case "bounced":
    case "complained":
    case "revoked":
    case "rejected":
    case "absent":
      return "danger";
    case "archived":
    case "cancelled":
    case "skipped":
      return "neutral";
    default:
      return "neutral";
  }
}

/* ---------------------------------------------------------------- Card --- */

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-xl border border-line bg-white", className)}>{children}</div>
  );
}

export function CardHeader({
  title,
  description,
  subtitle,
  action,
}: {
  title: ReactNode;
  description?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  const supporting = description ?? subtitle;
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
      <div>
        <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        {supporting ? <p className="mt-1 text-[13px] text-ink-muted">{supporting}</p> : null}
      </div>
      {action}
    </div>
  );
}

/* --------------------------------------------------------------- Forms --- */

export function Field({
  label,
  hint,
  error,
  required,
  htmlFor,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-[13px] font-medium text-ink">
        {label}
        {required ? <span className="ml-0.5 text-danger">*</span> : null}
      </label>
      {children}
      {hint && !error ? <p className="text-[12px] text-ink-faint">{hint}</p> : null}
      {error ? <p className="text-[12px] font-medium text-danger">{error}</p> : null}
    </div>
  );
}

export const inputClass =
  "w-full rounded-lg border border-line-strong bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-faint transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:bg-muted-surface";

export const selectClass = cn(inputClass, "appearance-none bg-[length:14px] pr-9");

export const textareaClass = cn(
  "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none",
  "placeholder:text-ink-faint focus:border-brand/60 focus:ring-2 focus:ring-brand/15"
);

/** Compact status badge used in admin tables. */
export function StatusPill({ status }: { status: string }) {
  return <Badge tone={statusTone(status)}>{status.replace(/_/g, " ")}</Badge>;
}

/* --------------------------------------------------------------- Empty --- */

export function EmptyState({
  title,
  description,
  body,
  action,
}: {
  title: string;
  description?: string;
  body?: string;
  action?: ReactNode;
}) {
  const supporting = description ?? body;
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-tint/40 px-6 py-14 text-center">
      <p className="text-sm font-semibold text-ink">{title}</p>
      {supporting ? <p className="mt-1 max-w-sm text-[13px] text-ink-muted">{supporting}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/* ---------------------------------------------------------------- Misc --- */

export function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-white px-5 py-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-ink-faint">{label}</p>
      <p className="tabular mt-2 text-[26px] font-semibold leading-none text-ink">{value}</p>
      {hint ? <p className="mt-2 text-[12px] text-ink-muted">{hint}</p> : null}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow ? (
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-accent">{eyebrow}</p>
        ) : null}
        <h1 className="text-[22px] font-semibold tracking-[-0.01em] text-ink">{title}</h1>
        {description ? <p className="mt-1.5 max-w-2xl text-[13.5px] text-ink-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
