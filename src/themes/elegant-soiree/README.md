# Elegant Soirée (`elegant-soiree`)

**Status:** draft v1, code only (2026-12-05). Brief: [starter-themes.md](../../../docs/themes/starter-themes.md#1-elegant-soirée-elegant-soiree).

## Concept

An envelope waits by candlelight, addressed to the household in script. The guest breaks the wax seal (their monogram), the flap lifts, the letter rises and dissolves into an engraved invitation on ivory paper, with a classic reply card: "Joyfully accepts / Hopes to attend / Regretfully declines".

- **Palette:** a dark warm room (`#120d0a`) with breathing candlelight; ivory paper (`#f8f3ea`); ink and wax follow the envelope knob; foil follows the foil knob and its highlight tracks the pointer or the phone's tilt.
- **Type:** Bodoni Moda (titles, numerals), EB Garamond (details), Pinyon Script (greeting, "See you there").
- **Motion:** slow and weighted. The opening is one `useAnimate` sequence (seal 0 ms → flap 260 → letter 760 → crossfade 1500 → done ≈2 s). A yes draws "See you there" by hand and showers gold dust.
- **Reduced motion:** no envelope; the invitation fades in; "See you there" is already written.
- **Knobs:** `envelopeColor` (ivory / sage / midnight / burgundy), `foil` (gold / silver / rose gold), `monogram`, `intro`.

## Differs from the brief

- The envelope opens by itself 2.6 s after the page is ready if nobody taps, so the invitation is visible within the 6 s budget.
- The letter crossfades into the invitation instead of unfolding (a real unfold needs paper art).
- No linen texture, bokeh or seal art yet: all procedural (SVG noise grain, CSS gradients).

## Assets and provenance

None yet. Music (solo piano or string quartet) and paper/seal art come with the `/new-theme` asset step.

## Changelog

- v1 (2026-12-05): code-only draft for review.
