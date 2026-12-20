# Decisions

The help centre describes behaviour, not algorithms. These are the choices made where it is silent.

## Implemented

`availableSlots(query)` in `src/slots.ts` is a pure function. It takes a business time zone, one local day, `now`, a service (duration plus processing time), team-member shifts in local wall-clock time, busy blocks (appointments, blocked time and breaks, all treated alike) as instants, and the settings below. It returns ISO start instants. It could run on a server or in the browser; nothing here assumes either.

- **Regular time slots**: a grid of the time slot interval starting at each shift's start, in wall-clock time. A slot must fit inside a shift and not overlap a busy block.
- **Eliminate calendar gaps**: if nothing is booked or blocked during the day's shifts, the same as Regular (both articles say so). Otherwise only starts right after a busy block ends, starts that end right as one begins, and the chosen ends of the working day ("start and end", "start" or "end"). These starts are exact, not snapped to the interval, because the article says they "fit perfectly".
- **Processing time** counts toward the duration.
- **Notice period**: a slot must start at or after `now` plus the notice.
- **Booking window**: whole days. The last bookable day is today (in the business time zone) plus N calendar months. The article does not say whether the limit is a day or an exact moment.
- **Overnight shifts**: touching shifts are merged, so a 23:30 start can run into the next day's 00:00 shift.
- **Opening hours** are not an input. The articles say online availability comes from scheduled shifts.

## Left out: Reduce calendar gaps

The current article describes it only as "Intelligently show your clients plenty of slots while preventing them from creating gaps that are difficult to fill." The older article adds "at least one hour before or after any existing bookings, blocked time, and shifts", but not how that combines with the interval or what counts as difficult to fill. Implementing it would mean guessing, so it is not here.

## Daylight saving

- Wall-clock times are converted to instants with the zone's offset at that moment (`tzOffset` from `@date-fns/tz`). Durations are elapsed time.
- **Clocks go forward** (29 March 2026 in London): grid times that do not exist (01:00-01:59) are skipped, not moved. A shift edge inside the gap moves to the first time that exists.
- **Clocks go back** (25 October 2026): each repeated wall time is offered **once, at its first occurrence (BST)**. The second 01:00-01:59 (GMT) is not offered. Two buttons both reading "01:30" would be ambiguous to a client. The cost is that the second hour cannot be booked online. This matches Temporal's default for repeated times. It is a product choice and may not match what Fresha does.
- Eliminate-gaps starts are exact instants next to bookings, so one could fall in the second 01:00-01:59. That case is not handled.

## Picker

- Labels use `Intl.DateTimeFormat` with the business `timeZone` and `hourCycle` `h23` or `h12` from the 12/24 hours setting. The viewer's zone is never used.
- It is a `radiogroup` with a roving tabindex. Unlike the WAI-ARIA radio group pattern, arrow keys move focus without selecting, and Enter or Space selects. That way, moving through the times never picks one by accident. Tab returns to the selected time.

## Sources

- https://www.fresha.com/help-center/knowledge-base/calendar/496-optimize-online-schedule-availability (current)
- https://www.fresha.com/help-center/knowledge-base/calendar/24-optimize-online-bookings (older, more detail on the gap options)
- https://www.fresha.com/help-center/knowledge-base/calendar/257-manage-online-bookings-settings
- https://www.fresha.com/help-center/knowledge-base/calendar/14-manage-time-and-calendar-settings
- https://www.fresha.com/help-center/knowledge-base/workspace-settings/588-update-your-business-opening-hours
