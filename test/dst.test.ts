// Europe/London clock changes in 2026:
//   29 March:   01:00 GMT jumps to 02:00 BST, so 01:00-01:59 local never happens.
//   25 October: 02:00 BST falls back to 01:00 GMT, so 01:00-01:59 local happens twice.
// Expected instants are written out in UTC so they do not depend on the code under test.
//
// SAMPLE DATA: the shifts below are invented. Service 30 minutes, interval 30 minutes.

import { availableSlots, type Shift } from '../src/slots';

const ZONE = 'Europe/London';

function slotsOn(date: string, shift: Omit<Shift, 'date'>, durationMinutes = 30): string[] {
  return availableSlots({
    timeZone: ZONE,
    date,
    now: '2026-01-01T00:00:00Z',
    service: { durationMinutes },
    shifts: [{ date, ...shift }],
    settings: { intervalMinutes: 30, mode: { kind: 'regular' } },
  });
}

const londonTime = (slot: string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(
    new Date(slot),
  );

// https://www.fresha.com/help-center/knowledge-base/calendar/14-manage-time-and-calendar-settings
describe('"Daylight-saving time adjustments will be made automatically based on the time zone selected."', () => {
  describe('29 March 2026, clocks go forward', () => {
    test('no slot is offered at a London local time that does not exist (01:00-01:59)', () => {
      const slots = slotsOn('2026-03-29', { start: '00:00', end: '04:00' });
      expect(slots.map(londonTime)).toEqual(['00:00', '00:30', '02:00', '02:30', '03:00', '03:30']);
      expect(slots[2]).toBe('2026-03-29T01:00:00.000Z');
    });

    test('a 09:00 shift still starts at 09:00 local (08:00 UTC)', () => {
      const [first] = slotsOn('2026-03-29', { start: '09:00', end: '17:00' });
      expect(first).toBe('2026-03-29T08:00:00.000Z');
      expect(londonTime(first)).toBe('09:00');
    });

    test('a 2-hour service from 00:00 ends at 03:00 local, the end of a 00:00-03:00 shift', () => {
      expect(slotsOn('2026-03-29', { start: '00:00', end: '03:00' }, 120)).toEqual(['2026-03-29T00:00:00.000Z']);
    });
  });

  describe('25 October 2026, clocks go back', () => {
    test('the repeated hour is offered once, at its first (BST) occurrence, as DECISIONS.md documents', () => {
      const slots = slotsOn('2026-10-25', { start: '00:00', end: '04:00' });
      expect(slots.map(londonTime)).toEqual(['00:00', '00:30', '01:00', '01:30', '02:00', '02:30', '03:00', '03:30']);
      expect(slots.slice(2, 5)).toEqual([
        '2026-10-25T00:00:00.000Z', // 01:00 BST
        '2026-10-25T00:30:00.000Z', // 01:30 BST
        '2026-10-25T02:00:00.000Z', // 02:00 GMT: 01:00 and 01:30 GMT are skipped
      ]);
    });

    test('a 09:00 shift still starts at 09:00 local (09:00 UTC)', () => {
      const [first] = slotsOn('2026-10-25', { start: '09:00', end: '17:00' });
      expect(first).toBe('2026-10-25T09:00:00.000Z');
      expect(londonTime(first)).toBe('09:00');
    });
  });
});
