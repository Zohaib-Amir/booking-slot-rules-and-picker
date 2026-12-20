import { useMemo, useRef, useState, type KeyboardEvent } from 'react';

export type TimeFormat = '12h' | '24h';

export type TimeSlotPickerProps = {
  /** Slot start instants, ISO 8601. */
  slots: string[];
  /** Business time zone. Times are always shown in this zone, never the viewer's. */
  timeZone: string;
  /** The business's 12 hours / 24 hours setting. */
  timeFormat: TimeFormat;
  value: string | null;
  onChange: (slot: string) => void;
  label?: string;
  locale?: string;
};

export function formatSlotTime(slot: string, timeZone: string, timeFormat: TimeFormat, locale = 'en-GB'): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    hour: timeFormat === '24h' ? '2-digit' : 'numeric',
    minute: '2-digit',
    hourCycle: timeFormat === '24h' ? 'h23' : 'h12',
  }).format(new Date(slot));
}

/**
 * A radiogroup of times with a roving tabindex: Tab enters on the selected time (or the first),
 * arrow keys and Home/End move focus, Enter or Space selects.
 */
export function TimeSlotPicker({
  slots,
  timeZone,
  timeFormat,
  value,
  onChange,
  label = 'Available times',
  locale = 'en-GB',
}: TimeSlotPickerProps) {
  const labels = useMemo(
    () => slots.map((slot) => formatSlotTime(slot, timeZone, timeFormat, locale)),
    [slots, timeZone, timeFormat, locale],
  );
  const [focused, setFocused] = useState<number | null>(null);
  const buttons = useRef<(HTMLDivElement | null)[]>([]);

  if (slots.length === 0) return <p role="status">No times available on this day.</p>;

  const selected = value === null ? -1 : slots.indexOf(value);
  const tabStop = focused !== null && focused < slots.length ? focused : Math.max(selected, 0);

  const moveTo = (index: number) => {
    const next = (index + slots.length) % slots.length;
    setFocused(next);
    buttons.current[next]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        moveTo(index + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        moveTo(index - 1);
        break;
      case 'Home':
        moveTo(0);
        break;
      case 'End':
        moveTo(slots.length - 1);
        break;
      case 'Enter':
      case ' ':
        onChange(slots[index]);
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="slot-picker"
      onBlur={(event) => {
        // Leaving the group: the next Tab back in lands on the selected time again.
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(null);
      }}
    >
      {slots.map((slot, index) => (
        <div
          key={slot}
          ref={(el) => {
            buttons.current[index] = el;
          }}
          role="radio"
          aria-checked={index === selected}
          tabIndex={index === tabStop ? 0 : -1}
          className="slot"
          onClick={() => {
            setFocused(index);
            onChange(slot);
          }}
          onFocus={() => setFocused(index)}
          onKeyDown={(event) => onKeyDown(event, index)}
        >
          <time dateTime={slot}>{labels[index]}</time>
        </div>
      ))}
    </div>
  );
}
