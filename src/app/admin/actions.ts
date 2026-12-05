"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { verifyCredentials } from "@/lib/auth";
import { endSession, startSession } from "@/lib/session";
import { AuthConfigError } from "@/lib/session-token";

export type LoginState = { error: string; email: string } | null;

const loginInput = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(200),
  next: z.string().max(500).optional(),
});

/** Only same-site /admin paths, so `?next=` can't become an open redirect. */
function safeNext(next: string | undefined): string {
  if (
    next &&
    next.startsWith("/admin") &&
    !next.startsWith("//") &&
    !next.includes("\\")
  ) {
    return next;
  }
  return "/admin";
}

export async function login(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const parsed = loginInput.safeParse({
    email,
    password: formData.get("password"),
    next: formData.get("next") || undefined,
  });
  if (!parsed.success)
    return { error: "Enter a valid email and password.", email };

  let ok: boolean;
  try {
    ok = await verifyCredentials(parsed.data.email, parsed.data.password);
  } catch (error) {
    if (error instanceof AuthConfigError) {
      return {
        error:
          "Admin login isn't configured. Set ADMIN_EMAIL, ADMIN_PASSWORD_HASH and SESSION_SECRET in .env.local.",
        email,
      };
    }
    throw error;
  }

  if (!ok) {
    // Slow down guessing a little on top of bcrypt's cost.
    await new Promise((resolve) => setTimeout(resolve, 600));
    return { error: "Incorrect email or password.", email };
  }

  try {
    await startSession(parsed.data.email.trim().toLowerCase());
  } catch (error) {
    if (error instanceof AuthConfigError)
      return { error: error.message, email };
    throw error;
  }
  redirect(safeNext(parsed.data.next));
}

export async function logout(): Promise<void> {
  await endSession();
  redirect("/admin/login");
}
