'use client';

import { useEffect, useRef } from 'react';
import { useInvite, useTurnstileToken } from './provider';

type TurnstileApi = {
  render: (
    element: HTMLElement,
    options: {
      sitekey: string;
      theme?: 'light' | 'dark' | 'auto';
      size?: 'normal' | 'flexible' | 'compact';
      callback: (token: string) => void;
      'expired-callback': () => void;
      'error-callback': () => void;
    },
  ) => string;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.async = true;
    script.onload = () =>
      window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile'));
    script.onerror = () => {
      loading = null;
      reject(new Error('turnstile'));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/**
 * Where the bot check goes on open links. Renders nothing on personal links. The theme places and
 * sizes the container; Cloudflare draws the widget inside it. Previews show a placeholder.
 */
export function TurnstileSlot({
  className,
  theme = 'auto',
}: {
  className?: string;
  theme?: 'light' | 'dark' | 'auto';
}) {
  const view = useInvite();
  const [, setToken] = useTurnstileToken();
  const ref = useRef<HTMLDivElement>(null);
  const siteKey = view.openLink?.turnstileSiteKey ?? null;
  const live = view.mode === 'open' && !view.isPreview && siteKey !== null;

  useEffect(() => {
    if (!live || !ref.current || !siteKey) return;
    let widget: string | null = null;
    let cancelled = false;
    const element = ref.current;
    loadTurnstile()
      .then((api) => {
        if (cancelled) return;
        widget = api.render(element, {
          sitekey: siteKey,
          theme,
          size: 'flexible',
          callback: (token) => setToken(token),
          'expired-callback': () => setToken(null),
          'error-callback': () => setToken(null),
        });
      })
      .catch(() => setToken(null));
    return () => {
      cancelled = true;
      if (widget) window.turnstile?.remove(widget);
    };
  }, [live, siteKey, theme, setToken]);

  if (view.mode !== 'open') return null;
  if (!live) {
    return (
      <div
        className={className}
        data-turnstile-placeholder=""
        style={{
          minHeight: 65,
          border: '1px dashed currentColor',
          borderRadius: 8,
          opacity: 0.5,
          display: 'grid',
          placeItems: 'center',
          fontSize: 13,
        }}
      >
        Bot check appears here
      </div>
    );
  }
  return <div ref={ref} className={className} style={{ minHeight: 65 }} />;
}
