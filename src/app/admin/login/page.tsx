"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Wordmark, inputClass } from "@/components/ui/kit";

export default function AdminLoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      const json = await response.json();
      if (!response.ok || !json.ok) {
        setError(json?.error?.message || "Sign-in failed.");
        setBusy(false);
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Network error — please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-6 py-16">
      <div className="w-full max-w-sm">
        <div className="flex justify-center">
          <Wordmark />
        </div>
        <div className="mt-8 rounded-2xl border border-line bg-white p-7 shadow-[0_1px_2px_rgba(16,42,67,0.04),0_12px_32px_-16px_rgba(16,42,67,0.18)]">
          <h1 className="text-lg font-semibold tracking-[-0.01em] text-ink">Management sign-in</h1>
          <p className="mt-1 text-sm text-ink-muted">Administrators only. Sessions last eight hours.</p>
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-ink-soft">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="username"
                className={inputClass}
                placeholder="admin@frevo.org"
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-ink-soft">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                className={inputClass}
              />
            </div>
            {error && (
              <p role="alert" className="rounded-lg border border-danger/25 bg-danger-soft px-3 py-2 text-xs text-danger">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="h-10 w-full rounded-lg bg-brand text-sm font-medium text-white transition hover:bg-brand-hover disabled:opacity-60"
            >
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </div>
        <p className="mt-6 text-center text-xs text-ink-faint">
          Certificate data is private. Every administrative action is logged.
        </p>
      </div>
    </div>
  );
}
