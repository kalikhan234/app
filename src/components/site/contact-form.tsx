"use client";

import { useState } from "react";
import { Button, Field, inputClass } from "@/components/ui/kit";

export function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("sending");
    const form = new FormData(event.currentTarget);
    const payload = {
      name: String(form.get("name") || "").trim(),
      email: String(form.get("email") || "").trim(),
      message: String(form.get("message") || "").trim(),
      company: String(form.get("company") || ""),
    };
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await response.json();
      if (!response.ok || !json.ok) {
        setState("error");
        setMessage(json?.error?.message || "We could not send your message. Please try again.");
        return;
      }
      setState("sent");
    } catch {
      setState("error");
      setMessage("Network error — please try again.");
    }
  }

  if (state === "sent") {
    return (
      <div className="rounded-xl border border-line bg-tint p-6">
        <p className="text-sm font-semibold text-brand">Message received</p>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Thanks for reaching out. We have your note and will reply to the email address you provided within two working
          days.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name" htmlFor="name">
          <input id="name" name="name" className={inputClass} autoComplete="name" required />
        </Field>
        <Field label="Email address" htmlFor="email">
          <input id="email" name="email" type="email" className={inputClass} autoComplete="email" required />
        </Field>
      </div>
      <Field label="How can we help?" htmlFor="message" hint="Please include any certificate or registration IDs.">
        <textarea id="message" name="message" rows={6} className={inputClass} required minLength={10} />
      </Field>
      <div aria-hidden="true" className="hidden">
        <label htmlFor="company">Company</label>
        <input id="company" name="company" tabIndex={-1} autoComplete="off" />
      </div>
      {state === "error" && <p className="text-sm text-danger">{message}</p>}
      <Button type="submit" disabled={state === "sending"}>
        {state === "sending" ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
