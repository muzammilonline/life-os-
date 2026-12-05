import { createHash, timingSafeEqual } from "node:crypto";

import { runReminders } from "@/lib/notify/reminders";

// Sends due reminders. Call with `Authorization: Bearer $CRON_SECRET`:
//   - Vercel Cron sends GET with that header automatically (see vercel.json).
//   - Any other scheduler can use GET or POST.
// Add ?dryRun=1 to list what's due without claiming or sending anything.

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const digest = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(
    digest(request.headers.get("authorization") ?? ""),
    digest(`Bearer ${secret}`),
  );
}

async function handle(request: Request): Promise<Response> {
  if (!process.env.CRON_SECRET) {
    return Response.json({ error: "CRON_SECRET is not set" }, { status: 500 });
  }
  if (!authorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const dryRun = new URL(request.url).searchParams.get("dryRun") === "1";
  try {
    return Response.json(await runReminders({ dryRun }));
  } catch (error) {
    console.error("[cron] reminders failed", error);
    return Response.json({ error: "Reminder run failed" }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
