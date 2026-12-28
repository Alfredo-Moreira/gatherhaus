'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Knob, KnobValues } from './theme';
import type {
  InviteActions,
  InviteRsvp,
  InviteView,
  RsvpFieldErrors,
  RsvpInput,
  RsvpResult,
} from './types';

type RsvpController = {
  rsvp: InviteRsvp | null;
  editing: boolean;
  isSubmitting: boolean;
  error: string | null;
  fieldErrors: RsvpFieldErrors;
  /** Increments on every saved answer. Themes key their celebrations on it. */
  savedCount: number;
  submit: (input: RsvpInput) => Promise<boolean>;
  startEditing: () => void;
  cancelEditing: () => void;
};

type SavedListener = (rsvp: InviteRsvp) => void;

type InviteContextValue = {
  view: InviteView;
  rsvp: RsvpController;
  turnstile: readonly [string | null, (token: string | null) => void];
  onSaved: (listener: SavedListener) => () => void;
};

const InviteContext = createContext<InviteContextValue | null>(null);

function useInviteContext(): InviteContextValue {
  const value = useContext(InviteContext);
  if (!value) throw new Error('Invite hooks need an <InviteProvider>');
  return value;
}

/**
 * Holds the invite and the RSVP state for a theme. The page passes the Server Actions; previews
 * pass none, and answers are simulated locally (an open-link answer "joins" in place).
 */
export function InviteProvider({
  view: initialView,
  actions = {},
  initialEditing = false,
  children,
}: {
  view: InviteView;
  actions?: InviteActions;
  initialEditing?: boolean;
  children: ReactNode;
}) {
  const [view, setView] = useState(initialView);
  const [editing, setEditing] = useState(initialEditing);
  const [isSubmitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<RsvpFieldErrors>({});
  const [savedCount, setSavedCount] = useState(0);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const savedListeners = useRef(new Set<SavedListener>());
  const onSaved = useCallback((listener: SavedListener) => {
    savedListeners.current.add(listener);
    return () => void savedListeners.current.delete(listener);
  }, []);

  const beaconSent = useRef(false);
  useEffect(() => {
    // Opens are recorded after hydration, so link-preview crawlers never count as an open.
    if (beaconSent.current || !actions.beacon) return;
    beaconSent.current = true;
    actions.beacon().catch(() => {});
  }, [actions]);

  const submit = useCallback(
    async (input: RsvpInput): Promise<boolean> => {
      setSubmitting(true);
      setError(null);
      setFieldErrors({});
      try {
        const result: RsvpResult = actions.submit
          ? await actions.submit(input, turnstileToken)
          : await simulate(input);
        if (!result.ok) {
          setError(result.error);
          setFieldErrors(result.fieldErrors ?? {});
          return false;
        }
        if ('redirectTo' in result) {
          // Open link → the guest's new personal link. Replace, so Back doesn't reopen the form.
          window.location.replace(result.redirectTo);
          return true;
        }
        if (!actions.submit && view.mode === 'open') {
          setView((current) => ({
            ...current,
            mode: 'personal',
            justJoined: true,
            openLink: null,
            guest: { publicName: input.name, maxPartySize: current.openLink?.maxPartySize ?? 1 },
            rsvp: result.rsvp,
          }));
        } else {
          setView((current) => ({ ...current, rsvp: result.rsvp }));
        }
        setEditing(false);
        setSavedCount((count) => count + 1);
        savedListeners.current.forEach((listener) => listener(result.rsvp));
        return true;
      } catch {
        setError('That didn’t go through. Check your connection and try again.');
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [actions, turnstileToken, view.mode],
  );

  const value = useMemo<InviteContextValue>(
    () => ({
      view,
      rsvp: {
        rsvp: view.rsvp,
        editing,
        isSubmitting,
        error,
        fieldErrors,
        savedCount,
        submit,
        startEditing: () => setEditing(true),
        cancelEditing: () => {
          setEditing(false);
          setError(null);
          setFieldErrors({});
        },
      },
      turnstile: [turnstileToken, setTurnstileToken] as const,
      onSaved,
    }),
    [view, editing, isSubmitting, error, fieldErrors, savedCount, submit, turnstileToken, onSaved],
  );

  return <InviteContext.Provider value={value}>{children}</InviteContext.Provider>;
}

async function simulate(input: RsvpInput): Promise<RsvpResult> {
  await new Promise((resolve) => setTimeout(resolve, 650));
  const { status, partySize, dietary, note } = input;
  return { ok: true, rsvp: { status, partySize, dietary, note } };
}

/** The invite: event details, the guest, their answer and what they may see. */
export function useInvite(): InviteView {
  return useInviteContext().view;
}

/** The event's knob values, typed by the theme's manifest. Already validated and defaulted. */
export function useKnobs<K extends Record<string, Knob>>(): KnobValues<K> {
  return useInviteContext().view.event.knobs as KnobValues<K>;
}

export type UseRsvp = RsvpController & {
  /** The guest may answer (or change their answer) right now. */
  rsvpOpen: boolean;
  /** There's an answer and it can still be changed. */
  canEdit: boolean;
  /** Show the form: replies are open and there's no answer yet, or the guest is changing it. */
  showForm: boolean;
};

export function useRsvp(): UseRsvp {
  const { view, rsvp } = useInviteContext();
  return {
    ...rsvp,
    rsvpOpen: view.rsvpOpen,
    canEdit: view.rsvpOpen && rsvp.rsvp !== null,
    showForm: view.rsvpOpen && (rsvp.rsvp === null || rsvp.editing),
  };
}

/**
 * Runs `handler` each time the guest saves an answer, with that answer: the moment for a theme's
 * celebration (confetti for a yes, a warm note for a no). Not called for answers loaded with the page.
 */
export function useRsvpSaved(handler: (rsvp: InviteRsvp) => void): void {
  const { onSaved } = useInviteContext();
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });
  useEffect(() => onSaved((rsvp) => latest.current(rsvp)), [onSaved]);
}

/** For <TurnstileSlot>: hands the bot-check token to the open-link RSVP. */
export function useTurnstileToken() {
  return useInviteContext().turnstile;
}

/** Who's coming, or null when the event doesn't show it. */
export function useGuestList(): InviteView['guestList'] {
  return useInviteContext().view.guestList;
}
