'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { useReducedMotion } from '../motion';
import { useCanvasLoop } from './canvas-loop';

export type ParticleKind = 'snow' | 'fireflies' | 'dust' | 'embers';

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  color: string;
};

const DEFAULT_COLORS: Record<ParticleKind, string[]> = {
  snow: ['#ffffff'],
  fireflies: ['#f6ff9e', '#ffe680'],
  dust: ['#f3d48a', '#fff1c4', '#d8b25a'],
  embers: ['#ffb36b', '#ff8a4c'],
};

/** A soft round sprite per color, drawn once and stamped with drawImage. */
function sprite(color: string, glow: boolean): HTMLCanvasElement {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, color);
  gradient.addColorStop(glow ? 0.18 : 0.45, color);
  gradient.addColorStop(1, 'transparent');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

function spawn(
  kind: ParticleKind,
  width: number,
  height: number,
  colors: string[],
  anywhere: boolean,
): Particle {
  const color = colors[Math.floor(Math.random() * colors.length)]!;
  const y = anywhere ? Math.random() * height : kind === 'embers' ? height + 10 : -10;
  switch (kind) {
    case 'snow':
      return {
        x: Math.random() * width,
        y,
        vx: 0,
        vy: 18 + Math.random() * 30,
        size: 1.5 + Math.random() * 3,
        alpha: 0.45 + Math.random() * 0.5,
        phase: Math.random() * 6.28,
        color,
      };
    case 'fireflies':
      return {
        x: Math.random() * width,
        y: anywhere ? y : height * (0.3 + Math.random() * 0.7),
        vx: (Math.random() - 0.5) * 12,
        vy: (Math.random() - 0.5) * 12,
        size: 2 + Math.random() * 2.5,
        alpha: 0,
        phase: Math.random() * 6.28,
        color,
      };
    case 'dust':
      return {
        x: Math.random() * width,
        y,
        vx: 0,
        vy: 10 + Math.random() * 16,
        size: 0.8 + Math.random() * 1.8,
        alpha: 0.6 + Math.random() * 0.4,
        phase: Math.random() * 6.28,
        color,
      };
    case 'embers':
      return {
        x: Math.random() * width,
        y,
        vx: 0,
        vy: -(14 + Math.random() * 20),
        size: 1 + Math.random() * 2,
        alpha: 0.5 + Math.random() * 0.5,
        phase: Math.random() * 6.28,
        color,
      };
  }
}

/**
 * Ambient particles on a canvas that fills its positioned parent: snow, fireflies, gold dust or
 * embers. `density` is particles per 100,000 px². Bump `burst` to stir them up (a swirl of snow,
 * a shower of dust). Pauses off screen and in hidden tabs; draws nothing with reduced motion.
 */
export function Particles({
  kind,
  density = 12,
  colors,
  burst = 0,
  className,
  style,
}: {
  kind: ParticleKind;
  density?: number;
  colors?: string[];
  burst?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLCanvasElement>(null);
  const state = useRef({
    particles: [] as Particle[],
    sprites: new Map<string, HTMLCanvasElement>(),
    energy: 0,
  });
  const palette = colors ?? DEFAULT_COLORS[kind];
  const settings = useRef({ kind, density, palette });
  useEffect(() => {
    settings.current = { kind, density, palette };
  });

  useEffect(() => {
    if (burst > 0) state.current.energy = 1;
  }, [burst]);

  useCanvasLoop(ref, {
    active: !reduced && density > 0,
    onResize: (width, height) => {
      const { kind: k, density: d, palette: p } = settings.current;
      const count = Math.round(((width * height) / 100_000) * d);
      const list = state.current.particles;
      while (list.length < count) list.push(spawn(k, width, height, p, true));
      list.length = count;
    },
    draw: ({ ctx, width, height, dt, time }) => {
      const { kind: k, palette: p } = settings.current;
      const s = state.current;
      const glow = k === 'fireflies' || k === 'dust';
      s.energy = Math.max(0, s.energy - dt * 0.55);
      const e = s.energy * s.energy;
      ctx.globalCompositeOperation = glow ? 'lighter' : 'source-over';

      for (let i = 0; i < s.particles.length; i++) {
        const q = s.particles[i]!;
        q.phase += dt;
        if (k === 'snow') {
          // Swirl: a burst lifts the flakes and spins them around the middle.
          const swirlX = (q.y / height - 0.5) * 220 * e;
          q.x += (Math.sin(q.phase * 0.9) * 14 + swirlX) * dt;
          q.y += (q.vy - 140 * e) * dt;
        } else if (k === 'fireflies') {
          q.vx += (Math.sin(time * 0.7 + q.phase * 3) * 10 - q.vx * 0.5) * dt;
          q.vy += (Math.cos(time * 0.5 + q.phase * 2) * 10 - q.vy * 0.5) * dt;
          q.x += q.vx * dt * (1 + 4 * e);
          q.y += q.vy * dt * (1 + 4 * e);
          q.alpha = 0.25 + 0.75 * Math.max(0, Math.sin(q.phase * 1.3));
        } else if (k === 'dust') {
          q.x += Math.sin(q.phase * 1.4) * 8 * dt;
          q.y += q.vy * (1 + 2 * e) * dt;
        } else {
          q.x += Math.sin(q.phase) * 10 * dt;
          q.y += q.vy * dt;
        }

        const out = q.y > height + 12 || q.y < -14 || q.x < -14 || q.x > width + 14;
        if (out) {
          if (k === 'fireflies') {
            q.x = (q.x + width) % width;
            q.y = (q.y + height) % height;
          } else {
            s.particles[i] = spawn(k, width, height, p, false);
            continue;
          }
        }

        let img = s.sprites.get(q.color);
        if (!img) {
          img = sprite(q.color, glow);
          s.sprites.set(q.color, img);
        }
        const twinkle = k === 'dust' ? 0.55 + 0.45 * Math.sin(q.phase * 5) : 1;
        const size = q.size * (glow ? 6 : 2.4);
        ctx.globalAlpha = Math.min(1, q.alpha * twinkle);
        ctx.drawImage(img, q.x - size / 2, q.y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
    },
  });

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={className}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        ...style,
      }}
    />
  );
}
