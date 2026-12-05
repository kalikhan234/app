"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, inputClass } from "@/components/ui/kit";
import { ERROR_FA } from "@/lib/fa";

type Props = {
  webinarId: string;
  slug: string;
  seatsLeft: number | null;
};

type Draft = { firstName: string; lastName: string; email: string };

/**
 * Registration form — three fields only, no account needed.
 * Built for slow connections: the draft is kept in localStorage, a failed
 * request shows a retry button instead of losing the input.
 */
export function RegisterForm({ webinarId, slug, seatsLeft }: Props) {
  const router = useRouter();
  const storageKey = `frevo:draft:${slug}`;
  const [form, setForm] = useState<Draft>({ firstName: "", lastName: "", email: "" });
  const [consent, setConsent] = useState(false);
  const [company, setCompany] = useState(""); // honeypot
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const restored = useRef(false);

  // Restore an unfinished draft once, so a dropped connection does not lose work.
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return;
      const draft = JSON.parse(raw) as Partial<Draft>;
      setForm((prev) => ({
        firstName: draft.firstName ?? prev.firstName,
        lastName: draft.lastName ?? prev.lastName,
        email: draft.email ?? prev.email,
      }));
    } catch {
      /* ignore a corrupt draft */
    }
  }, [storageKey]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(form));
      } catch {
        /* storage may be disabled */
      }
    }, 400);
    return () => window.clearTimeout(id);
  }, [form, storageKey]);

  function update(key: keyof Draft, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setMessage(null);

    const next: Record<string, string> = {};
    if (!form.firstName.trim()) next.firstName = ERROR_FA.firstName;
    if (!form.lastName.trim()) next.lastName = ERROR_FA.lastName;
    if (!form.email.trim()) next.email = ERROR_FA.email;
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) next.email = ERROR_FA.emailInvalid;
    if (!consent) next.consent = ERROR_FA.consent;
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setBusy(true);
    try {
      const response = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          webinarId,
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim(),
          consent: true,
          company,
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | { ok: true; data: { code: string; duplicate: boolean } }
        | { ok: false; error: { code: string; message: string; fields?: Record<string, string> } }
        | null;

      if (!response.ok || !payload || payload.ok === false) {
        const fieldErrors = payload && payload.ok === false ? payload.error.fields : undefined;
        if (fieldErrors) setErrors(fieldErrors);
        const code = payload && payload.ok === false ? payload.error.code : "unknown";
        setMessage(
          code === "rate_limited"
            ? "تعداد درخواست‌ها زیاد بود. لطفاً چند دقیقه بعد دوباره تلاش کنید."
            : code === "already_registered"
              ? "با این ایمیل قبلاً در این وبینار ثبت‌نام شده‌اید."
              : code === "capacity_full"
                ? "ظرفیت این وبینار پر شده است و نام شما در فهرست انتظار قرار گرفت."
                : (payload && payload.ok === false && payload.error.message) || ERROR_FA.generic
        );
        return;
      }

      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        /* ignore */
      }
      router.push(`/webinars/${slug}/registered?code=${encodeURIComponent(payload.data.code)}`);
    } catch {
      setMessage(ERROR_FA.network);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="نام" htmlFor="firstName" error={errors.firstName}>
          <input
            id="firstName"
            name="firstName"
            className={inputClass}
            value={form.firstName}
            onChange={(event) => update("firstName", event.target.value)}
            autoComplete="given-name"
            placeholder="سودیس"
            dir="rtl"
          />
        </Field>
        <Field label="تخلص" htmlFor="lastName" error={errors.lastName}>
          <input
            id="lastName"
            name="lastName"
            className={inputClass}
            value={form.lastName}
            onChange={(event) => update("lastName", event.target.value)}
            autoComplete="family-name"
            placeholder="وحیدی"
            dir="rtl"
          />
        </Field>
      </div>

      <Field
        label="ایمیل"
        htmlFor="email"
        hint="لینک ورود به وبینار و گواهی‌نامه به همین ایمیل فرستاده می‌شود."
        error={errors.email}
      >
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          className={inputClass}
          value={form.email}
          onChange={(event) => update("email", event.target.value)}
          autoComplete="email"
          placeholder="name@example.com"
          dir="ltr"
        />
      </Field>

      {/* Honeypot: hidden from people, filled by bots. */}
      <div className="absolute h-0 w-0 overflow-hidden opacity-0" aria-hidden>
        <label htmlFor="company">شرکت</label>
        <input id="company" name="company" tabIndex={-1} value={company} onChange={(event) => setCompany(event.target.value)} />
      </div>

      <label className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-ink-soft">
        <input
          type="checkbox"
          checked={consent}
          onChange={(event) => {
            setConsent(event.target.checked);
            setErrors((prev) => ({ ...prev, consent: "" }));
          }}
          className="mt-0.5 h-4 w-4 rounded border-line-strong accent-[var(--brand)]"
        />
        <span>
          با ثبت‌نام، با نگهداری نام و ایمیل خود برای ارسال اطلاعات وبینار و گواهی‌نامه موافقم.
        </span>
      </label>
      {errors.consent && <p className="text-[11.5px] font-medium text-danger">{errors.consent}</p>}

      {message && (
        <div className="rounded-lg border border-warning/30 bg-warning-soft px-3 py-2.5 text-[12.5px] leading-relaxed text-warning">
          {message}
        </div>
      )}

      <Button type="submit" disabled={busy} className="w-full sm:w-auto">
        {busy ? (
          <>
            <Spinner /> در حال ثبت…
          </>
        ) : (
          "ثبت‌نام در وبینار"
        )}
      </Button>

      {seatsLeft !== null && seatsLeft <= 10 && seatsLeft > 0 && (
        <p className="text-[12px] text-warning">تنها {seatsLeft} جای خالی مانده است.</p>
      )}
    </form>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
    />
  );
}
