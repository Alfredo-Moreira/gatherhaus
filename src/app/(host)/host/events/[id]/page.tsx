import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { MiniWindow } from '@/host-ui/event-window';
import { eventDateLine, plural, relativeDay } from '@/host-ui/format';
import { RsvpBar } from '@/host-ui/rsvp-bar';
import { themeLook } from '@/host-ui/theme-look';
import { getHostEvent, type HostGuest } from '@/server/events/queries';

export const metadata: Metadata = { title: 'Gathering' };

export default function EventPage({ params }: PageProps<'/host/events/[id]'>) {
  return (
    <main className="pt-2">
      <Link
        href="/host"
        className="-ml-1 inline-flex h-10 items-center gap-1.5 rounded-lg px-1 text-mist transition-colors hover:text-plaster"
      >
        <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
          <path
            d="M10 3 5 8l5 5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Gatherings
      </Link>
      <Suspense fallback={<div className="mt-6 h-72 rounded-3xl bg-twilight/50" />}>
        <EventDetail params={params} />
      </Suspense>
    </main>
  );
}

async function EventDetail({ params }: Pick<PageProps<'/host/events/[id]'>, 'params'>) {
  const { id } = await params;
  const event = await getHostEvent(id);
  if (!event) notFound();

  const now = new Date();
  const { name: themeName, accent } = themeLook(event.themeSlug, event.themeKnobs);
  const over = (event.endsAt ?? new Date(event.startsAt.getTime() + 6 * 3_600_000)) < now;
  const groups: Array<{ title: string; guests: HostGuest[] }> = [
    {
      title: over ? 'Came' : 'Coming',
      guests: event.guests.filter((g) => g.rsvp?.status === 'yes'),
    },
    { title: 'Maybe', guests: event.guests.filter((g) => g.rsvp?.status === 'maybe') },
    { title: 'Can’t make it', guests: event.guests.filter((g) => g.rsvp?.status === 'no') },
    { title: 'Waiting to hear back', guests: event.guests.filter((g) => !g.rsvp) },
  ];
  const dietary = event.guests.filter(
    (g) => g.rsvp && g.rsvp.status !== 'no' && g.rsvp.dietary.trim(),
  );

  return (
    <div className="mt-6 space-y-12">
      <header className="flex items-start gap-5">
        <MiniWindow
          accent={accent}
          light={
            event.status === 'cancelled' ? 'off' : event.status === 'draft' || over ? 'dim' : 'full'
          }
          className="h-24 w-[4.5rem]"
        />
        <div className="min-w-0 space-y-1.5">
          <h1 className="text-[2.1rem] leading-[1.02] font-medium tracking-tight text-balance">
            {event.title}
          </h1>
          <p className="text-plaster/85">
            {eventDateLine(event.startsAt, event.timezone)}
            <span className="whitespace-nowrap text-mist">
              , {relativeDay(event.startsAt, event.timezone, now)}
            </span>
          </p>
          <p className="text-mist">
            {event.locationName}
            {event.addressCity ? `, ${event.addressCity}` : ''}
          </p>
          <p className="text-mist">
            {themeName} theme
            {event.status === 'draft' && ', draft'}
            {event.status === 'cancelled' && ', cancelled'}
          </p>
        </div>
      </header>

      <section aria-label="Replies" className="space-y-5">
        <p className="leading-none">
          <span className="text-6xl font-light tracking-tight tabular-nums">
            {event.counts.yesPeople}
          </span>
          <span className="ml-2 text-lg text-mist">
            {over ? 'came' : 'coming'}, from {plural(event.counts.yes, 'household')}
          </span>
        </p>
        <RsvpBar counts={event.counts} />
        {event.rsvpDeadline && (
          <p className="text-sm text-mist">
            {event.rsvpDeadline < now ? 'RSVPs closed' : 'RSVPs close'}{' '}
            {eventDateLine(event.rsvpDeadline, event.timezone).replace(/ at .*/, '')}.
          </p>
        )}
      </section>

      {dietary.length > 0 && (
        <section aria-labelledby="dietary" className="space-y-3">
          <h2 id="dietary" className="text-sm text-mist">
            Food notes
          </h2>
          <ul className="space-y-2">
            {dietary.map((g) => (
              <li key={g.invitationId} className="flex gap-3">
                <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-lamp" aria-hidden />
                <span>
                  {g.rsvp!.dietary} <span className="text-mist">({g.name})</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="space-y-10">
        {groups
          .filter((group) => group.guests.length > 0)
          .map((group) => (
            <section
              key={group.title}
              aria-labelledby={`group-${group.title}`}
              className="space-y-1"
            >
              <h2 id={`group-${group.title}`} className="flex justify-between text-sm text-mist">
                {group.title}
                <span className="tabular-nums">{group.guests.length}</span>
              </h2>
              <ul className="divide-y divide-white/8">
                {group.guests.map((guest) => (
                  <GuestRow
                    key={guest.invitationId}
                    guest={guest}
                    timezone={event.timezone}
                    now={now}
                  />
                ))}
              </ul>
            </section>
          ))}
      </div>
    </div>
  );
}

function GuestRow({ guest, timezone, now }: { guest: HostGuest; timezone: string; now: Date }) {
  const { rsvp } = guest;
  const detail = rsvp
    ? null
    : guest.firstOpenedAt
      ? `Opened the invite ${relativeDay(guest.firstOpenedAt, timezone, now)}`
      : guest.lastSharedAt
        ? `Invite sent ${relativeDay(guest.lastSharedAt, timezone, now)}, not opened yet`
        : 'Invite not sent yet';

  return (
    <li className="py-3.5">
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-medium">{guest.name}</p>
        {rsvp && rsvp.status !== 'no' && (
          <p className="shrink-0 text-sm text-mist tabular-nums">
            {plural(rsvp.partySize, 'person', 'people')}
          </p>
        )}
      </div>
      {detail && <p className="text-sm text-mist">{detail}</p>}
      {rsvp?.note && <p className="mt-1 text-plaster/85">“{rsvp.note}”</p>}
      {(guest.source === 'open_link' || rsvp?.respondedVia === 'host') && (
        <p className="mt-1 text-sm text-mist">
          {guest.source === 'open_link' ? 'Joined through the open link' : 'Reply recorded by you'}
        </p>
      )}
    </li>
  );
}
