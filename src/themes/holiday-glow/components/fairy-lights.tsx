'use client';

import { useEffect, useState } from 'react';

const COUNT = 17;
const DRAPES = 3;
const SAG = 26; // px at the middle of each drape
const COLORS = ['var(--hg-accent)', 'var(--hg-berry)', '#fff1d6', 'var(--hg-accent)', '#9fe0b4'];

/** Where bulb i hangs: x in %, y in px, following three drapes across the top. */
function position(i: number) {
  const t = (i + 0.5) / COUNT;
  const local = (t * DRAPES) % 1;
  return { x: t * 100, y: 6 + SAG * 4 * local * (1 - local) };
}

/**
 * A string of fairy lights across the top of the screen. `lit` says how many are on (they come on
 * one by one as the guest scrolls); `flare` makes every bulb flash brighter, for a yes.
 */
export function FairyLights({ lit, flare }: { lit: number; flare: number }) {
  const path = Array.from({ length: DRAPES }, (_, d) => {
    const x0 = (d / DRAPES) * 100;
    const x1 = ((d + 1) / DRAPES) * 100;
    return `M${x0} 4 Q${(x0 + x1) / 2} ${4 + SAG * 2} ${x1} 4`;
  }).join(' ');

  return (
    <div className="hg-lights" data-flare={flare ? '' : undefined} key={flare} aria-hidden>
      <svg className="hg-wire" viewBox="0 0 100 64" preserveAspectRatio="none">
        <path
          d={path}
          fill="none"
          stroke="#1c2640"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {Array.from({ length: COUNT }, (_, i) => {
        const { x, y } = position(i);
        return (
          <span
            key={i}
            className="hg-bulb"
            data-lit={i < lit ? '' : undefined}
            style={
              {
                left: `${x}%`,
                top: y,
                rotate: `${(i % 2 ? 1 : -1) * 8}deg`,
                '--bulb': COLORS[i % COLORS.length],
              } as React.CSSProperties
            }
          >
            <span className="hg-bulb-glass" />
          </span>
        );
      })}
    </div>
  );
}

/**
 * How many bulbs are on: `base` at the top of the page, all of them by the time the guest has
 * scrolled to the reply. Updates only when the count changes.
 */
export function useScrollLights(base: number, enabled: boolean): number {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, window.scrollY / (max * 0.8)) : 1);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [enabled]);
  return enabled ? Math.round(base + progress * (COUNT - base)) : 0;
}

export const BULB_COUNT = COUNT;
