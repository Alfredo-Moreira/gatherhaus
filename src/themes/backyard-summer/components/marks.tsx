'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';

/** A hand-drawn underline that draws itself the first time it scrolls into view. */
export function Scribble({ className = '', delay = 0 }: { className?: string; delay?: number }) {
  const ref = useRef<SVGSVGElement>(null);
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setDrawn(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -15% 0px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <svg
      ref={ref}
      className={`bs-scribble ${className}`}
      data-drawn={drawn ? '' : undefined}
      style={{ '--delay': `${delay}ms` } as CSSProperties}
      viewBox="0 0 200 14"
      preserveAspectRatio="none"
      aria-hidden
    >
      <path pathLength={1} d="M3 9 C 36 3, 66 12, 100 7 S 160 3, 197 8" />
    </svg>
  );
}

/** The loop drawn around a chosen answer. */
export function CircleMark() {
  return (
    <svg viewBox="0 0 104 56" preserveAspectRatio="none" aria-hidden>
      <path
        pathLength={1}
        d="M14 33 C 8 12, 88 2, 98 24 C 104 44, 26 56, 9 38 C 3 30, 18 15, 46 11"
      />
    </svg>
  );
}

/** Dark ink or white, whichever reads on `hex`. */
export function inkOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  return luminance > 0.25 ? '#2a2016' : '#ffffff';
}
