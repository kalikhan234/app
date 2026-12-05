export type SendResult =
  | { ok: true; providerId: string; provider: string }
  | { ok: false; error: string; provider: string; retryable: boolean };

export function emailProvider(): "resend" | "console" {
  return process.env.RESEND_API_KEY ? "resend" : "console";
}

export function isLiveEmail(): boolean {
  return emailProvider() === "resend";
}

/**
 * Send one email. When RESEND_API_KEY is configured the message goes to Resend;
 * otherwise it is recorded by the queue as a simulated delivery so the whole
 * pipeline (statuses, retries, history) stays observable without a provider.
 */
export async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  fromName: string;
  fromEmail: string;
  replyTo?: string;
  idempotencyKey?: string;
}): Promise<SendResult> {
  const provider = emailProvider();

  if (provider === "console") {
    // Simulation: no network call, deterministic provider id.
    return {
      ok: true,
      providerId: `sim_${params.idempotencyKey ?? Date.now().toString(36)}`,
      provider: "console",
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        ...(params.idempotencyKey ? { "Idempotency-Key": params.idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from: `${params.fromName} <${params.fromEmail}>`,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        text: params.text,
        ...(params.replyTo ? { reply_to: params.replyTo } : {}),
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      const retryable = res.status === 429 || res.status >= 500;
      return { ok: false, error: `Resend ${res.status}: ${body.slice(0, 300)}`, provider, retryable };
    }
    const json = (await res.json()) as { id?: string };
    return { ok: true, providerId: json.id ?? "unknown", provider };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Network error",
      provider,
      retryable: true,
    };
  }
}
