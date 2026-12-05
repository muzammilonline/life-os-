import "server-only";

import { and, eq, lt, sql } from "drizzle-orm";

import { db } from "@/db";
import { notificationLog } from "@/db/schema";
import { emailConfigured, sendEmail } from "@/lib/notify/email";
import { sendSms, smsConfigured } from "@/lib/notify/sms";
import { formatInstant, ownerTimeZone } from "@/lib/time";

/**
 * Reminder engine, run by /api/cron/reminders.
 *
 * 1. Find occurrences due in the window (now − LOOKBACK, now + LOOKAHEAD]:
 *    recurring food/medicine times are expanded per local calendar day in
 *    OWNER_TIMEZONE; appointments fire `remind_minutes_before` their start.
 * 2. For each occurrence × channel, *claim* it with one atomic INSERT … ON
 *    CONFLICT on notification_log's unique key. Only the run that inserts the
 *    row (or re-claims a `failed` one with attempts left) gets it back, so
 *    overlapping or repeated runs never send twice.
 * 3. Send, then mark the row `sent` or `failed`.
 *
 * A row left `pending` (the process died mid-send) is never retried: a missed
 * reminder is better than a duplicate one.
 */

const LOOKBACK_MINUTES = 15; // tolerate late or skipped cron runs
const LOOKAHEAD_MINUTES = 1; // tolerate a run that starts slightly early
const MAX_ATTEMPTS = 3;

type Channel = "email" | "sms";
type SourceType = "food" | "medicine_dose" | "appointment";

type DueRow = {
  source_type: SourceType;
  source_id: string;
  occurrence_at: string | Date;
  channels: Channel[] | string;
  title: string;
  subtitle: string | null;
  detail: string | null;
  starts_at: string | Date;
  remind_minutes: number | null;
};

export type ReminderResult = {
  sourceType: SourceType;
  sourceId: string;
  occurrenceAt: string;
  channel: Channel;
  status: "sent" | "failed" | "already-handled" | "skipped" | "due";
  error?: string;
};

export type ReminderSummary = {
  ranAt: string;
  timeZone: string;
  dryRun: boolean;
  window: { minutesBack: number; minutesAhead: number };
  due: number;
  sent: number;
  failed: number;
  results: ReminderResult[];
};

/** Postgres text[] literal ("{email,sms}") or array → array. */
function parseChannels(value: Channel[] | string): Channel[] {
  if (Array.isArray(value)) return value;
  return value
    .replace(/^{|}$/g, "")
    .split(",")
    .filter((c): c is Channel => c === "email" || c === "sms");
}

async function findDue(tz: string): Promise<DueRow[]> {
  const result = await db.execute<DueRow>(sql`
    WITH local_days AS (
      -- yesterday, today and tomorrow in the owner's timezone, so a window that
      -- crosses midnight still finds its occurrences
      SELECT d::date AS local_date
      FROM generate_series(
        (now() AT TIME ZONE ${tz})::date - 1,
        (now() AT TIME ZONE ${tz})::date + 1,
        interval '1 day'
      ) AS d
    ),
    due AS (
      SELECT
        'food' AS source_type,
        f.id AS source_id,
        (ld.local_date + f.time_of_day) AT TIME ZONE ${tz} AS occurrence_at,
        f.channels::text[] AS channels,
        f.name AS title,
        f.meal::text AS subtitle,
        f.notes AS detail,
        (ld.local_date + f.time_of_day) AT TIME ZONE ${tz} AS starts_at,
        NULL::int AS remind_minutes
      FROM food_routines f
      CROSS JOIN local_days ld
      WHERE f.active
        AND cardinality(f.channels) > 0
        AND EXTRACT(DOW FROM ld.local_date)::smallint = ANY (f.days_of_week)

      UNION ALL

      SELECT
        'medicine_dose',
        md.id,
        (ld.local_date + md.time_of_day) AT TIME ZONE ${tz},
        m.channels::text[],
        m.name,
        m.dosage,
        m.instructions,
        (ld.local_date + md.time_of_day) AT TIME ZONE ${tz},
        NULL::int
      FROM medicine_doses md
      JOIN medicines m ON m.id = md.medicine_id
      CROSS JOIN local_days ld
      WHERE m.active
        AND cardinality(m.channels) > 0
        AND EXTRACT(DOW FROM ld.local_date)::smallint = ANY (md.days_of_week)
        AND m.start_date <= ld.local_date
        AND (m.end_date IS NULL OR m.end_date >= ld.local_date)

      UNION ALL

      SELECT
        'appointment',
        a.id,
        a.starts_at - make_interval(mins => a.remind_minutes_before),
        a.channels::text[],
        a.title,
        a.kind::text,
        a.location,
        a.starts_at,
        a.remind_minutes_before
      FROM appointments a
      WHERE a.status = 'scheduled'
        AND cardinality(a.channels) > 0
    )
    SELECT * FROM due
    WHERE occurrence_at > now() - make_interval(mins => ${LOOKBACK_MINUTES})
      AND occurrence_at <= now() + make_interval(mins => ${LOOKAHEAD_MINUTES})
    ORDER BY occurrence_at
  `);
  return result.rows;
}

