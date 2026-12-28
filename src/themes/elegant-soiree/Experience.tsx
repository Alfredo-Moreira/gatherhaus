'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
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
import { Particles } from '@/invite-kit/fx';
import { Envelope } from './components/envelope';
import { themeVars, type Knobs } from './components/palette';
import { ReplyCard } from './components/reply-card';
import { display, script, text } from './fonts';
import type manifest from './manifest';
import './soiree.css';

const HOUR_WORDS = [
  'twelve',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
];

/** "7 PM" → "seven o’clock in the evening", the way an engraved card says it. */
function formalTime(time: string): string {
  const match = /^(\d{1,2})(?::(\d{2}))? (AM|PM)$/.exec(time);
  if (!match) return `at ${time}`;
  const hour = Number(match[1]) % 12;
  const minutes = Number(match[2] ?? 0);
  const hour24 = hour + (match[3] === 'PM' ? 12 : 0);
  const part = hour24 < 12 ? 'in the morning' : hour24 < 17 ? 'in the afternoon' : 'in the evening';
  const word = HOUR_WORDS[hour]!;
  if (minutes === 0) return `at ${word} o’clock ${part}`;
  if (minutes === 30) return `at half past ${word} ${part}`;
  return `at ${time}`;
}

function Ornament({ small = false }: { small?: boolean }) {
  return (
    <div className="flex items-center justify-center gap-3" aria-hidden>
      <span className={`es-foil-fill h-px ${small ? 'w-10' : 'w-20'}`} />
      <span className="es-foil-fill size-1.5 rotate-45" />
      <span className={`es-foil-fill h-px ${small ? 'w-10' : 'w-20'}`} />
    </div>
  );
}

/** The foil highlight follows the pointer, or the phone's tilt. */
function useFoilLight(root: React.RefObject<HTMLDivElement | null>, enabled: boolean) {
  useEffect(() => {
    const element = root.current;
    if (!element || !enabled) return;
    let frame = 0;
    const set = (ratio: number) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() =>
        element.style.setProperty('--es-foil-x', `${Math.round(15 + ratio * 70)}%`),
      );
    };
    const onPointer = (event: PointerEvent) => set(event.clientX / window.innerWidth);
    const onTilt = (event: DeviceOrientationEvent) =>
      event.gamma !== null && set(Math.min(1, Math.max(0, (event.gamma + 30) / 60)));
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('deviceorientation', onTilt, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('deviceorientation', onTilt);
    };
  }, [root, enabled]);
}

function Countdown({ startsAt }: { startsAt: string }) {
  const countdown = useCountdown(startsAt);
  if (countdown?.isPast) return null;
  const parts = [
    { value: countdown?.days, label: countdown?.days === 1 ? 'day' : 'days' },
    { value: countdown?.hours, label: countdown?.hours === 1 ? 'hour' : 'hours' },
    { value: countdown?.minutes, label: countdown?.minutes === 1 ? 'minute' : 'minutes' },
  ];
  return (
    <div
      className="flex justify-center gap-8"
      role="timer"
      aria-label={countdown ? `${countdown.days} days, ${countdown.hours} hours to go` : undefined}
    >
      {parts.map((part, i) => (
        <div key={i} className="grid justify-items-center" aria-hidden>
          <span className={`es-display text-4xl tabular-nums ${countdown ? '' : 'opacity-0'}`}>
            {part.value ?? '00'}
          </span>
          <span className="es-muted text-base italic">{part.label}</span>
        </div>
      ))}
    </div>
  );
}

