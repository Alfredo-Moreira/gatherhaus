'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Particles } from '@/invite-kit/fx';

gsap.registerPlugin(ScrollTrigger, useGSAP);

// The backyard, fixed behind the page. Scrolling the invite moves the day along:
//   0      afternoon: high sun, blue sky
//   0.35   golden hour
//   0.65   sunset; the yard starts to darken
//   0.75+  dusk: the string lights flicker on one by one, fireflies come out
// Parallax: hills, trees and fence rise at different rates. Reduced motion: a still golden hour
// with the lights already on.

const BULBS = Array.from({ length: 13 }, (_, i) => {
  const t = (i + 0.5) / 13;
  return { x: 58 + t * 284, y: 446 + Math.sin(t * Math.PI) * 58 - t * 10 };
});
const PICKETS = Array.from({ length: 22 }, (_, i) => i * 19 - 6);

export function Scene({
  reduced,
  fireflies,
  allLit,
  bloom,
}: {
  reduced: boolean;
  fireflies: boolean;
  /** Keep the lights on whatever the scroll position (the guest said yes). */
  allLit: boolean;
  /** Increments for a fresh yes: every light blooms at once and the fireflies make a heart. */
  bloom: number;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [lights, setLights] = useState(reduced);

  useGSAP(
    () => {
      if (reduced) {
        gsap.set('[data-sky="golden"]', { opacity: 1 });
        gsap.set('.bs-sun', { top: '44%' });
        setLights(true);
        return;
      }
      const day = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          // The whole invite (the theme root), not <html>: html is viewport-tall (h-full) and the
          // page scrolls past it.
          trigger: root.current?.parentElement ?? document.body,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.8,
          onUpdate: (self) => setLights(self.progress > 0.74),
        },
      });
      day
        .to('[data-sky="golden"]', { opacity: 1, duration: 0.35 }, 0)
        .to('[data-sky="sunset"]', { opacity: 1, duration: 0.3 }, 0.35)
        .to('[data-sky="dusk"]', { opacity: 1, duration: 0.3 }, 0.65)
        .to('.bs-sun', { top: '78%', duration: 0.8, ease: 'power1.in' }, 0)
        .to('.bs-sun', { filter: 'hue-rotate(-25deg) saturate(1.4)', duration: 0.6 }, 0.2)
        .to('.bs-dusk', { opacity: 1, duration: 0.45 }, 0.5)
        .to('.bs-fireflies', { opacity: 1, duration: 0.2 }, 0.78)
        .to('[data-layer="hills"]', { y: '-3vh', duration: 1 }, 0)
        .to('[data-layer="trees"]', { y: '-7vh', duration: 1 }, 0)
        .to('[data-layer="fence"]', { y: '-11vh', duration: 1 }, 0);
    },
    { scope: root, dependencies: [reduced] },
  );

  // The heart: fireflies gather into it for a moment after a yes, while the lights bloom. Driven
  // by the `bloom` count changing, adjusted during render rather than in an effect.
  const [seenBloom, setSeenBloom] = useState(bloom);
  const [heart, setHeart] = useState(0);
  const [blooming, setBlooming] = useState(false);
  if (bloom !== seenBloom) {
    setSeenBloom(bloom);
    if (bloom && !reduced) {
      setHeart(bloom);
      setBlooming(true);
    }
  }
  useEffect(() => {
    if (!heart) return;
    const bloomTimer = setTimeout(() => setBlooming(false), 1900);
    const heartTimer = setTimeout(() => setHeart(0), 3200);
    return () => {
      clearTimeout(bloomTimer);
      clearTimeout(heartTimer);
    };
  }, [heart]);

  return (
    <div
      ref={root}
      className="bs-scene"
      data-lights={lights || allLit ? '' : undefined}
      data-bloom={blooming ? '' : undefined}
      aria-hidden
    >
      <div className="bs-sky" data-sky="afternoon" />
      <div className="bs-sky" data-sky="golden" />
      <div className="bs-sky" data-sky="sunset" />
      <div className="bs-sky" data-sky="dusk" />
      <div className="bs-sun" />

      <svg
        className="bs-layer"
        data-layer="hills"
        viewBox="0 0 400 800"
        preserveAspectRatio="xMidYMax slice"
      >
        <path d="M0 560 Q90 512 190 546 T400 522 V800 H0Z" fill="#86b96f" />
        <path d="M0 606 Q130 570 250 598 T400 588 V800 H0Z" fill="#6fa858" />
      </svg>
      <svg
        className="bs-layer"
        data-layer="trees"
        viewBox="0 0 400 800"
        preserveAspectRatio="xMidYMax slice"
      >
        <rect x="52" y="450" width="14" height="200" rx="4" fill="#5a3f2a" />
        <circle cx="40" cy="430" r="58" fill="#4f8f3f" />
        <circle cx="86" cy="452" r="44" fill="#5c9c49" />
        <circle cx="30" cy="474" r="40" fill="#467f37" />
        <rect x="336" y="430" width="14" height="220" rx="4" fill="#5a3f2a" />
        <circle cx="352" cy="402" r="64" fill="#4f8f3f" />
        <circle cx="312" cy="430" r="44" fill="#5c9c49" />
        <circle cx="380" cy="452" r="42" fill="#467f37" />
        <path d="M0 660 Q200 640 400 662 V800 H0Z" fill="#5f9a4b" />
      </svg>
      <svg
        className="bs-layer"
        data-layer="fence"
        viewBox="0 0 400 800"
        preserveAspectRatio="xMidYMax slice"
      >
        <rect x="0" y="672" width="400" height="7" fill="#e9d9bd" />
        <rect x="0" y="708" width="400" height="7" fill="#e9d9bd" />
        {PICKETS.map((x) => (
          <path
            key={x}
            d={`M${x} 736 V662 l6.5 -10 l6.5 10 V736 Z`}
            fill="#f5ead6"
            stroke="#d8c3a0"
            strokeWidth="0.8"
          />
        ))}
        <path d="M0 728 Q200 716 400 730 V800 H0Z" fill="#4e8a3e" />
      </svg>

      <div className="bs-dusk" />

      {fireflies && (
        <div className="bs-fireflies">
          <Particles kind="fireflies" density={9} burst={bloom} />
        </div>
      )}

      <svg
        className="bs-layer"
        data-layer="lights"
        viewBox="0 0 400 800"
        preserveAspectRatio="xMidYMax slice"
      >
        <defs>
          <radialGradient id="bs-glow">
            <stop offset="0" stopColor="#ffd98a" stopOpacity="0.85" />
            <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d="M58 446 Q200 560 342 436" fill="none" stroke="#2f2a26" strokeWidth="1.4" />
        {BULBS.map((bulb, i) => {
          const delay = { '--d': `${((i * 7) % 13) * 70}ms` } as CSSProperties;
          return (
            <g key={i}>
              <circle
                className="bs-bulb-glow"
                cx={bulb.x}
                cy={bulb.y + 6}
                r="16"
                fill="url(#bs-glow)"
                style={{ ...delay, transformOrigin: `${bulb.x}px ${bulb.y + 6}px` }}
              />
              <rect x={bulb.x - 1.2} y={bulb.y - 1} width="2.4" height="3" fill="#2f2a26" />
              <ellipse
                className="bs-bulb"
                cx={bulb.x}
                cy={bulb.y + 5}
                rx="3.2"
                ry="4.2"
                style={delay}
              />
            </g>
          );
        })}
      </svg>

      {heart > 0 && <FireflyHeart key={heart} />}
    </div>
  );
}