/** Atomically claims an occurrence × channel. Returns the log id, or null. */
async function claim(
  row: DueRow,
  occurrenceAt: Date,
  channel: Channel,
): Promise<string | null> {
  const [claimed] = await db
    .insert(notificationLog)
    .values({
      sourceType: row.source_type,
      sourceId: row.source_id,
      occurrenceAt,
      channel,
      status: "pending",
      attempts: 1,
    })
    .onConflictDoUpdate({
      target: [
        notificationLog.sourceType,
        notificationLog.sourceId,
        notificationLog.occurrenceAt,
        notificationLog.channel,
      ],
      set: {
        status: "pending",
        attempts: sql`${notificationLog.attempts} + 1`,
        error: null,
      },
      // Only a failed attempt with retries left can be claimed again.
      setWhere: and(
        eq(notificationLog.status, "failed"),
        lt(notificationLog.attempts, MAX_ATTEMPTS),
      ),
    })
    .returning({ id: notificationLog.id });
  return claimed?.id ?? null;
}

const escapeHtml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

function buildMessage(row: DueRow, tz: string) {
  const startsAt = formatInstant(new Date(row.starts_at), tz);
  let subject: string;
  let lines: string[];

  if (row.source_type === "food") {
    subject = `Meal reminder: ${row.title}`;
    lines = [
      `It's ${startsAt.time}: time for ${row.subtitle ?? "your meal"}.`,
      row.title,
    ];
  } else if (row.source_type === "medicine_dose") {
    subject = `Medicine reminder: ${row.title}`;
    lines = [
      `Time to take ${row.title}${row.subtitle ? ` (${row.subtitle})` : ""}.`,
      `Scheduled for ${startsAt.time}.`,
    ];
  } else {
    const label = row.subtitle === "job" ? "Job appointment" : "Appointment";
    subject = `${label} at ${startsAt.time}: ${row.title}`;
    lines = [
      `${label}: ${row.title}`,
      `${startsAt.date} at ${startsAt.time}${row.remind_minutes ? ` (in ${row.remind_minutes} min)` : ""}.`,
    ];
  }
  if (row.detail) lines.push(row.detail);

  const text = lines.join("\n");
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5">${lines
    .map((line, i) =>
      i === 0
        ? `<p><strong>${escapeHtml(line)}</strong></p>`
        : `<p>${escapeHtml(line)}</p>`,
    )
    .join(
      "",
    )}<p style="color:#888;font-size:12px">Sent by your Life OS.</p></div>`;
  // Plain ASCII keeps SMS in the cheaper GSM-7 encoding; cap at ~2 segments.
  const sms = `Life OS: ${lines.join(" ")}`.slice(0, 300);
  return { subject, text, html, sms };
}

export async function runReminders({
  dryRun = false,
} = {}): Promise<ReminderSummary> {
  const tz = ownerTimeZone();
  const configured: Record<Channel, boolean> = {
    email: emailConfigured(),
    sms: smsConfigured(),
  };
  const due = await findDue(tz);
  const results: ReminderResult[] = [];

  for (const row of due) {
    const occurrenceAt = new Date(row.occurrence_at);
    const base = {
      sourceType: row.source_type,
      sourceId: row.source_id,
      occurrenceAt: occurrenceAt.toISOString(),
    };

    for (const channel of parseChannels(row.channels)) {
      if (dryRun) {
        results.push({ ...base, channel, status: "due" });
        continue;
      }
      // Unconfigured channels are skipped *before* claiming, so they don't burn retries.
      if (!configured[channel]) {
        results.push({
          ...base,
          channel,
          status: "skipped",
          error: `${channel} is not configured`,
        });
        continue;
      }

      const logId = await claim(row, occurrenceAt, channel);
      if (!logId) {
        results.push({ ...base, channel, status: "already-handled" });
        continue;
      }

      const message = buildMessage(row, tz);
      try {
        if (channel === "email") {
          await sendEmail({ ...message, idempotencyKey: `reminder-${logId}` });
        } else {
          await sendSms(message.sms);
        }
        await db
          .update(notificationLog)
          .set({ status: "sent", sentAt: new Date(), error: null })
          .where(eq(notificationLog.id, logId));
        results.push({ ...base, channel, status: "sent" });
      } catch (error) {
        const reason = (
          error instanceof Error ? error.message : String(error)
        ).slice(0, 500);
        await db
          .update(notificationLog)
          .set({ status: "failed", error: reason })
          .where(eq(notificationLog.id, logId));
        results.push({ ...base, channel, status: "failed", error: reason });
      }
    }
  }

  return {
    ranAt: new Date().toISOString(),
    timeZone: tz,
    dryRun,
    window: { minutesBack: LOOKBACK_MINUTES, minutesAhead: LOOKAHEAD_MINUTES },
    due: due.length,
    sent: results.filter((r) => r.status === "sent").length,
    failed: results.filter((r) => r.status === "failed").length,
    results,
  };
}
