import { randomBytes } from "crypto";

// Crockford base32: no I, L, O, U to avoid transcription errors.
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export function crockford(length: number): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[bytes[i] % 32];
  return out;
}

/** Human-readable registration code: FRV-R-XXXXXXXX */
export function newRegistrationId(): string {
  return `FRV-R-${crockford(8)}`;
}

/** Certificate ID: FRV-C-YYYY-XXXXXXXX (year = issue year) */
export function newCertificateId(issueDate: Date): string {
  return `FRV-C-${issueDate.getUTCFullYear()}-${crockford(8)}`;
}

export function newPublicToken(): string {
  return randomBytes(18).toString("base64url");
}

/** Normalise an email for uniqueness + suppression checks. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}
