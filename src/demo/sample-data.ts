// SAMPLE DATA. Invented for this demo page: not a real business, team member, client or booking.
import type { Busy, Shift, SlotQuery } from '../slots';

export const SAMPLE_TIME_ZONE = 'Europe/London';

/** A fixed "now" so the page shows the same slots whenever it is opened. */
export const SAMPLE_NOW = '2026-03-01T09:00:00Z';

export const SAMPLE_DATES = [
  { date: '2026-03-29', note: 'UK clocks go forward at 01:00' },
  { date: '2026-06-10', note: 'an ordinary day' },
  { date: '2026-10-25', note: 'UK clocks go back at 02:00' },
];

/** One sample team member: a short night shift (to show the clock changes) and a day shift. */
export const SAMPLE_SHIFTS: Shift[] = SAMPLE_DATES.flatMap(({ date }) => [
  { date, start: '00:00', end: '03:00' },
  { date, start: '09:00', end: '13:00' },
]);

/** One sample appointment (10:00-10:45) and one blocked time (11:30-12:00) per day, as instants. */
export const SAMPLE_BUSY: Busy[] = [
  { start: '2026-03-29T09:00:00Z', end: '2026-03-29T09:45:00Z' },
  { start: '2026-03-29T10:30:00Z', end: '2026-03-29T11:00:00Z' },
  { start: '2026-06-10T09:00:00Z', end: '2026-06-10T09:45:00Z' },
  { start: '2026-06-10T10:30:00Z', end: '2026-06-10T11:00:00Z' },
  { start: '2026-10-25T10:00:00Z', end: '2026-10-25T10:45:00Z' },
  { start: '2026-10-25T11:30:00Z', end: '2026-10-25T12:00:00Z' },
];

/** A sample service: 30 minutes plus 15 minutes of processing time. */
export const SAMPLE_SERVICE: SlotQuery['service'] = { durationMinutes: 30, processingMinutes: 15 };
