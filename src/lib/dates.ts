/** Helpers for calendar dates stored as "YYYY-MM-DD" strings. */

export function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** Today's date in UTC, plus `days`. */
export function utcDate(now: Date, days = 0) {
  return new Date(now.getTime() + days * 86_400_000).toISOString().slice(0, 10);
}

const dayFormat = new Intl.DateTimeFormat("en", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const monthFormat = new Intl.DateTimeFormat("en", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "3 Mar 2026" for a calendar date. */
export function formatDay(value: string) {
  return dayFormat.format(new Date(`${value}T00:00:00Z`));
}

/** "Mar 2026". */
export function formatMonth(value: string | Date) {
  return monthFormat.format(
    typeof value === "string" ? new Date(`${value}T00:00:00Z`) : value,
  );
}

/** "Mar 2026 – now", "3 Mar – 9 Apr 2026" style range, kept simple. */
export function formatRange(startedOn: string, endedOn: string | null) {
  return `${formatDay(startedOn)} – ${endedOn ? formatDay(endedOn) : "now"}`;
}

/** "just now", "5m", "3h", "2d", or a date for anything older than a week. */
export function timeAgo(date: Date, now: Date) {
  const seconds = Math.max(0, (now.getTime() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86_400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 7 * 86_400) return `${Math.floor(seconds / 86_400)}d ago`;
  return dayFormat.format(date);
}
