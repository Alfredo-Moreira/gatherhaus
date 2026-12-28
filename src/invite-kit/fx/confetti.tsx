'use client';

import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../motion';
import { startCanvasLoop } from './canvas-loop';

type Piece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  tilt: number;
  tiltSpeed: number;
  w: number;
  h: number;
  color: string;
  round: boolean;
};

export type ConfettiOrigin = 'corners' | 'top' | 'center';

const GRAVITY = 900; // px/s²
const DRAG = 1.6; // per second

function launch(
  origin: ConfettiOrigin,
  count: number,
  width: number,
  height: number,
  colors: string[],
): Piece[] {
  const pieces: Piece[] = [];
  for (let i = 0; i < count; i++) {
    let x: number;
    let y: number;
    let angle: number;
    let speed: number;
    if (origin === 'corners') {
      const left = i % 2 === 0;
      x = left ? -6 : width + 6;
      y = height + 6;
      // Aim up and inwards, ±18° around 62° from horizontal.
      angle = ((left ? -62 : -118) + (Math.random() - 0.5) * 36) * (Math.PI / 180);
      speed = height * (1.15 + Math.random() * 0.7);
    } else if (origin === 'top') {
      x = Math.random() * width;
      y = -10 - Math.random() * height * 0.3;
      angle = Math.PI / 2;
      speed = 40 + Math.random() * 120;
    } else {
      x = width / 2;
      y = height * 0.45;
      angle = Math.random() * Math.PI * 2;
      speed = 300 + Math.random() * 600;
    }
    const round = Math.random() < 0.25;
    pieces.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 14,
      tilt: Math.random() * Math.PI * 2,
      tiltSpeed: 4 + Math.random() * 8,
      w: round ? 7 : 6 + Math.random() * 6,
      h: round ? 7 : 10 + Math.random() * 8,
      color: colors[Math.floor(Math.random() * colors.length)]!,
      round,
    });
  }
  return pieces;
}

/**
 * A full-screen confetti layer. Each time `fireKey` changes to a new non-zero value it fires
 * `amount` pieces from `origin` (both bottom corners like a cannon, a rain from the top, or a pop
 * from the middle). Nothing fires with reduced motion: show a still alternative instead.
 */
export function Confetti({
  fireKey,
  amount = 160,
  origin = 'corners',
  colors = ['#ff4fa3', '#ffd23f', '#2f6bff', '#3ee0b0', '#ffffff'],
  zIndex = 50,
}: {
  fireKey: number;
  amount?: number;
  origin?: ConfettiOrigin;
  colors?: string[];
  zIndex?: number;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLCanvasElement>(null);
  const pieces = useRef<Piece[]>([]);
  const queued = useRef<Array<{ origin: ConfettiOrigin; amount: number; colors: string[] }>>([]);
  const stopLoop = useRef<(() => void) | null>(null);

  // Each new fireKey queues a burst and (re)starts the loop, which ends itself once every piece
  // has fallen off screen. Changing the other props alone doesn't fire.
  useEffect(() => {
    const canvas = ref.current;
    if (!fireKey || reduced || !canvas) return;
    queued.current.push({ origin, amount, colors });
    if (stopLoop.current) return;
    stopLoop.current = startCanvasLoop(canvas, {
      draw: ({ ctx, width, height, dt }) => {
        for (const burst of queued.current.splice(0)) {
          pieces.current.push(...launch(burst.origin, burst.amount, width, height, burst.colors));
        }
        const list = pieces.current;
        const drag = Math.exp(-DRAG * dt);
        for (let i = list.length - 1; i >= 0; i--) {
          const q = list[i]!;
          q.vx *= drag;
          q.vy = q.vy * drag + GRAVITY * dt * 0.45;
          q.x += q.vx * dt + Math.sin(q.tilt) * 18 * dt;
          q.y += q.vy * dt;
          q.angle += q.spin * dt;
          q.tilt += q.tiltSpeed * dt;
          if (q.y > height + 30) {
            list.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.translate(q.x, q.y);
          ctx.rotate(q.angle);
          // Fake 3D flutter: squash one axis with the tilt.
          ctx.scale(1, Math.cos(q.tilt));
          ctx.fillStyle = q.color;
          if (q.round) {
            ctx.beginPath();
            ctx.arc(0, 0, q.w / 2, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillRect(-q.w / 2, -q.h / 2, q.w, q.h);
          }
          ctx.restore();
        }
        if (list.length === 0) {
          stopLoop.current = null;
          return false;
        }
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fireKey, reduced]);
  useEffect(() => () => stopLoop.current?.(), []);

  // The canvas stays mounted after the first burst: transparent, and idle between bursts.
  if (!fireKey || reduced) return null;
  return (
    <canvas
      ref={ref}
      aria-hidden
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex,
      }}
    />
  );
}
