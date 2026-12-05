import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";

import bcrypt from "bcryptjs";

import { adminEmail, AuthConfigError } from "@/lib/session-token";

/**
 * ADMIN_PASSWORD_HASH is stored base64-encoded (as printed by
 * `pnpm hash-password`), because a raw bcrypt hash contains `$` characters that
 * .env variable expansion would mangle. A raw `$2…` hash is accepted too.
 */
function adminPasswordHash(): string | null {
  const raw = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (!raw) return null;
  const hash = raw.startsWith("$2")
    ? raw
    : Buffer.from(raw, "base64").toString("utf8");
  return hash.startsWith("$2") ? hash : null;
}

function sameText(a: string, b: string): boolean {
  const digest = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(digest(a), digest(b));
}

/** Throws AuthConfigError when the admin credentials aren't configured. */
export async function verifyCredentials(
  email: string,
  password: string,
): Promise<boolean> {
  const expectedEmail = adminEmail();
  const hash = adminPasswordHash();
  if (!expectedEmail || !hash) {
    throw new AuthConfigError(
      "ADMIN_EMAIL and ADMIN_PASSWORD_HASH must be set.",
    );
  }
  // Always run the bcrypt comparison so a wrong email costs the same time.
  const passwordOk = await bcrypt.compare(password, hash);
  const emailOk = sameText(email.trim().toLowerCase(), expectedEmail);
  return passwordOk && emailOk;
}
