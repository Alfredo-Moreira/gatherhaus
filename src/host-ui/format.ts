/** Dates in the event's own timezone, written the way a person would say them. */

export function eventDateLine(date: Date, timeZone: string): string {
  const day = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone,
  }).format(date);
  const parts = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
  }).formatToParts(date);
  const minute = parts.find((p) => p.type === 'minute')?.value;
  const time = parts
    .filter(
      (p) =>
        !(minute === '00' && (p.type === 'minute' || (p.type === 'literal' && p.value === ':'))),
    )
    .map((p) => p.value)
    .join('');
  return `${day} at ${time}`;
}

export function dayTile(date: Date, timeZone: string): { day: string; month: string } {
  return {
    day: new Intl.DateTimeFormat('en-US', { day: 'numeric', timeZone }).format(date),
    month: new Intl.DateTimeFormat('en-US', { month: 'short', timeZone }).format(date),
  };
}

function calendarDay(date: Date, timeZone: string): number {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone }).format(date); // YYYY-MM-DD
  return Date.parse(`${ymd}T00:00:00Z`) / 86_400_000;
}

/** "today", "tomorrow", "in 4 days", "in 3 weeks", "2 weeks ago", counted in the event's timezone. */
export function relativeDay(date: Date, timeZone: string, now: Date): string {
  const days = calendarDay(date, timeZone) - calendarDay(now, timeZone);
  const format = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' });
  if (Math.abs(days) < 14) return format.format(days, 'day');
  if (Math.abs(days) < 60) return format.format(Math.round(days / 7), 'week');
  return format.format(Math.round(days / 30), 'month');
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}
