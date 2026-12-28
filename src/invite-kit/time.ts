import { useEffect, useState } from 'react';
import type { InviteView } from './types';

// Dates and times in the event's own timezone. Themes never format dates by hand: the same instant
// renders identically on the server and in the guest's browser, wherever the guest is.

export type EventTime = {
  /** "Saturday" */
  weekday: string;
  /** "December 20" */
  date: string;
  /** "Saturday, December 20" */
  dateLine: string;
  /** "Sat, Dec 20" */
  short: string;
  day: string;
  month: string;
  monthShort: string;
  year: string;
  /** "7 PM", "7:30 PM" */
  time: string;
  endTime: string | null;
  /** "7 – 11 PM" or "7 PM" */
  timeRange: string;
  /** "Saturday, December 20 at 7 PM" */
  full: string;
  /** "December 14", or null without a deadline */
  deadline: string | null;
};

function parts(date: Date, timeZone: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('en-US', { timeZone, ...options }).format(date);
}

/** "7 PM" for 7:00, "7:30 PM" otherwise. */
function clock(date: Date, timeZone: string): string {
  const pieces = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
  }).formatToParts(date);
  const onTheHour = pieces.find((p) => p.type === 'minute')?.value === '00';
  return pieces
    .filter(
      (p) => !(onTheHour && (p.type === 'minute' || (p.type === 'literal' && p.value === ':'))),
    )
    .map((p) => p.value)
    .join('')
    .replace(/\s+/g, ' ');
}

export function eventTime(event: InviteView['event']): EventTime {
  const tz = event.timezone;
  const start = new Date(event.startsAt);
  const end = event.endsAt ? new Date(event.endsAt) : null;
  const weekday = parts(start, tz, { weekday: 'long' });
  const date = parts(start, tz, { month: 'long', day: 'numeric' });
  const time = clock(start, tz);
  const endTime = end ? clock(end, tz) : null;
  const meridiem = (value: string) => value.slice(-2);
  const timeRange =
    endTime === null
      ? time
      : meridiem(time) === meridiem(endTime)
        ? `${time.slice(0, -3)} – ${endTime}`
        : `${time} – ${endTime}`;

  return {
    weekday,
    date,
    dateLine: `${weekday}, ${date}`,
    short: parts(start, tz, { weekday: 'short', month: 'short', day: 'numeric' }),
    day: parts(start, tz, { day: 'numeric' }),
    month: parts(start, tz, { month: 'long' }),
    monthShort: parts(start, tz, { month: 'short' }),
    year: parts(start, tz, { year: 'numeric' }),
    time,
    endTime,
    timeRange,
    full: `${weekday}, ${date} at ${time}`,
    deadline: event.rsvpDeadline
      ? parts(new Date(event.rsvpDeadline), tz, { month: 'long', day: 'numeric' })
      : null,
  };
}

export type Countdown = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
};

export function countdownTo(target: Date, now: Date): Countdown {
  const ms = Math.max(0, target.getTime() - now.getTime());
  const total = Math.floor(ms / 1000);
  return {
    days: Math.floor(total / 86_400),
    hours: Math.floor((total % 86_400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
    isPast: ms === 0,
  };
}

/**
 * Ticks once a second and pauses while the tab is hidden. Null until mounted, because the server
 * and the guest's clock disagree: render a placeholder of the same size for null.
 */
export function useCountdown(targetIso: string): Countdown | null {
  const [value, setValue] = useState<Countdown | null>(null);
  useEffect(() => {
    const target = new Date(targetIso);
    let timer: ReturnType<typeof setInterval> | undefined;
    const tick = () => setValue(countdownTo(target, new Date()));
    const start = () => {
      tick();
      timer ??= setInterval(tick, 1000);
    };
    const stop = () => {
      clearInterval(timer);
      timer = undefined;
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [targetIso]);
  return value;
}
