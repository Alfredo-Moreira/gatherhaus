'use client';

import { motion, MotionConfig, useAnimate } from 'motion/react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  useCalendar,
  useCountdown,
  useEventTime,
  useGuestList,
  useIntro,
  useInvite,
  useKnobs,
  useRsvpSaved,
} from '@/invite-kit';
import { Confetti } from '@/invite-kit/fx';
import { BalloonShape } from './components/balloon';
import { Rsvp } from './components/rsvp';
import { body, display } from './fonts';
import manifest, { PALETTES } from './manifest';
import './birthday.css';

const CONFETTI = { light: 110, party: 260, absurd: 620 } as const;
const POP_EASE = [0.34, 1.56, 0.64, 1] as const;

/** The cluster the balloons rush into, covering the name. Popped from the middle outwards. */
const CLUSTER = [
  { x: 50, y: 44, size: 124, tone: 'a' },
  { x: 33, y: 38, size: 100, tone: 'b' },
  { x: 67, y: 37, size: 108, tone: 'c' },
  { x: 41, y: 55, size: 92, tone: 'c' },
  { x: 60, y: 56, size: 98, tone: 'a' },
  { x: 52, y: 27, size: 88, tone: 'b' },
  { x: 18, y: 52, size: 84, tone: 'a' },
  { x: 83, y: 50, size: 88, tone: 'b' },
] as const;
const RAYS = [0, 60, 120, 180, 240, 300];

/** After the intro: a few balloons bobbing at the edges. */
const FLOATERS = [
  { x: 6, y: 18, size: 74, tone: 'b', dur: 6.5, delay: 0 },
  { x: 90, y: 12, size: 82, tone: 'a', dur: 7.2, delay: -2 },
  { x: 88, y: 66, size: 64, tone: 'c', dur: 5.8, delay: -1 },
] as const;

type Tone = 'a' | 'b' | 'c';

