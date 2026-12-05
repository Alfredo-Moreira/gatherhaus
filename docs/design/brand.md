# Brand: the house at dusk

**Status:** Accepted (2026-12-05). Applies to the host app only. Guest invites belong to their themes.

## Idea

Gatherings start at dusk, when the windows light up. In the host app **every event is a window lit in its theme's color**, and the app itself stays quiet around it so the events glow. The next gathering is the one big lit window on the home screen. That's the only bold element. Everything else is calm and disciplined.

Window states carry meaning:

| Light | Meaning |
| --- | --- |
| Full glow, light spilling onto the wall | Published and upcoming |
| Dim | Draft, or the gathering is over |
| Unlit outline | Cancelled |

## Color

Dark only (`color-scheme: dark`). Tokens live in `src/app/globals.css` and are exposed to Tailwind as `bg-dusk`, `text-mist`, and so on.

| Token | Hex | Role |
| --- | --- | --- |
| `night` | `#14132a` | Deepest background, window interiors |
| `dusk` | `#1d1b38` | Page glow at the top |
| `twilight` | `#28264a` | Raised surfaces (menus, avatar) |
| `plaster` | `#f2ede6` | Text |
| `mist` | `#a9a5c6` | Secondary text (AA on `dusk` and `night`) |
| `lamp` | `#ffc56e` | The house's own light: primary actions, focus ring |
| `coming` / `maybe` / `declined` / `waiting` | `#8fe3b0` / `#ffc56e` / `#f29a9a` / mist 32% | RSVP states |

Event windows glow in the theme's accent (`src/host-ui/theme-look.ts`, from the registry from M2), and an event's `accentColor` knob overrides it.

## Type

**Jost**, one family, through `next/font`. It's a Futura-lineage geometric, a nod to the "haus" in the name.
- Display numbers (headcounts) are light weight at 60–72 px, tight tracking, tabular figures.
- Titles are medium weight with tight tracking and `text-wrap: balance`.
- Body and secondary text are regular weight. Secondary text uses `mist`.
- Sentence case everywhere. No all-caps labels, no middle-dot meta strings, no monospace labels (except dev tools).

## Mark

`src/host-ui/arch-mark.tsx`: an arched window outline in `plaster` with one pane lit in `lamp`. The wordmark is "gatherhaus" in lowercase Jost Medium. The PWA icon (M1) uses the mark on `night`.

## Motion

Following the `emil-design-eng` and `frontend-design` skills:
- **One orchestrated moment:** on the home screen the hero window lights up (900 ms, strong ease-out), then the RSVP bar fills (700 ms, starting at 450 ms). Nothing else animates on load.
- **Press feedback:** `.pressable` scales to 0.97 over 160 ms.
- **Menus:** scale from their trigger (0.97 + opacity, 150 ms in, 100 ms out).
- **Hover:** colour changes only. Tailwind v4 already limits `hover:` to devices that can hover.
- **Reduced motion:** no light-up or fill, no press scale. Content appears immediately.

## Don'ts

- No cream background with serif display and clay accent. That was the placeholder, and it's the most common generated look.
- No identical card grids. Lists are rows with a mini window, not boxed cards.
- Don't put theme colors on host chrome. Only the windows carry theme light.
