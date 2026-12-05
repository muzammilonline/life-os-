import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import {
  createSessionToken,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  verifySessionToken,
} from "@/lib/session-token";

// Data Access Layer for the owner session. Reading cookies makes the caller
// request-time, so components that use these must sit inside <Suspense>.

export const getSession = cache(async (): Promise<{ email: string } | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? verifySessionToken(token) : null;
});

/** Whether the visitor is the signed-in owner (home dashboard gating). */
export async function isOwner(): Promise<boolean> {
  return (await getSession()) !== null;
}

/**
 * Use at the top of every admin read and Server Action. The proxy redirects
 * signed-out visitors too, but authorization must not depend on it.
 */
export async function requireOwner(): Promise<{ email: string }> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return session;
}

export async function startSession(email: string): Promise<void> {
  const token = await createSessionToken(email);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
