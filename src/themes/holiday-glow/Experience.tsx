'use client';

import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from 'react';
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
import { FairyLights, useScrollLights, BULB_COUNT } from './components/fairy-lights';
import { GlobeFallback } from './components/globe-fallback';
import type { GlobeControls } from './components/globe-scene';
import { Rsvp } from './components/rsvp';
import { body, display } from './fonts';
import type manifest from './manifest';
import './holiday.css';

const GlobeScene = lazy(() => import('./components/globe-scene'));

const SNOW_DENSITY = { none: 0, gentle: 9, blizzard: 34 } as const;

let webglSupport: boolean | undefined;
const noop = () => () => {};

/** Checked once per page: a canvas that can make a WebGL context, and the guest isn't saving data. */
function canRenderWebGL(): boolean {
  if (webglSupport === undefined) {
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
      ?.saveData;
    try {
      const canvas = document.createElement('canvas');
      webglSupport =
        !saveData && Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
    } catch {
      webglSupport = false;
    }
  }
  return webglSupport;
}

/** WebGL, motion welcome, not saving data: then the 3D globe replaces the illustration. */
function useCan3D(reduced: boolean): boolean {
  const supported = useSyncExternalStore(noop, canRenderWebGL, () => false);
  return supported && !reduced;
}

function Countdown({ startsAt }: { startsAt: string }) {
  const countdown = useCountdown(startsAt);
  if (countdown?.isPast) return null;
  const units = [
    ['days', countdown?.days],
    ['hours', countdown?.hours],
    ['min', countdown?.minutes],
    ['sec', countdown?.seconds],
  ] as const;
  return (
    <div
      role="timer"
      aria-label={
        countdown ? `${countdown.days} days and ${countdown.hours} hours to go` : 'Countdown'
      }
      className="grid grid-cols-4 gap-2"
    >
      {units.map(([label, value]) => (
        <div
          key={label}
          className="rounded-2xl bg-white/6 py-3 text-center ring-1 ring-white/10"
          aria-hidden
        >
          <div
            className={`hg-display text-[2rem] leading-none tabular-nums ${countdown ? '' : 'opacity-0'}`}
          >
            {String(value ?? 0).padStart(2, '0')}
          </div>
          <div className="hg-label mt-1 text-xs">{label}</div>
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
  const rsvp = useRsvp();
  const reduced = useReducedMotion();
  const intro = useIntro(knobs.intro);
  const can3D = useCan3D(reduced);
  const { event } = view;
  const cancelled = event.status === 'cancelled';

  // The globe: illustration first, 3D once it has drawn its first frame.
  const controls = useRef<GlobeControls>({
    spin: 0,
    tilt: 0,
    dragging: false,
    energy: 0.5,
    wobble: 0,
  });
  const [sceneReady, setSceneReady] = useState(false);
  const [stageVisible, setStageVisible] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) =>
      setStageVisible(entry?.isIntersecting ?? true),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const [snowBurst, setSnowBurst] = useState(0);
  const swirl = useCallback(() => {
    controls.current.energy = 1;
    controls.current.wobble += 3;
    setSnowBurst((n) => n + 1);
  }, []);

  // Drag to turn (horizontal), a little tilt (vertical); a tap swirls the snow.
  const drag = useRef<{ x: number; y: number; moved: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, moved: 0 };
    controls.current.dragging = true;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.x = e.clientX;
    d.y = e.clientY;
    d.moved += Math.abs(dx) + Math.abs(dy);
    controls.current.spin += dx * 0.012;
    controls.current.tilt = Math.max(-0.25, Math.min(0.25, controls.current.tilt + dy * 0.004));
  };
  const onPointerUp = () => {
    if (drag.current && drag.current.moved < 6) swirl();
    drag.current = null;
    controls.current.dragging = false;
    controls.current.tilt *= 0.5;
  };

  // A shake of the phone stirs the snow too (Android sends motion events without asking).
  useEffect(() => {
    if (!can3D) return;
    let last = 0;
    const onMotion = (event: DeviceMotionEvent) => {
      const a = event.accelerationIncludingGravity;
      if (!a || a.x === null || a.y === null || a.z === null) return;
      const force = Math.hypot(a.x, a.y, a.z);
      const now = performance.now();
      if (force > 24 && now - last > 600) {
        last = now;
        swirl();
      }
    };
    window.addEventListener('devicemotion', onMotion);
    return () => window.removeEventListener('devicemotion', onMotion);
  }, [can3D, swirl]);

  // Lights: the first five come on one by one as the page opens, the rest as the guest scrolls,
  // all of them for a yes.
  const [counted, setCounted] = useState(0);
  const { plan, finish } = intro;
  useEffect(() => {
    if (plan !== 'full' && plan !== 'short') return;
    const step = plan === 'full' ? 140 : 40;
    let n = 0;
    const timer = setInterval(() => {
      n += 1;
      setCounted(n);
      if (n >= 5) {
        clearInterval(timer);
        finish();
      }
    }, step);
    return () => clearInterval(timer);
  }, [plan, finish]);
  const introLit = plan === 'none' ? 5 : counted;
  const scrollLit = useScrollLights(introLit, !cancelled);
  const allLit = rsvp.rsvp?.status === 'yes' && !cancelled;
  const lit = cancelled ? 0 : allLit ? BULB_COUNT : Math.max(introLit, scrollLit);

  // A fresh yes: every light flares and the snow goes up in a swirl.
  const [flare, setFlare] = useState(0);
  useRsvpSaved((answer) => {
    if (answer.status !== 'yes') return;
    setFlare((n) => n + 1);
    swirl();
  });

  const accent = knobs.accentColor;
  const entrance = (delay: number): CSSProperties | undefined =>
    intro.plan === 'full' ? ({ '--delay': `${delay}ms` } as CSSProperties) : undefined;
  const rise = intro.plan === 'full' ? 'hg-rise' : '';

  return (
    <div
      className={`hg-root ${display.variable} ${body.variable}`}
      style={{ '--hg-accent': accent } as CSSProperties}
    >
      {knobs.snow !== 'none' && (
        <div className="pointer-events-none fixed inset-0 z-0" aria-hidden>
          <Particles kind="snow" density={SNOW_DENSITY[knobs.snow]} burst={snowBurst} />
        </div>
      )}
      <FairyLights lit={lit} flare={flare} />

      <main className="relative z-10 mx-auto w-full max-w-xl px-4 pb-24">
        <header className="flex min-h-[100svh] flex-col items-center justify-center gap-2 pt-16 pb-10 text-center">
          {knobs.tagline && (
            <p className={`hg-label text-base ${rise}`} style={entrance(200)}>
              {knobs.tagline}
            </p>
          )}
          <div
            ref={stage}
            className="hg-stage"
            onPointerDown={can3D ? onPointerDown : undefined}
            onPointerMove={can3D ? onPointerMove : undefined}
            onPointerUp={can3D ? onPointerUp : undefined}
            onPointerCancel={can3D ? onPointerUp : undefined}
          >
            <div className="hg-halo" aria-hidden />
            <div className="hg-fallback" data-hidden={sceneReady ? '' : undefined}>
              <GlobeFallback accent={accent} />
            </div>
            {can3D && (
              <div className="hg-canvas" data-hidden={sceneReady ? undefined : ''}>
                <Suspense fallback={null}>
                  <GlobeScene
                    accent={accent}
                    controls={controls}
                    active={stageVisible}
                    onReady={() => setSceneReady(true)}
                  />
                </Suspense>
              </div>
            )}
          </div>
          <h1
            className={`hg-display hg-glow-text -mt-2 text-[clamp(2.4rem,10vw,4rem)] leading-[1.02] font-semibold text-balance ${rise}`}
            style={entrance(500)}
          >
            {event.title}
          </h1>
          {event.hostLine && (
            <p className={`text-lg text-[var(--hg-mist)] ${rise}`} style={entrance(650)}>
              {event.hostLine}
            </p>
          )}
          {can3D && sceneReady && (
            <p className={`hg-label mt-3 text-sm ${rise}`} style={entrance(1100)}>
              Drag the globe to turn it. Tap it to shake the snow.
            </p>
          )}
        </header>

        <div className="space-y-4">
          {view.justJoined && view.guest && <JoinedCard name={view.guest.publicName} />}

          {cancelled && (
            <section className="hg-card px-6 py-7 text-center">
              <h2 className="hg-display text-3xl">This party is cancelled</h2>
              <p className="hg-label mt-2">
                We’re sorry to miss you this year. The hosts will be in touch.
              </p>
            </section>
          )}
          {event.isOver && (
            <section className="hg-card px-6 py-7 text-center">
              <h2 className="hg-display hg-glow-text text-3xl">Thanks for coming</h2>
              <p className="hg-label mt-2">It wouldn’t have been the same without you.</p>
            </section>
          )}

          <section
            className="hg-card grid gap-6 px-6 py-7 sm:grid-cols-2"
            aria-label="When and where"
          >
            <div>
              <p className="hg-label">When</p>
              <p className="hg-display mt-1 text-[1.75rem] leading-tight">{time.dateLine}</p>
              <p className="mt-1 text-lg">{time.timeRange}</p>
            </div>
            <div>
              <p className="hg-label">Where</p>
              <p className="hg-display mt-1 text-[1.75rem] leading-tight text-balance">
                {event.locationName || event.city}
              </p>
              <p className="mt-1 text-lg text-balance">{event.address ?? event.city}</p>
              {event.mapUrl ? (
                <a
                  href={event.mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="hg-link mt-1 inline-flex min-h-11 items-center"
                >
                  Open the map
                </a>
              ) : (
                !view.addressVisible && (
                  <p className="hg-label mt-1 text-sm">
                    You’ll get the full address after you reply.
                  </p>
                )
              )}
            </div>
          </section>

          {event.descriptionHtml && (
            <section className="hg-card px-6 py-7">
              <div
                className="hg-description text-lg leading-relaxed text-pretty"
                dangerouslySetInnerHTML={{ __html: event.descriptionHtml }}
              />
            </section>
          )}

          {!cancelled && !event.isOver && (
            <section className="hg-card space-y-5 px-5 py-6" aria-label="Countdown">
              <Countdown startsAt={event.startsAt} />
              <div className="flex flex-wrap justify-center gap-x-6">
                <a
                  href={calendar.googleUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="hg-link inline-flex min-h-11 items-center"
                >
                  Add to Google Calendar
                </a>
                {calendar.icsUrl && (
                  <a href={calendar.icsUrl} className="hg-link inline-flex min-h-11 items-center">
                    Add to Apple or Outlook
                  </a>
                )}
              </div>
            </section>
          )}

          {guestList && guestList.length > 0 && (
            <section className="hg-card px-6 py-7" aria-labelledby="hg-guests">
              <h2 id="hg-guests" className="hg-display text-2xl">
                {event.isOver ? 'Who came' : 'Who’s coming'}
              </h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {guestList.map((guest) => (
                  <li
                    key={guest.publicName}
                    className="rounded-full bg-white/8 px-3.5 py-1.5 ring-1 ring-white/10"
                  >
                    {guest.publicName}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Rsvp />
        </div>
      </main>
    </div>
  );
}

function JoinedCard({ name }: { name: string }) {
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
    <section className="hg-card px-6 py-6 text-center" aria-live="polite">
      <h2 className="hg-display text-2xl">Welcome, {name}</h2>
      <p className="hg-label mt-2">
        This link is your own invitation now, with the full address. Save it to change your answer
        later.
      </p>
      <button type="button" onClick={copy} className="hg-button mt-4">
        {copied ? 'Link copied' : 'Copy my link'}
      </button>
    </section>
  );
}
