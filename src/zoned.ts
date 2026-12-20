import { tzOffset } from '@date-fns/tz';

// Dates are salon-local "YYYY-MM-DD" strings and instants are epoch milliseconds.
// Calendar arithmetic runs in UTC so the machine's own time zone never leaks in.

const MINUTE = 60_000;
const HALF_DAY = 12 * 60 * MINUTE;

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Adds calendar months, clamping to the last day of a shorter month (31 Aug + 1 month = 30 Sep). */
export function addMonths(date: string, months: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const lastDay = new Date(Date.UTC(y, m + months, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, lastDay))).toISOString().slice(0, 10);
}

/** The salon-local calendar date of an instant. */
export function localDate(instant: number, timeZone: string): string {
  return new Date(instant + tzOffset(timeZone, new Date(instant)) * MINUTE).toISOString().slice(0, 10);
}

/**
 * The instant at which the salon's wall clock reads `minutes` past midnight on `date`
 * (`minutes` may run past 1440 into the next day).
 *
 * - A wall time that happens twice, when clocks go back, resolves to its first occurrence.
 * - A wall time that never happens, when clocks go forward, returns null.
 */
export function wallTimeToInstant(date: string, minutes: number, timeZone: string): number | null {
  const [y, m, d] = date.split('-').map(Number);
  const asIfUtc = Date.UTC(y, m - 1, d, 0, minutes);
  // Try the zone's offset from either side of this wall time and keep the ones that round-trip.
  const offsets = [asIfUtc - HALF_DAY, asIfUtc + HALF_DAY].map((t) => tzOffset(timeZone, new Date(t)));
  const matches = offsets
    .map((offset) => asIfUtc - offset * MINUTE)
    .filter((instant) => instant + tzOffset(timeZone, new Date(instant)) * MINUTE === asIfUtc);
  return matches.length > 0 ? Math.min(...matches) : null;
}
