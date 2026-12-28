'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import {
  useCalendar,
  useCountdown,
  useEventTime,
  useGuestList,
  useIntro,
  useInvite,
  useKnobs,
  useReducedMotion,
  useRsvp,
  useRsvpSaved,
} from '@/invite-kit';
import { inkOn, Scribble } from './components/marks';
import { Rsvp } from './components/rsvp';
import { Scene } from './components/scene';
import { body, display, hand } from './fonts';
import type manifest from './manifest';
import './summer.css';

function Countdown({ startsAt }: { startsAt: string }) {
  const countdown = useCountdown(startsAt);
  if (countdown?.isPast) return null;
  const text = countdown
    ? countdown.days > 0
      ? `${countdown.days} ${countdown.days === 1 ? 'day' : 'days'}, ${countdown.hours} ${countdown.hours === 1 ? 'hour' : 'hours'}`
      : `${countdown.hours}h ${countdown.minutes}m`
    : ' ';
  return (
    <p role="timer" className="bs-display text-[2.2rem] leading-tight">
      {text}
    </p>
  );
}

function Card({
  tilt,
  children,
  label,
}: {
  tilt: number;
  children: React.ReactNode;
  label: string;
}) {
  return (
    <section aria-label={label} className="bs-card" style={{ rotate: `${tilt}deg` }}>
      {children}
    </section>
  );
}

