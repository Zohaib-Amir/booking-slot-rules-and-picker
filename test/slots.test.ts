// One test per example in the public help-centre articles. Each test name quotes the article,
// and the URL of the article sits in a comment above the test.
//
// SAMPLE DATA: every shift, booking, blocked time and date below is invented for these tests.
// The sample salon is in Europe/London and the sample day, 10 June 2026, is in summer time (+01:00).

import { availableSlots, type SlotQuery } from '../src/slots';

const ZONE = 'Europe/London';
const DAY = '2026-06-10';

type SampleQuery = Partial<Omit<SlotQuery, 'settings'>> & { settings?: Partial<SlotQuery['settings']> };

/** Runs the slot function on a sample query and returns the start times as London wall-clock "HH:mm". */
function slotTimes(query: SampleQuery): string[] {
  const slots = availableSlots({
    timeZone: ZONE,
    date: DAY,
    now: '2026-06-01T09:00:00+01:00',
    service: { durationMinutes: 30 },
    shifts: [{ date: DAY, start: '09:00', end: '12:00' }],
    ...query,
    settings: { intervalMinutes: 30, mode: { kind: 'regular' }, ...query.settings },
  });
  return slots.map((slot) =>
    new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(
      new Date(slot),
    ),
  );
}

const at = (time: string) => `${DAY}T${time}:00+01:00`;
const sampleBooking = (start: string, end: string) => ({ start: at(start), end: at(end) });

describe('Optimize online schedule availability', () => {
  // https://www.fresha.com/help-center/knowledge-base/calendar/496-optimize-online-schedule-availability
  test('Time slot interval: "specify the duration between each available appointment slot, for example, 30 minutes."', () => {
    expect(slotTimes({ shifts: [{ date: DAY, start: '09:00', end: '11:00' }] })).toEqual([
      '09:00',
      '09:30',
      '10:00',
      '10:30',
    ]);
  });

  // https://www.fresha.com/help-center/knowledge-base/calendar/496-optimize-online-schedule-availability
  test('Regular time slots: "Show all available time slots based on your time slot interval. This may create gaps in your calendar."', () => {
    // 09:00 leaves a 15-minute gap before the 10:00 booking. Regular slots offer it anyway.
    expect(
      slotTimes({ service: { durationMinutes: 45 }, busy: [sampleBooking('10:00', '10:30')] }),
    ).toEqual(['09:00', '10:30', '11:00']);
  });

  // https://www.fresha.com/help-center/knowledge-base/calendar/496-optimize-online-schedule-availability
  test('Processing time: "if a service lasts 1 hour with 15 minutes of processing time, the system treats it as 1 hour and 15 minutes"', () => {
    const query: SampleQuery = { busy: [sampleBooking('11:00', '12:00')], settings: { intervalMinutes: 15 } };
    expect(slotTimes({ ...query, service: { durationMinutes: 60, processingMinutes: 15 } })).toEqual([
      '09:00',
      '09:15',
      '09:30',
      '09:45',
    ]);
    // Without the processing time, 10:00 would fit before the 11:00 booking.
    expect(slotTimes({ ...query, service: { durationMinutes: 60 } })).toContain('10:00');
  });

  // https://www.fresha.com/help-center/knowledge-base/calendar/496-optimize-online-schedule-availability
  test('Processing time: "if the team member\'s shift ends at 9:30 PM, the last available slot may be shown at 8:15 PM instead of 8:30 PM"', () => {
    // The article does not give the interval; this assumes 15 minutes.
    const times = slotTimes({
      service: { durationMinutes: 60, processingMinutes: 15 },
      shifts: [{ date: DAY, start: '17:00', end: '21:30' }],
      settings: { intervalMinutes: 15 },
    });
    expect(times.at(-1)).toBe('20:15');
    expect(times).not.toContain('20:30');
  });

  // https://www.fresha.com/help-center/knowledge-base/calendar/496-optimize-online-schedule-availability
  test('Eliminate calendar gaps: "If the entire day is free, all available time slots are shown based on your chosen time interval."', () => {
    const regular = slotTimes({});
    expect(slotTimes({ settings: { mode: { kind: 'eliminate-gaps', edges: 'end' } } })).toEqual(regular);
    expect(regular).toHaveLength(6);
  });

  // https://www.fresha.com/help-center/knowledge-base/calendar/496-optimize-online-schedule-availability
  test('Eliminate calendar gaps: "only time slots at the end of the day, as well as before and after those existing bookings, will be offered."', () => {
    expect(
      slotTimes({
        service: { durationMinutes: 60 },
        shifts: [{ date: DAY, start: '09:00', end: '17:00' }],
        busy: [sampleBooking('12:00', '13:00')],
        settings: { mode: { kind: 'eliminate-gaps', edges: 'end' } },
      }),
    ).toEqual(['11:00', '13:00', '16:00']);
  });

  // https://www.fresha.com/help-center/knowledge-base/calendar/496-optimize-online-schedule-availability
  test('Eliminate calendar gaps: "Only show slots before and after existing appointments and blocked time."', () => {
    // 13:15 and 14:45 are off the 30-minute grid: they fit exactly against the blocked time.
    expect(
      slotTimes({
        service: { durationMinutes: 60 },
        shifts: [{ date: DAY, start: '09:00', end: '17:00' }],
        busy: [sampleBooking('10:00', '11:00'), sampleBooking('14:15', '14:45')],
        settings: { mode: { kind: 'eliminate-gaps', edges: 'end' } },
      }),
    ).toEqual(['09:00', '11:00', '13:15', '14:45', '16:00']);
  });

  // https://www.fresha.com/help-center/knowledge-base/calendar/496-optimize-online-schedule-availability
  test('Why some slots don’t show: "The service duration doesn’t fit into the available time slot."', () => {
    const query: SampleQuery = { busy: [sampleBooking('09:00', '10:00'), sampleBooking('10:45', '12:00')] };
    expect(slotTimes({ ...query, service: { durationMinutes: 60 } })).toEqual([]);
    expect(slotTimes({ ...query, service: { durationMinutes: 45 } })).toEqual(['10:00']);
  });
});

