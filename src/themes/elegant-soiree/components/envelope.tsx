'use client';

import { useAnimate } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { IntroPlan } from '@/invite-kit';

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const FLECKS = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2 + (i % 3) * 0.3;
  const distance = 46 + ((i * 37) % 40);
  return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance + 18, r: (i * 53) % 360 };
});

/**
 * The opening: an envelope in candlelight. Tapping the seal (or waiting a moment) cracks the wax,
 * lifts the flap and raises the letter; then the stage dissolves into the invitation.
 *
 * Timeline (full; the short intro runs the same moves at 0.55× without waiting for a tap):
 *   0     seal pressed, cracks, flecks burst       lead
 *   260   flap opens (rotateX 0→180, ease-in-out)  lead
 *   760   letter rises out of the pocket           lead
 *   1500  stage dissolves ↔ invitation rises       crossfade (onReveal)
 *   2050  stage gone                               (onDone)
 */
export function Envelope({
  plan,
  monogram,
  addressedTo,
  dark,
  onReveal,
  onDone,
}: {
  plan: IntroPlan;
  monogram: string;
  addressedTo: string;
  dark: boolean;
  onReveal: () => void;
  onDone: () => void;
}) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [phase, setPhase] = useState<'waiting' | 'opening'>('waiting');
  const started = useRef(false);

  const open = useCallback(
    async (speed = 1) => {
      if (started.current) return;
      started.current = true;
      setPhase('opening');
      const t = (seconds: number) => seconds * speed;

      void animate('.es-hint', { opacity: 0 }, { duration: 0.15 });
      await animate('.es-seal', { scale: 0.93 }, { duration: t(0.12), ease: 'easeOut' });
      void animate(
        '[data-side="left"]',
        { x: -18, y: 34, rotate: -20, opacity: 0 },
        { duration: t(0.55), ease: EASE_OUT },
      );
      void animate(
        '[data-side="right"]',
        { x: 18, y: 38, rotate: 16, opacity: 0 },
        { duration: t(0.55), ease: EASE_OUT },
      );
      FLECKS.forEach((fleck, i) => {
        void animate(
          `.es-fleck:nth-of-type(${i + 1})`,
          {
            x: [0, fleck.x],
            y: [0, fleck.y],
            rotate: [0, fleck.r],
            opacity: [1, 0],
            scale: [1, 0.6],
          },
          { duration: t(0.6), ease: EASE_OUT },
        );
      });

      const flap = scope.current?.querySelector<HTMLElement>('.es-flap');
      await animate(
        '.es-flap',
        { rotateX: 90 },
        { duration: t(0.34), ease: 'easeIn', delay: t(0.12) },
      );
      // Past vertical the flap is behind the letter, so the letter can rise in front of it.
      if (flap) flap.style.zIndex = '1';
      void animate('.es-flap', { rotateX: 180 }, { duration: t(0.34), ease: 'easeOut' });
      await animate(
        '.es-letter',
        { y: '-58%' },
        { duration: t(0.75), ease: EASE_OUT, delay: t(0.16) },
      );

      onReveal();
      await animate(
        scope.current!,
        { opacity: 0, filter: 'blur(4px)' },
        { duration: t(0.55), ease: 'easeOut' },
      );
      onDone();
    },
    [animate, scope, onReveal, onDone],
  );

  // A first visit waits for the tap (and opens on its own after a few seconds, so the invitation
  // shows within the 6 s budget). A returning guest gets the quick version straight away.
  useEffect(() => {
    if (plan === 'short') {
      const timer = setTimeout(() => void open(0.55), 250);
      return () => clearTimeout(timer);
    }
    if (plan === 'full') {
      const timer = setTimeout(() => void open(), 2600);
      return () => clearTimeout(timer);
    }
  }, [plan, open]);

  // Scrolling, Escape or the skip button go straight to the invitation.
  const skip = useCallback(() => {
    started.current = true;
    onReveal();
    onDone();
  }, [onReveal, onDone]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && skip();
    const onWheel = () => (started.current ? undefined : void open(0.6));
    window.addEventListener('keydown', onKey);
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', onWheel);
    };
  }, [skip, open]);

  return (
    <div
      ref={scope}
      className="es-stage"
      onClick={() => void open()}
      onTouchMove={() => void open(0.6)}
    >
      <div className="es-room-light" aria-hidden />
      <div className="es-room-vignette" aria-hidden />
      <button
        type="button"
        className="es-skip es-on-room"
        onClick={(e) => (e.stopPropagation(), skip())}
      >
        Skip
      </button>

      <div className="grid justify-items-center gap-10">
        <div className="es-envelope" data-dark={dark ? '' : undefined}>
          <div className="es-env-back" />
          <div className="es-letter" aria-hidden>
            <div className="grid justify-items-center gap-1">
              <span className="es-display es-foil-text text-3xl italic">{monogram}</span>
              <span className="es-script text-2xl">You’re invited</span>
            </div>
          </div>
          <svg className="es-pocket" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden>
            <path d="M0 0 L150 112 L0 200 Z" fill="var(--es-envelope-shade)" />
            <path d="M300 0 L150 112 L300 200 Z" fill="var(--es-envelope-shade)" />
            <path d="M0 200 L150 96 L300 200 Z" fill="var(--es-envelope)" />
            <path
              d="M0 200 L150 96 L300 200"
              fill="none"
              stroke="rgb(0 0 0 / 0.08)"
              strokeWidth="1"
            />
          </svg>
          <div className="es-flap" aria-hidden>
            <div className="es-flap-shadow" />
            <div className="es-flap-shape" />
            <div className="es-flap-inside" />
          </div>
          {addressedTo && <p className="es-address">{addressedTo}</p>}

          <button
            type="button"
            className="es-seal"
            aria-label="Break the seal and open the invitation"
            onClick={(e) => (e.stopPropagation(), void open())}
          >
            {FLECKS.map((_, i) => (
              <span key={i} className="es-fleck" style={{ opacity: 0 }} aria-hidden />
            ))}
            {(['left', 'right'] as const).map((side) => (
              <span key={side} className="es-seal-half" data-side={side} aria-hidden>
                <svg className="es-wax" viewBox="0 0 100 100">
                  <path
                    fill="currentColor"
                    d="M50 3c7 0 9 4 15 5s11-1 15 4 2 10 6 15 8 7 8 14-5 9-5 15 4 11 0 16-10 4-14 9-4 11-11 13-11-3-17-2-11 5-17 3-6-8-11-11-11-2-14-7 1-10-1-16-8-8-7-14 6-9 6-15-4-11 1-16 11-3 16-7 5-9 12-10 9 4 12 4z"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="31"
                    fill="none"
                    stroke="rgb(0 0 0 / 0.25)"
                    strokeWidth="3"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="29"
                    fill="none"
                    stroke="rgb(255 255 255 / 0.12)"
                    strokeWidth="1.5"
                  />
                </svg>
                <span className="es-monogram es-foil-text">{monogram}</span>
              </span>
            ))}
          </button>
        </div>
        <p className="es-hint" aria-hidden={phase !== 'waiting'}>
          Tap the seal to open
        </p>
      </div>
    </div>
  );
}
