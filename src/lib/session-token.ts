import "server-only";

import { jwtVerify, SignJWT } from "jose";

// Signed (HS256) session token. Kept separate from src/lib/auth.ts so the
// proxy can verify sessions without pulling in bcrypt.

export const SESSION_COOKIE = "lifeos_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export class AuthConfigError extends Error {}

function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new AuthConfigError(
      "SESSION_SECRET must be set to at least 32 characters.",
    );
  }
  return new TextEncoder().encode(secret);
}

export function adminEmail(): string | null {
  return process.env.ADMIN_EMAIL?.trim().toLowerCase() || null;
}

export async function createSessionToken(email: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(email)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(secretKey());
}

/**
 * Returns the session for a valid, unexpired token issued to the current
 * ADMIN_EMAIL; otherwise null. Rotating SESSION_SECRET or changing ADMIN_EMAIL
 * signs everyone out.
 */
export async function verifySessionToken(
  token: string,
): Promise<{ email: string } | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      algorithms: ["HS256"],
    });
    const expected = adminEmail();
    if (!expected || payload.sub !== expected) return null;
    return { email: payload.sub };
  } catch {
    return null;
  }
}