describe('Optimize your online bookings (older article on the same settings)', () => {
  // https://www.fresha.com/help-center/knowledge-base/calendar/24-optimize-online-bookings
  test('"Appointment time slots during scheduled breaks, block time, or out-of-working hours will not show for clients booking online."', () => {
    expect(
      slotTimes({
        shifts: [{ date: DAY, start: '09:00', end: '13:00' }],
        busy: [sampleBooking('10:00', '10:30'), sampleBooking('11:30', '12:00')],
      }),
    ).toEqual(['09:00', '09:30', '10:30', '11:00', '12:00', '12:30']);
  });

  // https://www.fresha.com/help-center/knowledge-base/calendar/24-optimize-online-bookings
  test.each([
    ['At the start and end of the team member’s working hours.', 'start-and-end', ['09:00', '11:00', '13:00', '16:00']],
    ['At the start of the team member’s working hours.', 'start', ['09:00', '11:00', '13:00']],
    ['At the end of the team member’s working hours.', 'end', ['11:00', '13:00', '16:00']],
  ] as const)('Eliminate calendar gaps option: "%s"', (_quote, edges, expected) => {
    expect(
      slotTimes({
        service: { durationMinutes: 60 },
        shifts: [{ date: DAY, start: '09:00', end: '17:00' }],
        busy: [sampleBooking('12:00', '13:00')],
        settings: { mode: { kind: 'eliminate-gaps', edges } },
      }),
    ).toEqual(expected);
  });

  // https://www.fresha.com/help-center/knowledge-base/calendar/24-optimize-online-bookings
  test('"Yes, the system will take into account scheduled breaks and block time when optimizing appointment slots."', () => {
    expect(
      slotTimes({
        service: { durationMinutes: 60 },
        shifts: [{ date: DAY, start: '09:00', end: '17:00' }],
        busy: [sampleBooking('13:00', '13:30')],
        settings: { mode: { kind: 'eliminate-gaps', edges: 'start-and-end' } },
      }),
    ).toEqual(['09:00', '12:00', '13:30', '16:00']);
  });
});

describe('Manage online bookings settings', () => {
  // https://www.fresha.com/help-center/knowledge-base/calendar/257-manage-online-bookings-settings
  test('Notice period: "For example, if you set a 1 hour notice period, clients will only see appointment slots starting 1 hour later."', () => {
    // It is 09:05, so the earliest start is 10:05 and the first slot on the grid is 10:30.
    expect(slotTimes({ now: at('09:05'), settings: { noticeMinutes: 60 } })).toEqual(['10:30', '11:00', '11:30']);
  });

  // https://www.fresha.com/help-center/knowledge-base/calendar/257-manage-online-bookings-settings
  test('Booking window: "For example, you can accept bookings up to 12 months in the future"', () => {
    const query = (date: string): SampleQuery => ({
      date,
      now: '2026-01-15T10:00:00Z',
      shifts: [{ date, start: '09:00', end: '10:00' }],
      settings: { bookingWindowMonths: 12 },
    });
    expect(slotTimes(query('2027-01-15'))).toEqual(['09:00', '09:30']);
    expect(slotTimes(query('2027-01-16'))).toEqual([]);
  });

  // https://www.fresha.com/help-center/knowledge-base/calendar/257-manage-online-bookings-settings
  test('Overnight bookings: "Your scheduled shifts start at 12:00AM and start immediately at 12:00AM the following day."', () => {
    const today = { date: DAY, start: '00:00', end: '00:00' };
    const tomorrow = { date: '2026-06-11', start: '00:00', end: '00:00' };
    const service = { durationMinutes: 60 };
    const overnight = slotTimes({ service, shifts: [today, tomorrow] });
    expect(overnight).toHaveLength(48);
    // A 23:30 start runs past midnight into the next day's shift.
    expect(overnight.at(-1)).toBe('23:30');
    // With no shift the next day, the last 60-minute slot has to end by midnight.
    expect(slotTimes({ service, shifts: [today] }).at(-1)).toBe('23:00');
  });
});

describe('Update your business opening hours', () => {
  // https://www.fresha.com/help-center/knowledge-base/workspace-settings/588-update-your-business-opening-hours
  test('"No, your online availability is determined by the shifts you schedule for your team members, rather than your opening hours."', () => {
    // Opening hours are not an input at all. A team member on 11:00-13:00 is only bookable then.
    expect(slotTimes({ shifts: [{ date: DAY, start: '11:00', end: '13:00' }] })).toEqual([
      '11:00',
      '11:30',
      '12:00',
      '12:30',
    ]);
    expect(slotTimes({ shifts: [] })).toEqual([]);
  });
});
