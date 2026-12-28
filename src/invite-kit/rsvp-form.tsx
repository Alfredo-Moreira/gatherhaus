'use client';

import { useId, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { useInvite, useRsvp } from './provider';
import { fieldErrors, RSVP_LIMITS, rsvpInputSchema } from './rsvp-schema';
import type { RsvpFieldErrors, RsvpStatus } from './types';

type TextField = {
  /** Spread onto the <input> or <textarea>. Use `inputProps.id` for the label's htmlFor. */
  inputProps: {
    id: string;
    name: string;
    value: string;
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
    maxLength: number;
    'aria-invalid': boolean;
    'aria-describedby': string | undefined;
  };
  /** Error message for this field, if any. Render it with id={errorId}. */
  error: string | undefined;
  errorId: string;
};

export type RsvpFormApi = {
  formProps: { onSubmit: (event: FormEvent<HTMLFormElement>) => void; noValidate: true };
  status: RsvpStatus | null;
  setStatus: (status: RsvpStatus) => void;
  partySize: number;
  setPartySize: (size: number) => void;
  /** Party size bounds for this invite (or the open link's cap). */
  min: number;
  max: number;
  dietary: TextField;
  note: TextField;
  /** Open links only: the guest's name. Null on personal links. */
  name: TextField | null;
  errors: RsvpFieldErrors;
  /** A form-level problem (network, closed replies, failed bot check). */
  formError: string | null;
  isSubmitting: boolean;
  /** Changing an existing answer: offer a way back without saving. */
  isEditing: boolean;
  cancel: () => void;
};

/**
 * Headless RSVP form: state, bounds, validation and submit. The theme renders every pixel.
 *
 *   <RsvpForm>{(form) => <form {...form.formProps}>…</form>}</RsvpForm>
 */
export function RsvpForm({ children }: { children: (form: RsvpFormApi) => ReactNode }) {
  const view = useInvite();
  const rsvp = useRsvp();
  const id = useId();
  const max = view.guest?.maxPartySize ?? view.openLink?.maxPartySize ?? 1;
  const needsName = view.mode === 'open';

  const [status, setStatusState] = useState<RsvpStatus | null>(rsvp.rsvp?.status ?? null);
  const [partySize, setPartySizeState] = useState(
    rsvp.rsvp && rsvp.rsvp.partySize > 0 ? rsvp.rsvp.partySize : max,
  );
  const [values, setValues] = useState({
    dietary: rsvp.rsvp?.dietary ?? '',
    note: rsvp.rsvp?.note ?? '',
    name: '',
  });
  const [localErrors, setLocalErrors] = useState<RsvpFieldErrors>({});
  const errors = { ...rsvp.fieldErrors, ...localErrors };

  const clearError = (key: keyof RsvpFieldErrors) =>
    setLocalErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });

  const field = (key: 'dietary' | 'note' | 'name'): TextField => {
    const errorId = `${id}-${key}-error`;
    return {
      inputProps: {
        id: `${id}-${key}`,
        name: key,
        value: values[key],
        onChange: (event) => {
          const value = event.target.value;
          setValues((current) => ({ ...current, [key]: value }));
          clearError(key);
        },
        maxLength: RSVP_LIMITS[key],
        'aria-invalid': Boolean(errors[key]),
        'aria-describedby': errors[key] ? errorId : undefined,
      },
      error: errors[key],
      errorId,
    };
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (rsvp.isSubmitting) return;
    const parsed = rsvpInputSchema({ maxPartySize: max, needsName }).safeParse({
      status: status ?? undefined,
      partySize: status === 'no' ? 0 : partySize,
      ...values,
    });
    if (!parsed.success) {
      setLocalErrors(fieldErrors(parsed.error));
      return;
    }
    setLocalErrors({});
    void rsvp.submit(parsed.data);
  };

  return children({
    formProps: { onSubmit, noValidate: true },
    status,
    setStatus: (next) => {
      setStatusState(next);
      clearError('status');
      if (next !== 'no' && partySize < 1) setPartySizeState(max);
    },
    partySize,
    setPartySize: (size) => {
      setPartySizeState(Math.min(max, Math.max(1, Math.round(size))));
      clearError('partySize');
    },
    min: 1,
    max,
    dietary: field('dietary'),
    note: field('note'),
    name: needsName ? field('name') : null,
    errors,
    formError: rsvp.error,
    isSubmitting: rsvp.isSubmitting,
    isEditing: rsvp.editing && rsvp.rsvp !== null,
    cancel: rsvp.cancelEditing,
  });
}
