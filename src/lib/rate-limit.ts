import { createHash } from "crypto";
import { db } from "@/lib/db";

export function ipHash(ip: string | null): string | null {
  if (!ip) return null;
  const salt = process.env.SESSION_SECRET || "frevo-ip-salt";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

/**
 * Fixed-window rate limiter. Returns { allowed, remaining, retryAfterSeconds }.
 * Backed by the database so it survives serverless instances.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number }> {
  const now = Math.floor(Date.now() / 1000);
  const windowStart = now - (now % windowSeconds);

  try {
    const row = await db.rateLimit.upsert({
      where: { key_windowStart: { key, windowStart } },
      create: { key, windowStart, count: 1 },
      update: { count: { increment: 1 } },
    });
    const remaining = Math.max(0, limit - row.count);
    return {
      allowed: row.count <= limit,
      remaining,
      retryAfterSeconds: windowStart + windowSeconds - now,
    };
  } catch {
    // Never block legitimate traffic if the limiter store is unavailable.
    return { allowed: true, remaining: limit, retryAfterSeconds: 0 };
  }
}

export async function cleanupRateLimits(): Promise<void> {
  const cutoff = Math.floor(Date.now() / 1000) - 60 * 60 * 24;
  await db.rateLimit.deleteMany({ where: { windowStart: { lt: cutoff } } });
}

/** Best-effort client IP from proxy headers. */
export function clientIp(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip") ?? request.headers.get("cf-connecting-ip") ?? null;
}

/** Convenience wrapper used by public endpoints. */
export async function enforceRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number }> {
  return rateLimit(key, limit, windowSeconds);
}
