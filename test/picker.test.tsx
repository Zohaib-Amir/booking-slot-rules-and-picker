/**
 * @jest-environment jsdom
 */
// `npm run test:tz` runs this file under TZ=America/Los_Angeles and TZ=Australia/Sydney.
//
// SAMPLE DATA: four invented slots on 10 June 2026, which are 09:00, 09:30, 13:00 and 18:30 in London (BST).

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { TimeSlotPicker, type TimeFormat } from '../src/TimeSlotPicker';

const SALON_ZONE = 'Europe/London';
const SAMPLE_SLOTS = [
  '2026-06-10T08:00:00.000Z',
  '2026-06-10T08:30:00.000Z',
  '2026-06-10T12:00:00.000Z',
  '2026-06-10T17:30:00.000Z',
];
const processZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

function ControlledPicker({ timeFormat = '24h', onChange }: { timeFormat?: TimeFormat; onChange?: (slot: string) => void }) {
  const [value, setValue] = useState<string | null>(null);
  return (
    <TimeSlotPicker
      slots={SAMPLE_SLOTS}
      timeZone={SALON_ZONE}
      timeFormat={timeFormat}
      value={value}
      onChange={(slot) => {
        setValue(slot);
        onChange?.(slot);
      }}
    />
  );
}

const shownTimes = () => screen.getAllByRole('radio').map((radio) => radio.textContent!.replace(/\s+/g, ' '));

test(`process time zone is ${processZone} (the salon is in ${SALON_ZONE})`, () => {
  // Guards the test:tz runs: if TZ did not take effect, a pass would prove nothing.
  if (process.env.TZ) expect(processZone).toBe(process.env.TZ);
});

// https://www.fresha.com/help-center/knowledge-base/calendar/14-manage-time-and-calendar-settings
test.each([
  ['24 hours', '24h', ['09:00', '09:30', '13:00', '18:30']],
  ['12 hours', '12h', ['9:00 am', '9:30 am', '1:00 pm', '6:30 pm']],
] as const)(
  `Time format "Select your preferred format as either 12 hours or 24 hours.": %s, in London time while the process is in ${processZone}`,
  (_name, timeFormat, expected) => {
    render(<ControlledPicker timeFormat={timeFormat} />);
    expect(screen.getByRole('radiogroup', { name: 'Available times' })).toBeInTheDocument();
    expect(shownTimes()).toEqual(expected);
  },
);

test('arrow keys move focus without selecting; Enter and Space select', async () => {
  const user = userEvent.setup();
  const onChange = jest.fn();
  render(<ControlledPicker onChange={onChange} />);
  const radios = screen.getAllByRole('radio');

  await user.tab();
  expect(radios[0]).toHaveFocus();

  await user.keyboard('{ArrowRight}');
  expect(radios[1]).toHaveFocus();
  await user.keyboard('{ArrowDown}');
  expect(radios[2]).toHaveFocus();
  await user.keyboard('{ArrowLeft}');
  expect(radios[1]).toHaveFocus();
  await user.keyboard('{ArrowUp}{ArrowUp}');
  expect(radios[3]).toHaveFocus(); // wraps from the first to the last
  expect(onChange).not.toHaveBeenCalled();

  await user.keyboard('{Enter}');
  expect(onChange).toHaveBeenLastCalledWith(SAMPLE_SLOTS[3]);
  expect(radios[3]).toHaveAttribute('aria-checked', 'true');

  await user.keyboard('{Home}');
  expect(radios[0]).toHaveFocus();
  await user.keyboard(' ');
  expect(onChange).toHaveBeenLastCalledWith(SAMPLE_SLOTS[0]);
  expect(radios[0]).toHaveAttribute('aria-checked', 'true');
  expect(radios[3]).toHaveAttribute('aria-checked', 'false');
});

test('only one time is in the tab order, and tabbing back in lands on the selected time', async () => {
  const user = userEvent.setup();
  render(
    <>
      <ControlledPicker />
      <button type="button">Continue</button>
    </>,
  );
  const radios = screen.getAllByRole('radio');
  expect(radios.filter((radio) => radio.tabIndex === 0)).toHaveLength(1);

  await user.click(radios[2]);
  await user.keyboard('{ArrowRight}'); // focus moves on to 18:30, selection stays on 13:00
  await user.tab();
  expect(screen.getByRole('button', { name: 'Continue' })).toHaveFocus();
  await user.tab({ shift: true });
  expect(radios[2]).toHaveFocus();
});

test('says so when there are no times', () => {
  render(<TimeSlotPicker slots={[]} timeZone={SALON_ZONE} timeFormat="24h" value={null} onChange={() => {}} />);
  expect(screen.getByRole('status')).toHaveTextContent('No times available on this day.');
});
