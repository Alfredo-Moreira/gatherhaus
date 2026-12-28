# Holiday Glow (`holiday-glow`)

**Status:** draft v1, code only (2026-12-05). Brief: [starter-themes.md](../../../docs/themes/starter-themes.md#2-holiday-glow-holiday-glow).

## Concept

A snow globe with a little lit house inside, on a cranberry base with gold rims. Guests drag it to turn it and tap it (or shake the phone) to swirl the snow. Fairy lights strung across the top come on one by one as they scroll down through frosted-glass cards; a yes flares every bulb and stirs up the snow.

- **Palette:** midnight blue (`#0a1328` → `#13244a`), warm amber lights (the `accentColor` knob), cranberry, cream, frost.
- **Type:** Fraunces with its SOFT and WONK axes (display), Figtree (body).
- **3D:** React Three Fiber, loaded after the illustrated globe paints and only with WebGL, motion welcome and no data saver. The glass is a fresnel shader; the snow is a 650-point simulation in `useFrame`. The canvas stops rendering off screen.
- **Fallback:** the same composition as an SVG illustration (first paint, reduced motion, no WebGL).
- **Knobs:** `accentColor`, `snow` (none / gentle / blizzard, the page snow), `tagline`, `intro`.

## Differs from the brief

- The camera doesn't fly through the snow on scroll; the page scrolls over a fixed sky instead.
- The title sits under the globe rather than floating inside its glow.
- The house is built from primitives in code (no glTF).

## Budget

The theme chunk is about 6 KB gzipped; three.js and R3F (about 237 KB gzipped) load only for the 3D globe.

## Assets and provenance

None yet. Music (celesta and soft jazz piano waltz) and background art come with the asset step.

## Changelog

- v1 (2026-12-05): code-only draft for review.
