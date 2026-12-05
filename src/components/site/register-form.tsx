"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Field, inputClass } from "@/components/ui/kit";

type Props = { webinarId: string; slug: string; disabled?: boolean; disabledReason?: string };

export function RegisterForm({ webinarId, slug, disabled, disabledReason }: Props) {
  const [state, setState] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [error, setError] = useState<string>("");
  const [result, setResult] = useState<{ code: string; duplicate: boolean } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;
    setState("submitting");
    setError("");
    setFieldErrors({});

    const form = new FormData(event.currentTarget);
    const payload = {
      webinarId,
      firstName: String(form.get("firstName") || "").trim(),
      lastName: String(form.get("lastName") || "").trim(),
      email: String(form.get("email") || "").trim(),
      consent: form.get("consent") === "on",
      company: String(form.get("company") || ""),
    };

    const localErrors: Record<string, string> = {};
    if (!payload.firstName) localErrors.firstName = "First name is required";
    if (!payload.lastName) localErrors.lastName = "Last name is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(payload.email)) localErrors.email = "Enter a valid email address";
    if (!payload.consent) localErrors.consent = "Please accept the privacy notice to register";
    if (Object.keys(localErrors).length) {
      setFieldErrors(localErrors);
      setState("idle");
      return;
    }

    try {
      const response = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await response.json();
      if (!response.ok || !json.ok) {
        setState("error");
        setError(json?.error?.message || "We could not complete your registration. Please try again.");
        if (json?.error?.fields) setFieldErrors(json.error.fields);
        return;
      }
      setResult({ code: json.data.code, duplicate: Boolean(json.data.duplicate) });
      setState("done");
    } catch {
      setState("error");
      setError("Network error — please check your connection and try again.");
    }
  }

  if (state === "done" && result) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-line bg-tint p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">You&apos;re registered</p>
          <p className="mt-2 text-sm text-ink-soft">
            {result.duplicate
              ? "You were already registered for this session, so we re-sent your confirmation email."
              : "A confirmation email is on its way. Keep your registration code safe — you can use it to look up your certificate."}
          </p>
          <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.12em] text-ink-faint">Registration code</p>
          <p className="mt-1 font-mono text-lg tracking-wide text-brand">{result.code}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href={`/verify?code=${encodeURIComponent(result.code)}`}
            className="inline-flex h-10 items-center rounded-lg border border-line-strong bg-white px-4 text-sm font-medium text-brand hover:bg-tint"
          >
            Check certificate status
          </Link>
          <Link href={`/webinars/${slug}`} className="inline-flex h-10 items-center px-2 text-sm text-ink-muted hover:text-brand">
            Back to session
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {disabled && (
        <div className="rounded-lg border border-line bg-muted-surface px-4 py-3 text-sm text-ink-soft">
          {disabledReason || "Registration is closed for this session."}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" htmlFor="firstName" error={fieldErrors.firstName}>
          <input id="firstName" name="firstName" className={inputClass} autoComplete="given-name" disabled={disabled} />
        </Field>
        <Field label="Last name" htmlFor="lastName" error={fieldErrors.lastName}>
          <input id="lastName" name="lastName" className={inputClass} autoComplete="family-name" disabled={disabled} />
        </Field>
      </div>

      <Field label="Email address" htmlFor="email" error={fieldErrors.email} hint="Your confirmation and certificate go to this address.">
        <input id="email" name="email" type="email" className={inputClass} autoComplete="email" disabled={disabled} />
      </Field>

      {/* Honeypot — hidden from people, catches naive bots. */}
      <div aria-hidden="true" className="hidden">
        <label htmlFor="company">Company</label>
        <input id="company" name="company" tabIndex={-1} autoComplete="off" />
      </div>

      <label className="flex items-start gap-3 text-sm text-ink-soft">
        <input type="checkbox" name="consent" className="mt-1 h-4 w-4 accent-[#253819]" disabled={disabled} />
        <span>
          I agree to the{" "}
          <Link href="/privacy" className="font-medium text-brand underline decoration-line-strong underline-offset-2">
            privacy notice
          </Link>{" "}
          and to receiving emails about this session.
        </span>
      </label>
      {fieldErrors.consent && <p className="text-xs text-danger">{fieldErrors.consent}</p>}

      {state === "error" && error && (
        <div className="rounded-lg border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger">{error}</div>
      )}

      <Button type="submit" disabled={disabled || state === "submitting"} className="w-full">
        {state === "submitting" ? "Registering…" : "Register for this webinar"}
      </Button>
      <p className="text-center text-xs text-ink-faint">
        Free to attend. One confirmation email, one reminder, and your certificate.
      </p>
    </form>
  );
}
