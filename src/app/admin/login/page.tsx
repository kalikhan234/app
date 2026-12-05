"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Field, Wordmark, inputClass } from "@/components/ui/kit";
import { ERROR_FA } from "@/lib/fa";

export default function AdminLoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");

    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      const json = await response.json().catch(() => null);

      if (!response.ok || !json?.ok) {
        if (response.status === 429) setError("تلاش‌های ورود بیش از حد بود. چند دقیقه بعد دوباره امتحان کنید.");
        else if (response.status === 401) setError("ایمیل یا رمز عبور درست نیست.");
        else if (response.status === 422) setError("ایمیل و رمز عبور را وارد کنید.");
        else setError(ERROR_FA.generic);
        setBusy(false);
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError(ERROR_FA.network);
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-5 py-14">
      <div className="w-full max-w-sm">
        <div className="flex justify-center">
          <Wordmark />
        </div>

        <div className="mt-7 rounded-2xl border border-line bg-surface p-6 shadow-[0_1px_2px_rgba(16,42,67,0.04),0_12px_32px_-16px_rgba(16,42,67,0.18)]">
          <h1 className="text-[17px] font-semibold text-ink">ورود به پنل مدیریت</h1>
          <p className="mt-1 text-[12.5px] leading-[1.9] text-ink-muted">
            این بخش برای مدیران فریوو است. هر ورود هشت ساعت معتبر می‌ماند.
          </p>

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <Field label="ایمیل" htmlFor="email">
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="username"
                className={inputClass}
                placeholder="admin@frevo.org"
                dir="ltr"
              />
            </Field>

            <Field label="رمز عبور" htmlFor="password">
              <input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                className={inputClass}
                dir="ltr"
              />
            </Field>

            {error && (
              <p role="alert" className="rounded-lg border border-danger/25 bg-danger-soft px-3 py-2 text-[12.5px] leading-relaxed text-danger">
                {error}
              </p>
            )}

            <Button type="submit" disabled={busy} className="w-full">
              {busy ? "در حال ورود…" : "ورود"}
            </Button>
          </form>
        </div>

        <p className="mt-5 text-center text-[11.5px] leading-[1.9] text-ink-faint">
          اطلاعات گواهی‌نامه‌ها محرمانه است و همه کارهای مدیریتی ثبت می‌شود.
        </p>
      </div>
    </div>
  );
}
