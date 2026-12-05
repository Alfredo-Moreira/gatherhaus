# 0004. Themes are code and own the whole guest experience

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** Owner, with input from the primary host

## Context and problem statement

Customization is the point of gatherhaus: every gathering should feel different, and invites should be flashy and animated. How much does a theme control, and how is it made?

## Decision drivers

- Maximum creative range: an envelope reveal, a scroll story, a 3D snow globe and a confetti cannon should all be possible.
- Themes are made by describing them to a Claude skill (`/new-theme`), not by the host in a UI.
- Every theme must still meet the basics: RSVP works, the address stays private, it's accessible, it's fast on phones.
- The library grows over time, and effects should be reused, not rewritten.

## Considered options

1. **Code themes that own the full experience**, built on a shared headless invite-kit
2. Shared fixed flow (intro → details → RSVP → confirmation) with themed skins
3. Data-driven themes (JSON tokens + preset animations) editable in the UI

## Decision outcome

Chosen option: **code themes that own the full experience**. A theme is a folder under `src/themes/<slug>/` that renders the whole guest page and decides its structure, pacing and motion. To keep the risk under control:

- Themes get data only through `useInvite()` (a privacy-filtered `InviteView`) and write only through `useRsvp()`. See [theme-system.md](../../themes/theme-system.md).
- A **contract test suite** runs every registered theme through every required state (fresh, confirmed, edit, deadline passed, cancelled, over, open link, reduced motion), checking accessibility and bundle size.
- Events customize themes through typed **knobs** (a zod schema in the theme manifest) that generate the host's form.
- Reusable effects move into `src/invite-kit/fx/` as the library grows.
- Themes are created with the `/new-theme` skill: the host describes the idea, the owner runs the skill, and she reviews a preview link.

### Consequences

- **Good:** no ceiling on creativity, and each theme can have a signature moment.
- **Good:** themes are versioned in git, reviewable and testable like any other code.
- **Bad:** each theme is real engineering work. That's why the skill, `_template`, fixtures and `fx/` library exist.
- **Bad:** the UX can differ between themes. The contract tests and the "RSVP always within reach" rule limit how much.
- **Bad:** a theme change ships with a deploy, and editing a theme changes live invites that use it. Rule: themes used by upcoming published events change only in backward-compatible ways, or get forked as `<slug>-v2`.

## Pros and cons of the options

### Shared flow, themed skin

- Good, because themes are faster to make and the UX is consistent.
- Bad, because every invite has the same shape, which the host explicitly didn't want.

### Data-driven themes

- Good, because they can be edited without a deploy.
- Bad, because animation is limited to presets, the opposite of "flashy".

## More information

The contract is in [theme-system.md](../../themes/theme-system.md), the skill blueprint in [new-theme-skill.md](../../themes/new-theme-skill.md).
