import { addDays, addMonths, localDate, wallTimeToInstant } from './zoned';

/** A scheduled shift in salon-local wall-clock time. An `end` at or before `start` is on the next day. */
export type Shift = { date: string; start: string; end: string };

/** An existing appointment, blocked time or break, as ISO 8601 instants. All three are treated the same. */
export type Busy = { start: string; end: string };

/** Which ends of the working day "Eliminate calendar gaps" may still offer. */
export type DayEdges = 'start-and-end' | 'start' | 'end';

export type SlotMode = { kind: 'regular' } | { kind: 'eliminate-gaps'; edges: DayEdges };

export type SlotQuery = {
  /** IANA zone of the business location, e.g. "Europe/London". */
  timeZone: string;
  /** Salon-local day to list slots for, "YYYY-MM-DD". */
  date: string;
  /** Current instant, ISO 8601. Passed in so the function stays pure. */
  now: string;
  service: { durationMinutes: number; processingMinutes?: number };
  shifts: Shift[];
  busy?: Busy[];
  settings: {
    intervalMinutes: number;
    mode: SlotMode;
    noticeMinutes?: number;
    bookingWindowMonths?: number;
  };
};

type Span = { start: number; end: number };

const MINUTE = 60_000;

/** Start instants (ISO 8601, UTC) a client could book on `date`, earliest first. */
export function availableSlots(query: SlotQuery): string[] {
  const { timeZone, date, settings } = query;
  const now = Date.parse(query.now);
  const duration = (query.service.durationMinutes + (query.service.processingMinutes ?? 0)) * MINUTE;

  if (settings.bookingWindowMonths !== undefined) {
    const lastBookableDate = addMonths(localDate(now, timeZone), settings.bookingWindowMonths);
    if (date > lastBookableDate) return [];
  }

  const day = { start: edge(date, 0, timeZone), end: edge(addDays(date, 1), 0, timeZone) };
  const working = mergeTouching(query.shifts.map((shift) => shiftSpan(shift, timeZone)));
  const busy: Span[] = (query.busy ?? []).map((b) => ({ start: Date.parse(b.start), end: Date.parse(b.end) }));
  const busyToday = busy.filter((b) => overlaps(b, day) && working.some((w) => overlaps(b, w)));

  const starts =
    settings.mode.kind === 'eliminate-gaps' && busyToday.length > 0
      ? gapFreeStarts(working, busyToday, duration, settings.mode.edges)
      : intervalStarts(query.shifts, settings.intervalMinutes, timeZone);

  const earliest = now + (settings.noticeMinutes ?? 0) * MINUTE;
  const fits = (start: number) => {
    const slot = { start, end: start + duration };
    return working.some((w) => slot.start >= w.start && slot.end <= w.end) && !busy.some((b) => overlaps(b, slot));
  };

  return [...new Set(starts)]
    .filter((start) => start >= day.start && start < day.end && start >= earliest && fits(start))
    .sort((a, b) => a - b)
    .map((start) => new Date(start).toISOString());
}

/** Regular slots: every interval step from each shift's start, in wall-clock time. */
function intervalStarts(shifts: Shift[], interval: number, timeZone: string): number[] {
  const starts: number[] = [];
  for (const shift of shifts) {
    const { from, to } = shiftMinutes(shift);
    for (let m = from; m < to; m += interval) {
      // Wall times skipped by a forward clock change give null and are never offered.
      const instant = wallTimeToInstant(shift.date, m, timeZone);
      if (instant !== null) starts.push(instant);
    }
  }
  return starts;
}

/** Eliminate gaps: only starts that touch an existing booking, blocked time or the chosen ends of the working day. */
function gapFreeStarts(working: Span[], busy: Span[], duration: number, edges: DayEdges): number[] {
  const starts = busy.flatMap((b) => [b.end, b.start - duration]);
  for (const w of working) {
    if (edges !== 'end') starts.push(w.start);
    if (edges !== 'start') starts.push(w.end - duration);
  }
  return starts;
}

function shiftMinutes(shift: Shift): { from: number; to: number } {
  const from = toMinutes(shift.start);
  const to = toMinutes(shift.end);
  return { from, to: to <= from ? to + 24 * 60 : to };
}

function shiftSpan(shift: Shift, timeZone: string): Span {
  const { from, to } = shiftMinutes(shift);
  return { start: edge(shift.date, from, timeZone), end: edge(shift.date, to, timeZone) };
}

/** A shift or day boundary that falls in a skipped hour moves to the first wall time that exists. */
function edge(date: string, minutes: number, timeZone: string): number {
  for (let m = minutes; ; m++) {
    const instant = wallTimeToInstant(date, m, timeZone);
    if (instant !== null) return instant;
  }
}

/** Shifts that touch (one ends as the next starts) become one span, so overnight bookings can cross midnight. */
function mergeTouching(spans: Span[]): Span[] {
  const merged: Span[] = [];
  for (const span of [...spans].sort((a, b) => a.start - b.start)) {
    const last = merged[merged.length - 1];
    if (last && span.start <= last.end) last.end = Math.max(last.end, span.end);
    else merged.push({ ...span });
  }
  return merged;
}

function overlaps(a: Span, b: Span): boolean {
  return a.start < b.end && a.end > b.start;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}
