import Link from 'next/link';
import type { HostEventSummary } from '@/server/events/queries';
import { MiniWindow, type WindowLight } from './event-window';
import { eventDateLine, plural } from './format';
import { themeLook } from './theme-look';

/** One event in a list: its window, title, when, and where its replies stand. */
export function EventRow({ event, past = false }: { event: HostEventSummary; past?: boolean }) {
  const { accent } = themeLook(event.themeSlug, event.themeKnobs);
  const light: WindowLight =
    event.status === 'cancelled' ? 'off' : event.status === 'draft' || past ? 'dim' : 'full';
  const { counts } = event;

  const status =
    event.status === 'cancelled'
      ? 'Cancelled'
      : event.status === 'draft'
        ? `Draft, ${plural(counts.invited, 'household')} on the list`
        : past
          ? `${plural(counts.yesPeople, 'guest')} came`
          : [`${counts.yesPeople} coming`, counts.waiting > 0 ? `${counts.waiting} waiting` : null]
              .filter(Boolean)
              .join(', ');

  return (
    <Link
      href={`/host/events/${event.id}`}
      className="-mx-3 flex items-center gap-4 rounded-2xl px-3 py-3 transition-colors duration-150 hover:bg-white/4"
    >
      <MiniWindow accent={accent} light={light} />
      <div className="min-w-0 flex-1">
        <p
          className={`truncate text-lg leading-snug font-medium ${
            event.status === 'cancelled' ? 'text-mist line-through decoration-mist/60' : ''
          }`}
        >
          {event.title}
        </p>
        <p className="truncate text-sm text-mist">
          {eventDateLine(event.startsAt, event.timezone)}
        </p>
        <p
          className={`text-sm ${event.status === 'published' && !past ? 'text-plaster/85' : 'text-mist'}`}
        >
          {status}
        </p>
      </div>
    </Link>
  );
}
