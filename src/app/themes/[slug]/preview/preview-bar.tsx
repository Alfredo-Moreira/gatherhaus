'use client';

import { useEffect, useRef, useState } from 'react';

type Props = {
  slug: string;
  state: string;
  states: Array<{ name: string; label: string }>;
  knobs: Record<string, unknown>;
  themes: Array<{ slug: string; name: string; status: string }>;
  knobSpecs: Array<{ key: string; label: string; options: string[] }>;
};

function encodeKnobs(knobs: Record<string, unknown>): string {
  const bytes = new TextEncoder().encode(JSON.stringify(knobs));
  let binary = '';
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function href(
  slug: string,
  state: string,
  knobs?: Record<string, unknown>,
  extra?: Record<string, string>,
) {
  const params = new URLSearchParams({ state });
  if (knobs) params.set('knobs', encodeKnobs(knobs));
  for (const [key, value] of Object.entries(extra ?? {})) params.set(key, value);
  return `/themes/${slug}/preview?${params}`;
}

/**
 * Host chrome over a theme preview: switch theme, state and knob options. Plain links (full page
 * loads), so every switch starts the theme fresh and replays its intro.
 */
export function PreviewBar({ slug, state, states, knobs, themes, knobSpecs }: Props) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const current = themes.find((t) => t.slug === slug);
  const stateLabel = states.find((s) => s.name === state)?.label ?? state;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    const onPointer = (event: PointerEvent) => {
      if (!panel.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  const chip = (active: boolean) =>
    `inline-flex min-h-9 items-center rounded-full px-3.5 text-sm transition-colors ${
      active ? 'bg-lamp text-night font-medium' : 'bg-white/6 text-plaster hover:bg-white/12'
    }`;

  return (
    <div
      ref={panel}
      className="fixed inset-x-0 bottom-[max(12px,env(safe-area-inset-bottom))] z-[1000] flex justify-center px-3 font-sans"
    >
      <div className="w-full max-w-md">
        <div
          id="preview-panel"
          hidden={!open}
          className="mb-2 max-h-[70dvh] origin-bottom space-y-5 overflow-y-auto rounded-3xl bg-night/95 p-5 text-plaster shadow-2xl ring-1 ring-white/10 backdrop-blur"
        >
          <section className="space-y-2">
            <h2 className="text-sm text-mist">Theme</h2>
            <div className="flex flex-wrap gap-2">
              {themes.map((t) => (
                <a key={t.slug} href={href(t.slug, state)} className={chip(t.slug === slug)}>
                  {t.name}
                </a>
              ))}
            </div>
          </section>
          <section className="space-y-2">
            <h2 className="text-sm text-mist">Guest sees</h2>
            <div className="flex flex-wrap gap-2">
              {states.map((s) => (
                <a key={s.name} href={href(slug, s.name, knobs)} className={chip(s.name === state)}>
                  {s.label}
                </a>
              ))}
            </div>
          </section>
          {knobSpecs.map((spec) => (
            <section key={spec.key} className="space-y-2">
              <h2 className="text-sm text-mist">{spec.label}</h2>
              <div className="flex flex-wrap gap-2">
                {spec.options.map((option) => {
                  const value = option === 'on' ? true : option === 'off' ? false : option;
                  return (
                    <a
                      key={option}
                      href={href(slug, state, { ...knobs, [spec.key]: value })}
                      className={chip(knobs[spec.key] === value)}
                    >
                      {option.replace(/-/g, ' ')}
                    </a>
                  );
                })}
              </div>
            </section>
          ))}
          <div className="flex gap-2 border-t border-white/8 pt-4">
            <a href={href(slug, state, knobs)} className={chip(false)}>
              Replay
            </a>
            <a href={href(slug, state, knobs, { chrome: '0' })} className={chip(false)}>
              Hide this bar
            </a>
          </div>
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="preview-panel"
          onClick={() => setOpen((o) => !o)}
          className="pressable mx-auto flex min-h-11 max-w-full items-center gap-2.5 rounded-full bg-night/90 py-2 pr-4 pl-3 text-sm text-plaster shadow-xl ring-1 ring-white/12 backdrop-blur"
        >
          <span className="rounded-full bg-lamp/15 px-2 py-0.5 text-xs text-lamp">
            {current?.status === 'draft' ? 'Draft' : 'Preview'}
          </span>
          <span className="truncate">
            {current?.name}
            <span className="text-mist">, {stateLabel.toLowerCase()}</span>
          </span>
          <svg
            viewBox="0 0 16 16"
            className={`size-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
            aria-hidden
          >
            <path
              d="M4 10l4-4 4 4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
