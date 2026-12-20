import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { availableSlots, type SlotMode } from '../slots';
import { formatSlotTime, TimeSlotPicker, type TimeFormat } from '../TimeSlotPicker';
import { SAMPLE_BUSY, SAMPLE_DATES, SAMPLE_NOW, SAMPLE_SERVICE, SAMPLE_SHIFTS, SAMPLE_TIME_ZONE } from './sample-data';
import './demo.css';

const MODES: Record<string, SlotMode> = {
  regular: { kind: 'regular' },
  eliminate: { kind: 'eliminate-gaps', edges: 'start-and-end' },
};

function Demo() {
  const [date, setDate] = useState(SAMPLE_DATES[0].date);
  const [mode, setMode] = useState('regular');
  const [timeFormat, setTimeFormat] = useState<TimeFormat>('24h');
  const [slot, setSlot] = useState<string | null>(null);

  const slots = availableSlots({
    timeZone: SAMPLE_TIME_ZONE,
    date,
    now: SAMPLE_NOW,
    service: SAMPLE_SERVICE,
    shifts: SAMPLE_SHIFTS,
    busy: SAMPLE_BUSY,
    settings: { intervalMinutes: 30, mode: MODES[mode], noticeMinutes: 60, bookingWindowMonths: 12 },
  });

  return (
    <main>
      <h1>Time slot picker</h1>
      <p className="sample">
        Sample data only. Times are shown in {SAMPLE_TIME_ZONE}; this browser is in{' '}
        {Intl.DateTimeFormat().resolvedOptions().timeZone}.
      </p>

      <fieldset>
        <legend>Sample settings</legend>
        <label>
          Day{' '}
          <select
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setSlot(null);
            }}
          >
            {SAMPLE_DATES.map((d) => (
              <option key={d.date} value={d.date}>
                {d.date} ({d.note})
              </option>
            ))}
          </select>
        </label>
        <label>
          Slots{' '}
          <select
            value={mode}
            onChange={(e) => {
              setMode(e.target.value);
              setSlot(null);
            }}
          >
            <option value="regular">Regular time slots</option>
            <option value="eliminate">Eliminate calendar gaps</option>
          </select>
        </label>
        <label>
          Time format{' '}
          <select value={timeFormat} onChange={(e) => setTimeFormat(e.target.value as TimeFormat)}>
            <option value="24h">24 hours</option>
            <option value="12h">12 hours</option>
          </select>
        </label>
      </fieldset>

      <p>
        Shifts 00:00-03:00 and 09:00-13:00, an appointment 10:00-10:45, blocked time 11:30-12:00. Service 30 min +
        15 min processing, 30 min interval, 1 hour notice.
      </p>

      <TimeSlotPicker slots={slots} timeZone={SAMPLE_TIME_ZONE} timeFormat={timeFormat} value={slot} onChange={setSlot} />

      <p aria-live="polite">
        {slot ? `Selected ${formatSlotTime(slot, SAMPLE_TIME_ZONE, timeFormat)} (${slot})` : 'No time selected.'}
      </p>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Demo />
  </StrictMode>,
);