export default function Experience() {
  const view = useInvite();
  const knobs = useKnobs<typeof manifest.knobs>();
  const time = useEventTime();
  const calendar = useCalendar();
  const guestList = useGuestList();
  const rsvp = useRsvp();
  const reduced = useReducedMotion();
  const intro = useIntro(knobs.intro);
  const { event } = view;
  const cancelled = event.status === 'cancelled';

  useEffect(() => {
    if (intro.plan !== 'pending' && !intro.done) intro.finish();
  }, [intro]);

  // A fresh yes: every string light blooms and the fireflies gather into a heart.
  const [bloom, setBloom] = useState(0);
  useRsvpSaved((answer) => answer.status === 'yes' && setBloom((n) => n + 1));

  const rise = intro.plan === 'full' ? 'bs-rise' : '';
  const delay = (ms: number) =>
    intro.plan === 'full' ? ({ '--delay': `${ms}ms` } as CSSProperties) : undefined;

  return (
    <div
      className={`bs-root ${display.variable} ${hand.variable} ${body.variable}`}
      style={
        {
          '--bs-accent': knobs.accentColor,
          '--bs-on-accent': inkOn(knobs.accentColor),
        } as CSSProperties
      }
    >
      <Scene
        reduced={reduced}
        fireflies={knobs.fireflies && !cancelled}
        allLit={rsvp.rsvp?.status === 'yes' && !cancelled}
        bloom={bloom}
      />

      <main className="relative mx-auto w-full max-w-xl px-4 pb-[40vh]">
        <header className="flex min-h-[92svh] flex-col justify-start pt-[18svh]">
          {knobs.tagline && (
            <p className={`bs-hand text-[1.9rem] leading-none ${rise}`} style={delay(100)}>
              {knobs.tagline}
            </p>
          )}
          <h1
            className={`bs-display bs-hero-text mt-3 text-[clamp(2.8rem,12vw,4.6rem)] leading-[0.98] text-balance ${rise}`}
            style={delay(250)}
          >
            {event.title}
          </h1>
          <Scribble className="mt-2 h-4 w-56" delay={intro.plan === 'full' ? 700 : 0} />
          {event.hostLine && (
            <p className={`mt-3 text-lg font-semibold ${rise}`} style={delay(450)}>
              {event.hostLine}
            </p>
          )}
          <p className={`mt-4 text-lg font-semibold ${rise}`} style={delay(550)}>
            {time.dateLine}, {time.timeRange}
          </p>
          <p
            className={`bs-hand bs-cue mt-auto mb-10 self-center text-2xl ${rise}`}
            style={delay(1200)}
            aria-hidden
          >
            scroll into the evening ↓
          </p>
        </header>

        <div className="space-y-12">
          {view.justJoined && view.guest && <Joined name={view.guest.publicName} />}
          {cancelled && (
            <Card tilt={-1} label="Cancelled">
              <h2 className="bs-display text-[2rem] leading-tight">Rained out</h2>
              <p className="mt-2 text-lg">
                This one’s cancelled, sorry! The hosts will be in touch about another day.
              </p>
            </Card>
          )}
          {event.isOver && (
            <Card tilt={-1} label="Thanks">
              <h2 className="bs-display text-[2rem] leading-tight">Thanks for coming!</h2>
              <p className="bs-hand mt-2 text-2xl">same time next summer?</p>
            </Card>
          )}

          <Card tilt={-1.2} label="When">
            <p className="bs-hand text-2xl">when</p>
            <p className="bs-display mt-1 text-[2rem] leading-tight">{time.dateLine}</p>
            <p className="mt-1 text-lg font-semibold">{time.timeRange}</p>
            {!cancelled && !event.isOver && (
              <div className="mt-2 flex flex-wrap gap-x-5">
                <a
                  href={calendar.googleUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="bs-link inline-flex min-h-11 items-center"
                >
                  Add to Google Calendar
                </a>
                {calendar.icsUrl && (
                  <a href={calendar.icsUrl} className="bs-link inline-flex min-h-11 items-center">
                    Apple or Outlook
                  </a>
                )}
              </div>
            )}
          </Card>

          <Card tilt={1} label="Where">
            <p className="bs-hand text-2xl">where</p>
            <p className="bs-display mt-1 text-[2rem] leading-tight text-balance">
              {event.locationName || event.city}
            </p>
            <p className="mt-1 text-lg">{event.address ?? event.city}</p>
            {event.mapUrl ? (
              <a
                href={event.mapUrl}
                target="_blank"
                rel="noreferrer"
                className="bs-link inline-flex min-h-11 items-center"
              >
                Open the map
              </a>
            ) : (
              !view.addressVisible && (
                <p className="bs-hand mt-1 text-xl">full address once you reply</p>
              )
            )}
          </Card>

          {event.descriptionHtml && (
            <Card tilt={-0.6} label="The plan">
              <p className="bs-hand text-2xl">the plan</p>
              <div
                className="bs-description mt-1 text-lg leading-relaxed text-pretty"
                dangerouslySetInnerHTML={{ __html: event.descriptionHtml }}
              />
            </Card>
          )}

          {!cancelled && !event.isOver && (
            <Card tilt={0.8} label="Countdown">
              <p className="bs-hand text-2xl">lights on in</p>
              <Countdown startsAt={event.startsAt} />
            </Card>
          )}

          {guestList && guestList.length > 0 && (
            <Card tilt={-1} label="Who’s coming">
              <p className="bs-hand text-2xl">{event.isOver ? 'who came' : 'who’s coming'}</p>
              <ul className="mt-2 space-y-1 text-lg">
                {guestList.map((guest) => (
                  <li key={guest.publicName} className="flex items-center gap-2">
                    <span aria-hidden className="text-[var(--bs-accent)]">
                      ✓
                    </span>
                    {guest.publicName}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Rsvp />
        </div>
      </main>
    </div>
  );
}

function Joined({ name }: { name: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('joined');
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <section className="bs-card" aria-live="polite" style={{ rotate: '-1deg' }}>
      <h2 className="bs-display text-[1.8rem] leading-tight">Welcome, {name}!</h2>
      <p className="mt-2">
        This link is your own invite now, with the full address. Save it to change your answer
        later.
      </p>
      <button type="button" onClick={copy} className="bs-button mt-4">
        {copied ? 'Copied!' : 'Copy my link'}
      </button>
    </section>
  );
}
