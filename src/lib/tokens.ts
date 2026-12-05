import { createHmac, timingSafeEqual } from "crypto";

function secret(): string {
  return process.env.SESSION_SECRET || "frevo-dev-session-secret-change-me";
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

/** Time-limited token embedded in certificate emails. */
export function signDownloadToken(certificateId: string, ttlDays = 90): string {
  const exp = Date.now() + ttlDays * 24 * 60 * 60 * 1000;
  const payload = `${certificateId}.${exp}`;
  return `${exp}.${sign(payload)}`;
}

export function verifyDownloadToken(certificateId: string, token: string | null): boolean {
  if (!token) return false;
  const [expRaw, mac] = token.split(".");
  if (!expRaw || !mac) return false;
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  const expected = sign(`${certificateId}.${exp}`);
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function downloadUrlFor(certificateId: string, baseUrl: string): string {
  return `${baseUrl.replace(/\/$/, "")}/api/certificates/${certificateId}/download?token=${encodeURIComponent(
    signDownloadToken(certificateId)
  )}`;
}
