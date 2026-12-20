# booking-slot-rules-and-picker

Online booking slot rules written as Jest tests, plus a React time slot picker that always shows the business's local time.

The rules come from public Fresha help-centre articles: [slot interval, Regular slots, Eliminate calendar gaps and processing time](https://www.fresha.com/help-center/knowledge-base/calendar/496-optimize-online-schedule-availability); [Eliminate gaps start/end options, breaks and blocked time](https://www.fresha.com/help-center/knowledge-base/calendar/24-optimize-online-bookings); [notice period, booking window and overnight shifts](https://www.fresha.com/help-center/knowledge-base/calendar/257-manage-online-bookings-settings); [daylight saving and 12/24-hour format](https://www.fresha.com/help-center/knowledge-base/calendar/14-manage-time-and-calendar-settings); and [availability from shifts, not opening hours](https://www.fresha.com/help-center/knowledge-base/workspace-settings/588-update-your-business-opening-hours). This is my reading of those public articles, not Fresha's implementation. Each rule test quotes the sentence it encodes and links the article. [DECISIONS.md](DECISIONS.md) covers what the articles leave open.

## Run

```sh
npm install
npm test             # all tests
npm run test:tz      # picker tests in Los Angeles, then Sydney
npm run test:naive   # DST tests on naive Date arithmetic (fails)
npm run dev          # sample-data demo, http://localhost:3000
```

## What the output shows

`test/dst.test.ts` checks Europe/London on 29 March and 25 October 2026. `npm run test:naive` swaps `src/zoned.ts` for "UTC offset at midnight plus minutes", and all five tests fail. On 25 October it offers the repeated hour twice:

```
      "01:00",
      "01:30",
  +   "01:00",
  +   "01:30",
Tests:       5 failed, 5 total
```

With the real code, `npm test -- test/dst` gives `Tests: 5 passed, 5 total`.

`npm run test:tz` shows that a 09:00 London slot reads `09:00` or `9:00 am` whatever the process time zone. The picker is a `radiogroup`: arrow keys move focus, and Enter or Space selects.

## Still rough

- "Reduce calendar gaps" is left out: the articles don't say how it works.
- Offering the repeated autumn hour once is my choice, not documented behaviour.
- One team member and one service; no packages or resources.
- With real access, I would compare outputs with real slot responses for the same inputs.