function Reel({
  digit,
  delay,
  play,
}: {
  digit: number;
  delay: number;
  play: 'full' | 'short' | 'still';
}) {
  // Two full turns, then the digit: a slot machine landing with a little overshoot. The digit after
  // it is on the strip too, so the overshoot shows a number rather than a gap.
  const strip = [...'01234567890123456789'.split('').map(Number), digit, (digit + 1) % 10];
  const target = `-${strip.length - 2}em`;
  return (
    <span className="bb-reel">
      <motion.span
        className="bb-reel-strip"
        initial={play === 'still' ? { y: target } : { y: '0em' }}
        animate={{ y: target }}
        transition={
          play === 'still'
            ? { duration: 0 }
            : {
                duration: play === 'full' ? 1.5 + delay : 0.7,
                ease: POP_EASE,
                delay: play === 'full' ? 0.25 : 0,
              }
        }
      >
        {strip.map((d, i) => (
          <span key={i} style={{ height: '1em' }}>
            {d}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

function KineticName({
  text,
  play,
  big,
}: {
  text: string;
  play: 'hidden' | 'full' | 'short' | 'still';
  big: boolean;
}) {
  const letters = [...text];
  return (
    <p
      aria-hidden
      className={`bb-name bb-display ${big ? 'text-[clamp(5.5rem,31vw,13rem)]' : 'text-[clamp(3rem,13vw,6.5rem)]'}`}
    >
      {letters.map((letter, i) =>
        letter === ' ' ? (
          <span key={i} className="inline-block w-[0.3em]" />
        ) : (
          <motion.span
            key={i}
            className="bb-letter"
            initial={play === 'still' ? false : { y: '-120%', opacity: 0 }}
            animate={
              play === 'hidden'
                ? { y: '-120%', opacity: 0 }
                : play === 'still'
                  ? { y: '0%', opacity: 1 }
                  : {
                      y: ['-120%', '0%', '-10%', '0%'],
                      scaleY: [1.25, 0.78, 1.06, 1],
                      scaleX: [0.85, 1.18, 0.97, 1],
                      opacity: 1,
                    }
            }
            transition={
              play === 'full' || play === 'short'
                ? {
                    duration: play === 'full' ? 0.75 : 0.5,
                    times: [0, 0.5, 0.75, 1],
                    // The gaps shrink as the word goes on, so it lands as one wave.
                    delay: (play === 'full' ? 0.08 : 0.04) * Math.sqrt(i) * 1.6,
                    opacity: {
                      duration: 0.1,
                      delay: (play === 'full' ? 0.08 : 0.04) * Math.sqrt(i) * 1.6,
                    },
                  }
                : { duration: 0 }
            }
          >
            {letter}
          </motion.span>
        ),
      )}
    </p>
  );
}

function Sticker({
  tone,
  tilt,
  children,
  label,
}: {
  tone: Tone | 'paper';
  tilt: number;
  children: ReactNode;
  label: string;
}) {
  return (
    <motion.section
      aria-label={label}
      className="bb-sticker"
      data-tone={tone}
      style={{ rotate: tilt }}
      whileTap={{ rotate: [tilt, tilt - 4, tilt + 3, tilt - 1.5, tilt], scale: [1, 1.03, 1] }}
      transition={{ duration: 0.5 }}
    >
      {children}
    </motion.section>
  );
}

function Countdown({ startsAt }: { startsAt: string }) {
  const countdown = useCountdown(startsAt);
  if (countdown?.isPast) return null;
  return (
    <div
      role="timer"
      aria-label={countdown ? `${countdown.days} days to go` : 'Countdown'}
      className="flex items-end gap-5"
    >
      {[
        [countdown?.days, countdown?.days === 1 ? 'day' : 'days'],
        [countdown?.hours, 'hrs'],
        [countdown?.minutes, 'min'],
      ].map(([value, label]) => (
        <div key={label as string} aria-hidden>
          <div
            className={`bb-display text-[3.2rem] leading-none tabular-nums ${countdown ? '' : 'opacity-0'}`}
          >
            {value ?? 0}
          </div>
          <div className="font-semibold">{label}</div>
        </div>
      ))}
    </div>
  );
}

export default function Experience() {
  const view = useInvite();
  const knobs = useKnobs<typeof manifest.knobs>();
  const time = useEventTime();
  const calendar = useCalendar();
  const guestList = useGuestList();
  const intro = useIntro(knobs.intro);
  const palette = PALETTES[knobs.palette];
  const { event } = view;
  const cancelled = event.status === 'cancelled';

  const name = knobs.honoree.trim();
  const bigText = name || event.title;
  // What the name and age are doing. The full opening sets it as the balloons pop; otherwise it
  // follows from the plan (a quick drop for returning guests, already in place without an intro).
  const [played, setPlayed] = useState<'hidden' | 'full' | 'still'>('hidden');
  const [floating, setFloating] = useState(false);
  const stage =
    intro.plan === 'none'
      ? 'still'
      : intro.plan === 'short'
        ? played === 'still'
          ? 'still'
          : 'short'
        : played;
  const floaters = floating || intro.plan === 'none' || intro.plan === 'short';
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const skipped = useRef(false);

  const skip = useCallback(() => {
    if (skipped.current) return;
    skipped.current = true;
    scope.current
      ?.querySelectorAll<HTMLElement>('[data-cluster]')
      .forEach((el) => (el.style.opacity = '0'));
    setPlayed('still');
    setFloating(true);
    intro.finish();
  }, [intro, scope]);

  // The opening. Balloons rush up into a bunch over the name, hang there a beat, then pop from the
  // middle outwards; the letters drop in as the last ones go and the age spins up.
  const { plan, finish } = intro;
  useEffect(() => {
    if (plan === 'short') finish();
    if (plan !== 'full') return;
    let cancelledRun = false;
    (async () => {
      const balloons = CLUSTER.map((_, i) => `[data-cluster="${i}"]`);
      await Promise.all(
        balloons.map((selector, i) =>
          animate(
            selector,
            { y: ['110vh', '0vh'] },
            {
              type: 'spring',
              stiffness: 110,
              damping: 13,
              mass: 0.9,
              delay: [0, 0.06, 0.09, 0.14, 0.16, 0.2, 0.23, 0.25][i],
            },
          ),
        ),
      );
      if (cancelledRun || skipped.current) return;
      await new Promise((resolve) => setTimeout(resolve, 250));
      for (const [i, selector] of balloons.entries()) {
        if (cancelledRun || skipped.current) return;
        void animate(
          `${selector} .bb-balloon-body`,
          { scale: [1, 1.3], opacity: [1, 0] },
          { duration: 0.13, ease: 'easeOut' },
        );
        void animate(
          `${selector} .bb-pop-line`,
          { y: [-18, -52], opacity: [0, 1, 0] },
          { duration: 0.32, ease: 'easeOut' },
        );
        if (i === 3) setPlayed('full');
        await new Promise((resolve) => setTimeout(resolve, i < 2 ? 130 : 85));
      }
      if (cancelledRun || skipped.current) return;
      setFloating(true);
      setTimeout(() => !skipped.current && finish(), 1200);
    })();
    return () => {
      cancelledRun = true;
    };
  }, [plan, finish, animate]);

  // A fresh yes fires the confetti cannon.
  const [fire, setFire] = useState(0);
  useRsvpSaved((answer) => answer.status === 'yes' && setFire((n) => n + 1));

  const vars = {
    '--bb-bg': palette.bg,
    '--bb-ink': palette.ink,
    '--bb-a': palette.a,
    '--bb-b': palette.b,
    '--bb-c': palette.c,
    '--bb-on-a': palette.onA,
    '--bb-on-b': palette.onB,
    '--bb-on-c': palette.onC,
    '--bb-paper': palette.paper,
    '--bb-paper-ink': palette.paperInk,
  } as CSSProperties;
  const toneColor = (tone: Tone) => palette[tone];
  const introRunning = intro.plan === 'full' && !intro.done;
  const reel = stage === 'hidden' ? null : stage === 'still' ? 'still' : stage;

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`bb-root ${display.variable} ${body.variable}`}
        data-palette={knobs.palette}
        style={vars}
      >
        <noscript>
          <style>{'.bb-letter{opacity:1!important;transform:none!important}'}</style>
        </noscript>
        <Confetti
          fireKey={fire}
          amount={CONFETTI[knobs.confetti]}
          colors={[palette.a, palette.b, palette.c, palette.paper]}
        />

        <header ref={scope} className="bb-hero" onClick={introRunning ? skip : undefined}>
          {introRunning && (
            <button
              type="button"
              className="bb-skip"
              onClick={(e) => (e.stopPropagation(), skip())}
            >
              Skip
            </button>
          )}
          {knobs.intro &&
            CLUSTER.map((b, i) => (
              <div
                key={i}
                data-cluster={i}
                className="bb-balloon motion-reduce:hidden"
                style={
                  {
                    left: `${b.x}%`,
                    top: `${b.y}%`,
                    translate: '-50% -50%',
                    '--size': `${b.size}px`,
                    transform: 'translateY(110vh)',
                    zIndex: 10,
                  } as CSSProperties
                }
                aria-hidden
              >
                <div className="bb-balloon-body" style={{ color: palette.ink }}>
                  <BalloonShape color={toneColor(b.tone)} />
                </div>
                {RAYS.map((angle) => (
                  <span
                    key={angle}
                    className="absolute top-[30%] left-1/2"
                    style={{ rotate: `${angle}deg` }}
                  >
                    <span className="bb-pop-line" />
                  </span>
                ))}
              </div>
            ))}
          {floaters &&
            FLOATERS.map((b, i) => (
              <div
                key={i}
                className="bb-balloon bb-float"
                style={
                  {
                    left: `${b.x}%`,
                    top: `${b.y}%`,
                    translate: '-50% 0',
                    '--size': `${b.size}px`,
                    '--dur': `${b.dur}s`,
                    '--delay': `${b.delay}s`,
                    color: palette.ink,
                  } as CSSProperties
                }
                aria-hidden
              >
                <BalloonShape color={toneColor(b.tone)} />
              </div>
            ))}

          <div className="relative z-[5] grid justify-items-center gap-5">
            <KineticName text={bigText} play={stage} big={Boolean(name)} />
            {knobs.age !== null && name && (
              <p className="bb-display flex items-center gap-3 text-[clamp(1.6rem,6vw,2.4rem)]">
                <span
                  className={`font-[family-name:var(--bb-body)] font-semibold transition-opacity duration-300 ${reel ? '' : 'opacity-0'}`}
                >
                  {event.isOver ? 'turned' : 'is turning'}
                </span>
                <span
                  className={`bb-age text-[clamp(3.2rem,14vw,5.5rem)] leading-none transition-opacity duration-200 ${reel ? '' : 'opacity-0'}`}
                  aria-label={String(knobs.age)}
                >
                  {reel &&
                    String(knobs.age)
                      .split('')
                      .map((d, i) => (
                        <Reel key={i} digit={Number(d)} delay={i * 0.35} play={reel} />
                      ))}
                </span>
              </p>
            )}
            <div className="space-y-1">
              <h1 className="text-[clamp(1.5rem,5.5vw,2.2rem)] leading-tight font-semibold text-balance">
                {event.title}
              </h1>
              {event.hostLine && <p className="font-medium opacity-85">{event.hostLine}</p>}
            </div>
          </div>
        </header>

        <main className="relative z-[1] mx-auto grid w-full max-w-xl gap-6 px-4 pb-24">
          {view.justJoined && view.guest && <JoinedSticker name={view.guest.publicName} />}
          {cancelled && (
            <Sticker tone="paper" tilt={-1.5} label="Cancelled">
              <h2 className="bb-display text-[2.2rem] leading-none">Party’s off</h2>
              <p className="mt-2 text-lg font-medium">
                Sorry! This one is cancelled. The hosts will be in touch.
              </p>
            </Sticker>
          )}
          {event.isOver && (
            <Sticker tone="a" tilt={-1.5} label="Thanks">
              <h2 className="bb-display text-[2.2rem] leading-none">What a party!</h2>
              <p className="mt-2 text-lg font-medium">
                Thanks for coming and making it one to remember.
              </p>
            </Sticker>
          )}

          <div className="grid gap-6 sm:grid-cols-2">
            <Sticker tone="b" tilt={-2} label="When">
              <span className="bb-tag">When</span>
              <p className="bb-display mt-3 text-[2rem] leading-none">{time.short}</p>
              <p className="mt-2 text-lg font-semibold">{time.timeRange}</p>
            </Sticker>
            <Sticker tone="c" tilt={1.5} label="Where">
              <span className="bb-tag">Where</span>
              <p className="bb-display mt-3 text-[1.7rem] leading-tight text-balance">
                {event.locationName || event.city}
              </p>
              <p className="mt-1 font-semibold text-balance">{event.address ?? event.city}</p>
              {event.mapUrl ? (
                <a
                  href={event.mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="bb-link inline-flex min-h-11 items-center"
                >
                  Open the map
                </a>
              ) : (
                !view.addressVisible && (
                  <p className="mt-1 text-sm font-medium">Full address after you reply.</p>
                )
              )}
            </Sticker>
          </div>

          {event.descriptionHtml && (
            <Sticker tone="paper" tilt={-0.8} label="The plan">
              <span className="bb-tag">The plan</span>
              <div
                className="bb-description mt-3 text-lg leading-relaxed font-medium text-pretty"
                dangerouslySetInnerHTML={{ __html: event.descriptionHtml }}
              />
            </Sticker>
          )}

          {!cancelled && !event.isOver && (
            <Sticker tone="a" tilt={1.2} label="Countdown">
              <span className="bb-tag">Party starts in</span>
              <div className="mt-3">
                <Countdown startsAt={event.startsAt} />
              </div>
              <div className="mt-3 flex flex-wrap gap-x-5">
                <a
                  href={calendar.googleUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="bb-link inline-flex min-h-11 items-center"
                >
                  Add to Google Calendar
                </a>
                {calendar.icsUrl && (
                  <a href={calendar.icsUrl} className="bb-link inline-flex min-h-11 items-center">
                    Apple or Outlook
                  </a>
                )}
              </div>
            </Sticker>
          )}

          {guestList && guestList.length > 0 && (
            <Sticker tone="paper" tilt={-1.2} label="Who’s coming">
              <span className="bb-tag">{event.isOver ? 'Who came' : 'Who’s coming'}</span>
              <ul className="mt-3 flex flex-wrap gap-2">
                {guestList.map((guest, i) => (
                  <li
                    key={guest.publicName}
                    className="rounded-full px-3.5 py-1.5 font-semibold"
                    style={{
                      background: [palette.a, palette.b, palette.c][i % 3],
                      color: [palette.onA, palette.onB, palette.onC][i % 3],
                      rotate: `${(i % 2 ? 1 : -1) * 2}deg`,
                    }}
                  >
                    {guest.publicName}
                  </li>
                ))}
              </ul>
            </Sticker>
          )}

          <Rsvp />
        </main>
      </div>
    </MotionConfig>
  );
}

function JoinedSticker({ name }: { name: string }) {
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
    <section className="bb-sticker" data-tone="b" style={{ rotate: '-1deg' }} aria-live="polite">
      <h2 className="bb-display text-[2rem] leading-none">Welcome, {name}!</h2>
      <p className="mt-2 font-medium">
        This link is your own invite now, with the full address. Save it to change your answer
        later.
      </p>
      <button type="button" onClick={copy} className="bb-button mt-4 w-full">
        {copied ? 'Copied!' : 'Copy my link'}
      </button>
    </section>
  );
}