export default function Experience() {
  const view = useInvite();
  const knobs: Knobs = useKnobs<typeof manifest.knobs>();
  const time = useEventTime();
  const calendar = useCalendar();
  const guestList = useGuestList();
  const rsvp = useRsvp();
  const reduced = useReducedMotion();
  const intro = useIntro(knobs.intro);
  const root = useRef<HTMLDivElement>(null);
  const [opened, setOpened] = useState(false);
  const [stageGone, setStageGone] = useState(false);
  const revealed = opened || intro.plan === 'none';
  const showStage = !stageGone && intro.plan !== 'none';
  useFoilLight(root, !reduced);

  // A fresh "yes" gets a shower of gold dust; the drawing of "See you there" comes with it.
  const [shower, setShower] = useState(0);
  const showerTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useRsvpSaved((answer) => {
    if (answer.status !== 'yes') return;
    setShower((n) => n + 1);
    clearTimeout(showerTimer.current);
    showerTimer.current = setTimeout(() => setShower(0), 4500);
  });
  useEffect(() => () => clearTimeout(showerTimer.current), []);

  const onReveal = useCallback(() => setOpened(true), []);
  const { finish } = intro;
  const onDone = useCallback(() => {
    setStageGone(true);
    finish();
  }, [finish]);

  const { event } = view;
  const cancelled = event.status === 'cancelled';
  const monogram = knobs.monogram || event.title.charAt(0);
  const greeting = view.guest ? `For ${view.guest.publicName}` : 'You’re warmly invited';
  const dark = knobs.envelopeColor === 'midnight' || knobs.envelopeColor === 'burgundy';

  return (
    <div
      ref={root}
      className={`es-root ${display.variable} ${text.variable} ${script.variable}`}
      style={themeVars(knobs) as CSSProperties}
    >
      <div className="es-room-light" aria-hidden />
      <div className="es-room-vignette" aria-hidden />
      {rsvp.rsvp?.status === 'yes' && !cancelled && !event.isOver && (
        <div className="pointer-events-none fixed inset-0" aria-hidden>
          <Particles kind="dust" density={shower ? 26 : 5} burst={shower} />
        </div>
      )}

      {showStage && (
        <Envelope
          plan={intro.plan}
          monogram={monogram}
          addressedTo={view.guest?.publicName ?? ''}
          dark={dark}
          onReveal={onReveal}
          onDone={onDone}
        />
      )}

      <main
        className="es-card-wrap mx-auto w-full max-w-[38rem] px-3 pt-[max(2.5rem,env(safe-area-inset-top))] pb-24 sm:px-6 sm:pt-16"
        data-hidden={revealed ? undefined : ''}
        aria-hidden={revealed ? undefined : true}
      >
        {view.justJoined && view.guest && <JoinedSlip name={view.guest.publicName} />}

        <article className="es-card overflow-hidden text-center">
          {cancelled && (
            <p className="es-ribbon es-display px-6 py-3 text-lg italic">
              This evening has been cancelled
            </p>
          )}
          <div className="space-y-10 px-7 pt-14 pb-10 sm:px-14">
            <header className="space-y-5">
              <div
                className="es-foil-fill mx-auto grid size-16 place-items-center rounded-full p-[1.5px]"
                aria-hidden
              >
                <span className="es-display grid size-full place-items-center rounded-full bg-[var(--es-paper)] text-3xl italic">
                  <span className="es-foil-text">{monogram}</span>
                </span>
              </div>
              <p className="es-script text-[2.1rem] leading-none">
                {event.isOver ? 'Thank you for a lovely evening' : greeting}
              </p>
              {!event.isOver && !cancelled && <p className="es-muted italic">please join us for</p>}
              <h1 className="es-display text-[clamp(2.4rem,9vw,3.6rem)] leading-[1.05] font-medium text-balance">
                {event.title}
              </h1>
              {event.hostLine && <p className="es-muted italic text-balance">{event.hostLine}</p>}
            </header>

            <Ornament />

            <section aria-label="When" className="space-y-1">
              <p className="italic">{time.weekday}</p>
              <p className="es-display text-4xl">{time.date}</p>
              <p className="italic">{formalTime(time.time)}</p>
            </section>

            <section aria-label="Where" className="space-y-1">
              {event.locationName && (
                <p className="es-display text-2xl italic text-balance">{event.locationName}</p>
              )}
              <p className="text-balance">{event.address ?? event.city}</p>
              {event.mapUrl ? (
                <a
                  href={event.mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="es-link inline-flex min-h-11 items-center italic"
                >
                  Open the map
                </a>
              ) : (
                !view.addressVisible && (
                  <p className="es-muted text-base italic">The address arrives with your reply.</p>
                )
              )}
            </section>

            {event.descriptionHtml && (
              <div
                className="es-description mx-auto max-w-[30rem] text-pretty"
                dangerouslySetInnerHTML={{ __html: event.descriptionHtml }}
              />
            )}

            {!cancelled && !event.isOver && (
              <>
                <Ornament small />
                <Countdown startsAt={event.startsAt} />
                <p className="flex flex-wrap justify-center gap-x-6">
                  <a
                    href={calendar.googleUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="es-link inline-flex min-h-11 items-center italic"
                  >
                    Add to Google Calendar
                  </a>
                  {calendar.icsUrl && (
                    <a
                      href={calendar.icsUrl}
                      className="es-link inline-flex min-h-11 items-center italic"
                    >
                      Add to Apple or Outlook
                    </a>
                  )}
                </p>
              </>
            )}

            {cancelled && (
              <p className="es-muted italic">
                We’re sorry to miss you. The hosts will be in touch.
              </p>
            )}

            {guestList && guestList.length > 0 && (
              <section aria-labelledby="es-guests" className="space-y-3">
                <h2 id="es-guests" className="es-script text-3xl">
                  {event.isOver ? 'Who joined us' : 'Joining us'}
                </h2>
                <ul className="mx-auto grid max-w-sm grid-cols-2 gap-x-6 gap-y-1 italic">
                  {guestList.map((guest) => (
                    <li key={guest.publicName} className="text-balance">
                      {guest.publicName}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <div className="px-5 pb-5 sm:px-8 sm:pb-8">
            <ReplyCard justSaved={rsvp.savedCount > 0} />
          </div>
        </article>
      </main>
    </div>
  );
}

function JoinedSlip({ name }: { name: string }) {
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
    <aside className="es-reply mb-4 px-6 py-5 text-center text-[var(--es-ink)]" aria-live="polite">
      <p className="es-display text-xl italic">Welcome, {name}</p>
      <p className="es-muted mt-1 text-base">
        This is now your own invitation, with the full address. Keep the link to change your reply
        later.
      </p>
      <button type="button" onClick={copy} className="es-link mt-2 min-h-11 italic">
        {copied ? 'Link copied' : 'Copy my link'}
      </button>
    </aside>
  );
}