/** Fireflies drift in from all over and hold the shape of a heart, then scatter. */
function FireflyHeart() {
  const scope = useRef<HTMLDivElement>(null);
  const dots = Array.from({ length: 28 }, (_, i) => {
    const t = (i / 28) * Math.PI * 2;
    // The classic heart curve, scaled to ~38vmin.
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    return { x: x * 1.2, y: y * 1.2 };
  });
  useGSAP(
    () => {
      gsap.fromTo(
        '.bs-heart-dot',
        {
          x: () => gsap.utils.random(-45, 45) + 'vw',
          y: () => gsap.utils.random(-40, 40) + 'vh',
          opacity: 0,
        },
        {
          x: 0,
          y: 0,
          opacity: 1,
          duration: 1.1,
          ease: 'power3.out',
          stagger: { amount: 0.4, from: 'random' },
        },
      );
      gsap.to('.bs-heart-dot', {
        opacity: 0,
        scale: 0.4,
        duration: 0.8,
        delay: 2.2,
        stagger: { amount: 0.3, from: 'random' },
      });
    },
    { scope },
  );
  return (
    <div ref={scope} className="absolute top-[38%] left-1/2">
      {dots.map((dot, i) => (
        <span
          key={i}
          className="bs-heart-dot"
          style={{ left: `${dot.x * 0.75}vmin`, top: `${dot.y * 0.75}vmin` }}
        />
      ))}
    </div>
  );
}
