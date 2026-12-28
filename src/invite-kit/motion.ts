import { useCallback, useState, useSyncExternalStore } from 'react';
import { useInvite } from './provider';

const REDUCE = '(prefers-reduced-motion: reduce)';
const noop = () => () => {};

function subscribe(onChange: () => void) {
  const query = window.matchMedia(REDUCE);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** The guest's "reduce motion" setting. False on the server: pair motion with CSS fallbacks. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(REDUCE).matches,
    () => false,
  );
}

/** False during the server render and hydration, true after. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

export type IntroPlan =
  /** Before hydration. Render the intro's first frame, hidden by `motion-reduce:` CSS. */
  | 'pending'
  /** First visit: the whole intro (6 s at most, always skippable). */
  | 'full'
  /** Returning guest: a short version, so changing an answer doesn't mean sitting through it. */
  | 'short'
  /** Reduced motion, or the host turned the intro off: go straight to the content. */
  | 'none';

const storageKey = (key: string) => `gatherhaus:intro:${key}`;
/** Read once per page load, so finishing the intro doesn't turn this visit into a "return". */
const seenAtLoad = new Map<string, boolean>();

function seenBefore(key: string): boolean {
  let seen = seenAtLoad.get(key);
  if (seen === undefined) {
    try {
      seen = localStorage.getItem(storageKey(key)) === '1';
    } catch {
      seen = false; // Private mode or blocked storage: treat as a first visit.
    }
    seenAtLoad.set(key, seen);
  }
  return seen;
}

/**
 * Whether to play the theme's opening. `enabled` is the theme's `intro` knob. Previews always
 * play the full intro and remember nothing.
 */
export function useIntro(enabled: boolean) {
  const view = useInvite();
  const reduced = useReducedMotion();
  const hydrated = useHydrated();
  const seen = useSyncExternalStore(
    noop,
    () => !view.isPreview && seenBefore(view.key),
    () => false,
  );
  const plan: IntroPlan = !enabled
    ? 'none'
    : !hydrated
      ? 'pending'
      : reduced
        ? 'none'
        : seen
          ? 'short'
          : 'full';
  const [finished, setFinished] = useState(false);

  /** Call when the intro has finished (or was skipped). */
  const finish = useCallback(() => {
    setFinished(true);
    if (view.isPreview) return;
    try {
      localStorage.setItem(storageKey(view.key), '1');
    } catch {
      // Not remembered; they get the full intro next time.
    }
  }, [view.isPreview, view.key]);

  return { plan, done: finished || plan === 'none', finish };
}
