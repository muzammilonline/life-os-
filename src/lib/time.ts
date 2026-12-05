// Timezone-aware formatting and conversion helpers. None of them read the
// current time, so they're safe inside "use cache" functions. Relative facts
// like "is today" are computed in SQL.

const DAY_MS = 86_400_000;

export const DEFAULT_TIME_ZONE = "Asia/Dubai";

export function ownerTimeZone(): string {
  return process.env.OWNER_TIMEZONE || DEFAULT_TIME_ZONE;
}

/** "08:00:00" (Postgres `time`) → "8:00 AM". */
export function formatClock(time: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(`1970-01-01T${time}Z`));
}

/** "2026-12-10" (Postgres `date`) → "Thu, 10 Dec". */
export function formatDay(date: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

/** Timestamp → { date: "Thu, 10 Dec", time: "9:00 AM" } in `timeZone`. */
export function formatInstant(instant: Date, timeZone: string) {
  return {
    date: new Intl.DateTimeFormat("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone,
    }).format(instant),
    time: new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZone,
    }).format(instant),
  };
}

export function daysBetween(start: string, end: string): number {
  return Math.round((Date.parse(end) - Date.parse(start)) / DAY_MS);
}

// ---------------------------------------------------------------------------
// Wall-clock <-> instant conversion (for <input type="datetime-local">)
// ---------------------------------------------------------------------------

function zonedParts(instant: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "00";
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
    second: get("second"),
  };
}

/** Offset of `timeZone` from UTC at `instant`, in ms (Dubai: +4h). */
function offsetMs(instant: Date, timeZone: string): number {
  const p = zonedParts(instant, timeZone);
  const asUtc = Date.UTC(
    +p.year,
    +p.month - 1,
    +p.day,
    +p.hour,
    +p.minute,
    +p.second,
  );
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/** Instant → "YYYY-MM-DDTHH:mm" wall-clock time in `timeZone`. */
export function toZonedInputValue(instant: Date, timeZone: string): string {
  const p = zonedParts(instant, timeZone);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** Instant → "YYYY-MM-DD" calendar date in `timeZone`. */
export function toZonedDate(instant: Date, timeZone: string): string {
  return toZonedInputValue(instant, timeZone).slice(0, 10);
}

/**
 * "YYYY-MM-DDTHH:mm" wall-clock time in `timeZone` → instant. Re-checks the
 * offset at the result so DST transitions resolve correctly.
 */
export function fromZonedInputValue(value: string, timeZone: string): Date {
  const [datePart = "", timePart = "00:00"] = value.split("T");
  const [y, m, d] = datePart.split("-").map(Number);
  const [hh, mm] = timePart.split(":").map(Number);
  const wallAsUtc = Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1, hh ?? 0, mm ?? 0);
  const firstGuess = wallAsUtc - offsetMs(new Date(wallAsUtc), timeZone);
  return new Date(wallAsUtc - offsetMs(new Date(firstGuess), timeZone));
}
