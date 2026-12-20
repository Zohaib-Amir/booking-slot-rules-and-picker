/**
 * @jest-environment jsdom
 */
// Smoke test for the page `npm run dev` serves: it mounts src/demo/main.tsx on its sample data.

import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

test('the demo page shows the picker on sample data, starting on 29 March 2026', async () => {
  document.body.innerHTML = '<div id="root"></div>';
  await act(async () => {
    await import('../src/demo/main');
  });

  expect(screen.getByText(/Sample data only/)).toBeInTheDocument();
  const times = () => within(screen.getByRole('radiogroup')).getAllByRole('radio').map((radio) => radio.textContent);
  // Night shift 00:00-03:00 loses 01:00-01:59; the day shift skips the sample appointment and blocked time.
  expect(times()).toEqual(['00:00', '00:30', '02:00', '09:00', '12:00']);

  await userEvent.setup().selectOptions(screen.getByLabelText(/Slots/), 'Eliminate calendar gaps');
  expect(times()).toEqual(['00:00', '02:15', '09:00', '09:15', '10:45', '12:00', '12:15']);
});
