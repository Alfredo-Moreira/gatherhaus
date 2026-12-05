import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { HeroWindow } from '@/host-ui/event-window';
import { EventRow } from '@/host-ui/event-row';
import { eventDateLine, plural, relativeDay } from '@/host-ui/format';
import { RsvpBar } from '@/host-ui/rsvp-bar';
import { themeLook } from '@/host-ui/theme-look';
import { listHostEvents, type HostEventSummary } from '@/server/events/queries';

export const metadata: Metadata = { title: 'Gatherings' };

const SIX_HOURS = 6 * 60 * 60 * 1000;

export default function HostHome() {
  return (
    <main className="pt-4">
      <Suspense fallback={<HomeSkeleton />}>
        <Gatherings />
      </Suspense>
    </main>
  );
}

async function Gatherings() {
  const events = await listHostEvents();
  const now = new Date();
  const isOver = (e: HostEventSummary) =>
    (e.endsAt ?? new Date(e.startsAt.getTime() + SIX_HOURS)) < now;

  const upcoming = events.filter((e) => !isOver(e));
  const past = events.filter(isOver).reverse();
  const next = upcoming.find((e) => e.status === 'published');
  const later = upcoming.filter((e) => e !== next);

  return (
    <div className="space-y-14">
      {next ? <NextGathering event={next} now={now} /> : <NoNextGathering />}

      {later.length > 0 && (
        <section aria-labelledby="coming-up" className="space-y-2">
          <h2 id="coming-up" className="text-sm text-mist">
            Coming up
          </h2>
          <div className="md:grid md:grid-cols-2 md:gap-x-8">
            {later.map((event) => (
              <EventRow key={event.id} event={event} />
            ))}
          </div>
        </section>
      )}

      {past.length > 0 && (
        <section aria-labelledby="past" className="space-y-2">
          <h2 id="past" className="text-sm text-mist">
            Past gatherings
          </h2>
          <div>
            {past.map((event) => (
              <EventRow key={event.id} event={event} past />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function NextGathering({ event, now }: { event: HostEventSummary; now: Date }) {
  const { accent } = themeLook(event.themeSlug, event.themeKnobs);
  const { counts } = event;
  const deadlinePassed = event.rsvpDeadline !== null && event.rsvpDeadline < now;

  const replies = deadlinePassed
    ? `RSVPs closed ${relativeDay(event.rsvpDeadline!, event.timezone, now)}.`
    : counts.waiting > 0
      ? `${plural(counts.waiting, 'household')} ${counts.waiting === 1 ? "hasn't" : "haven't"} replied${
          counts.waitingOpened > 0 ? `, ${counts.waitingOpened} opened the invite` : ''
        }.`
      : 'Everyone has replied.';

  return (
    <section
      aria-label={`Next gathering: ${event.title}`}
      className="grid gap-9 md:grid-cols-[minmax(0,20rem)_1fr] md:items-end md:gap-12"
    >
      <Link href={`/host/events/${event.id}`} className="block rounded-t-full rounded-b-[2rem]">
        <HeroWindow accent={accent}>
          <p className="text-sm text-plaster/80">{eventDateLine(event.startsAt, event.timezone)}</p>
          <h1 className="mt-2 text-[2.5rem] leading-[0.98] font-medium tracking-tight text-balance">
            {event.title}
          </h1>
        </HeroWindow>
      </Link>

      <div className="space-y-7">
        <div className="flex items-end justify-between gap-4">
          <p className="leading-none">
            <span className="text-7xl font-light tracking-tight tabular-nums">
              {counts.yesPeople}
            </span>
            <span className="ml-2 text-xl text-mist">coming</span>
            {counts.maybePeople > 0 && (
              <span className="mt-3 block text-base text-mist">and {counts.maybePeople} maybe</span>
            )}
          </p>
          <p className="pb-1 text-lg text-lamp">
            {relativeDay(event.startsAt, event.timezone, now)}
          </p>
        </div>
        <RsvpBar counts={counts} animate />
        <p className="text-mist">
          {replies}{' '}
          <Link
            href={`/host/events/${event.id}`}
            className="text-plaster underline decoration-white/30 underline-offset-4 transition-colors hover:decoration-lamp"
          >
            See guests
          </Link>
        </p>
      </div>
    </section>
  );
}

function NoNextGathering() {
  return (
    <section className="space-y-2 py-10">
      <h1 className="text-4xl font-medium tracking-tight">Nothing on the calendar</h1>
      <p className="text-mist">Your next gathering will light up here once it&rsquo;s published.</p>
    </section>
  );
}

function HomeSkeleton() {
  return (
    <div className="grid gap-9 md:grid-cols-[minmax(0,20rem)_1fr]">
      <div className="aspect-[4/5] w-full rounded-t-full rounded-b-[2rem] bg-twilight/60" />
      <div className="space-y-4 self-end">
        <div className="h-16 w-40 rounded-xl bg-twilight/60" />
        <div className="h-2.5 w-full rounded-full bg-twilight/60" />
      </div>
    </div>
  );
}
