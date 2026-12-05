"use client";

import { useState } from "react";
import { Button, Field, inputClass, textareaClass } from "@/components/ui/kit";
import { Spinner } from "@/components/site/register-form";
import { ERROR_FA } from "@/lib/fa";

export function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (state === "busy") return;
    setError(null);

    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = "نام خود را بنویسید.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) next.email = ERROR_FA.emailInvalid;
    if (form.message.trim().length < 10) next.message = "متن پیام باید دست‌کم ۱۰ حرف باشد.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setState("busy");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const payload = (await response.json().catch(() => null)) as
        | { ok: true }
        | { ok: false; error?: { fields?: Record<string, string> } }
        | null;

      if (!response.ok || !payload || payload.ok === false) {
        if (payload && payload.ok === false && payload.error?.fields) setErrors(payload.error.fields);
        setError(ERROR_FA.generic);
        setState("idle");
        return;
      }
      setState("sent");
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch {
      setError(ERROR_FA.network);
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div className="rounded-lg border border-success/25 bg-success-soft px-4 py-5">
        <p className="text-[13.5px] font-semibold text-success">پیام شما فرستاده شد.</p>
        <p className="mt-1.5 text-[12.5px] leading-[1.9] text-success/90">
          معمولاً در یک روز کاری پاسخ می‌دهیم.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="نام" htmlFor="c-name" error={errors.name}>
          <input
            id="c-name"
            className={inputClass}
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            autoComplete="name"
          />
        </Field>
        <Field label="ایمیل" htmlFor="c-email" error={errors.email}>
          <input
            id="c-email"
            type="email"
            className={inputClass}
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            autoComplete="email"
            dir="ltr"
          />
        </Field>
      </div>

      <Field label="موضوع" htmlFor="c-subject" hint="اختیاری">
        <input
          id="c-subject"
          className={inputClass}
          value={form.subject}
          onChange={(event) => setForm({ ...form, subject: event.target.value })}
        />
      </Field>

      <Field label="پیام" htmlFor="c-message" error={errors.message}>
        <textarea
          id="c-message"
          rows={5}
          className={textareaClass}
          value={form.message}
          onChange={(event) => setForm({ ...form, message: event.target.value })}
        />
      </Field>

      {error && (
        <div className="rounded-lg border border-warning/30 bg-warning-soft px-3 py-2.5 text-[12.5px] text-warning">
          {error}
        </div>
      )}

      <Button type="submit" disabled={state === "busy"}>
        {state === "busy" ? (
          <>
            <Spinner /> در حال ارسال…
          </>
        ) : (
          "فرستادن پیام"
        )}
      </Button>
    </form>
  );
}
