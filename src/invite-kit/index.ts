// invite-kit: the headless primitives every theme builds on. docs/themes/theme-system.md#invite-kit-api
// Themes import from here (and from `@/invite-kit/fx/*`), never from src/server or src/host-ui.

export type { InviteRsvp, InviteView, RsvpInput, RsvpStatus } from './types';
export {
  InviteProvider,
  useGuestList,
  useInvite,
  useKnobs,
  useRsvp,
  useRsvpSaved,
  type UseRsvp,
} from './provider';
export { RsvpForm, type RsvpFormApi } from './rsvp-form';
export { TurnstileSlot } from './turnstile';
export { eventTime, useCountdown, type Countdown, type EventTime } from './time';
export { useHydrated, useIntro, useReducedMotion, type IntroPlan } from './motion';
export { defineTheme, knob, type KnobValues, type ThemeManifest } from './theme';
export { useCalendar, useEventTime, useMapLink } from './hooks';
