import type { CSSProperties, ReactNode } from 'react';

/**
 * Every event is a window lit in its theme's color (docs/design/brand.md). `full` for a
 * published upcoming event, `dim` for drafts and past events, `off` for cancelled ones.
 */
export type WindowLight = 'full' | 'dim' | 'off';

const glow = (strength: number) =>
  `radial-gradient(110% 85% at 50% 34%, color-mix(in oklab, var(--glow) ${Math.round(
    55 * strength,
  )}%, white) 0%, color-mix(in oklab, var(--glow) ${Math.round(100 * strength)}%, var(--night)) 24%, color-mix(in oklab, var(--glow) ${Math.round(
    42 * strength,
  )}%, var(--night)) 55%, var(--night) 90%)`;

/** The hero: the next gathering as a tall arched window, lighting up on load. */
export function HeroWindow({ accent, children }: { accent: string; children: ReactNode }) {
  return (
    <div className="relative isolate" style={{ '--glow': accent } as CSSProperties}>
      {/* The window throws its light onto the wall around it. */}
      <div
        aria-hidden
        className="animate-light-up absolute -inset-10 -z-10 rounded-full opacity-40 blur-3xl"
        style={{ background: 'radial-gradient(closest-side, var(--glow), transparent)' }}
      />
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-t-full rounded-b-[2rem] bg-night ring-1 ring-white/12 ring-inset">
        <div
          aria-hidden
          className="animate-light-up absolute inset-0"
          style={{ background: glow(1) }}
        />
        {/* Mullions */}
        <div
          aria-hidden
          className="absolute top-0 bottom-[42%] left-1/2 w-[3px] -translate-x-1/2 bg-night/55"
        />
        <div aria-hidden className="absolute inset-x-0 top-[33%] h-[3px] bg-night/55" />
        {/* Sill shade, so the title reads over any glow */}
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-[46%] bg-gradient-to-t from-night/95 via-night/55 to-transparent"
        />
        <div className="relative flex h-full flex-col justify-end p-6 sm:p-7">{children}</div>
      </div>
    </div>
  );
}

/** A small window for lists. */
export function MiniWindow({
  accent,
  light,
  className = 'h-14 w-11',
}: {
  accent: string;
  light: WindowLight;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={`relative shrink-0 overflow-hidden rounded-t-full rounded-b-md bg-night ring-1 ring-white/12 ring-inset ${className}`}
      style={
        {
          '--glow': accent,
          background: light === 'off' ? undefined : glow(light === 'full' ? 1 : 0.45),
          boxShadow:
            light === 'full'
              ? '0 8px 24px -10px color-mix(in oklab, var(--glow) 70%, transparent)'
              : undefined,
        } as CSSProperties
      }
    >
      <div className="absolute top-0 bottom-[45%] left-1/2 w-[2px] -translate-x-1/2 bg-night/50" />
      <div className="absolute inset-x-0 top-[38%] h-[2px] bg-night/50" />
    </div>
  );
}
