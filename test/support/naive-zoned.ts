// Naive Date arithmetic, swapped in for src/zoned.ts by `npm run test:naive` (see jest.config.js).
// It takes the UTC offset at the start of the day and adds wall-clock minutes as plain
// milliseconds. That is right on most days and wrong on the two days a year the clocks change.
import { tzOffset } from '@date-fns/tz';

export { addDays, addMonths, localDate } from '../../src/zoned';

export function wallTimeToInstant(date: string, minutes: number, timeZone: string): number {
  const midnightAsIfUtc = Date.parse(`${date}T00:00:00Z`);
  const midnight = midnightAsIfUtc - tzOffset(timeZone, new Date(midnightAsIfUtc)) * 60_000;
  return midnight + minutes * 60_000;
}
