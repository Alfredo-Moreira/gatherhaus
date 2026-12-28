'use client';

import {
  RsvpForm,
  TurnstileSlot,
  useEventTime,
  useInvite,
  useRsvp,
  type RsvpStatus,
} from '@/invite-kit';
import { CircleMark, Scribble } from './marks';

const CHOICES: Array<{ value: RsvpStatus; label: string }> = [
  { value: 'yes', label: 'We’ll be there' },
  { value: 'maybe', label: 'Maybe' },
  { value: 'no', label: 'Can’t make it' },
];

export function Rsvp() {
  const view = useInvite();
  const rsvp = useRsvp();
  const time = useEventTime();
  const { event } = view;
  if (event.status === 'cancelled' || event.isOver) return null;

  if (rsvp.showForm) {
    return (
      <section aria-labelledby="bs-rsvp" className="bs-card space-y-5" style={{ rotate: '0.6deg' }}>
        <div>
          <h2 id="bs-rsvp" className="bs-display text-[2rem] leading-tight">
            {rsvp.editing ? 'Change of plans?' : 'Can you make it?'}
          </h2>
          <Scribble className="mt-1 h-3 w-40" />
          {time.deadline && <p className="bs-hand mt-2 text-xl">let us know by {time.deadline}</p>}
        </div>
        <RsvpForm>
          {(form) => (
            <form {...form.formProps} className="space-y-5">
              {form.name && (
                <div className="space-y-1.5">
                  <label htmlFor={form.name.inputProps.id} className="block font-semibold">
                    Your name
                  </label>
                  <input {...form.name.inputProps} className="bs-input" autoComplete="name" />
                  {form.name.error && (
                    <p id={form.name.errorId} className="bs-error text-sm">
                      {form.name.error}
                    </p>
                  )}
                </div>
              )}
              <fieldset>
                <legend className="sr-only">Can you make it?</legend>
                <div className="grid grid-cols-3 gap-2">
                  {CHOICES.map((choice) => (
                    <label key={choice.value} className="bs-choice">
                      <input
                        type="radio"
                        name="status"
                        value={choice.value}
                        checked={form.status === choice.value}
                        onChange={() => form.setStatus(choice.value)}
                        className="sr-only"
                      />
                      <CircleMark />
                      <span className="relative">{choice.label}</span>
                    </label>
                  ))}
                </div>
                {form.errors.status && (
                  <p className="bs-error mt-2 text-sm">{form.errors.status}</p>
                )}
              </fieldset>

              {form.status && form.status !== 'no' && form.max > 1 && (
                <div className="flex items-center justify-between gap-3">
                  <span id="bs-party" className="font-semibold">
                    How many of you?
                  </span>
                  <div className="flex items-center gap-3" role="group" aria-labelledby="bs-party">
                    <button
                      type="button"
                      className="bs-step"
                      aria-label="One fewer"
                      disabled={form.partySize <= form.min}
                      onClick={() => form.setPartySize(form.partySize - 1)}
                    >
                      <span aria-hidden>−</span>
                    </button>
                    <output
                      aria-live="polite"
                      className="bs-display w-9 text-center text-3xl tabular-nums"
                    >
                      {form.partySize}
                    </output>
                    <button
                      type="button"
                      className="bs-step"
                      aria-label="One more"
                      disabled={form.partySize >= form.max}
                      onClick={() => form.setPartySize(form.partySize + 1)}
                    >
                      <span aria-hidden>+</span>
                    </button>
                  </div>
                </div>
              )}
              {form.status && form.status !== 'no' && (
                <div className="space-y-1.5">
                  <label htmlFor={form.dietary.inputProps.id} className="block font-semibold">
                    Anything off the grill for you?
                  </label>
                  <input
                    {...form.dietary.inputProps}
                    className="bs-input"
                    placeholder="Allergies, vegetarian… (optional)"
                  />
                  {form.dietary.error && (
                    <p id={form.dietary.errorId} className="bs-error text-sm">
                      {form.dietary.error}
                    </p>
                  )}
                </div>
              )}
              <div className="space-y-1.5">
                <label htmlFor={form.note.inputProps.id} className="block font-semibold">
                  A note for the hosts
                </label>
                <textarea
                  {...form.note.inputProps}
                  rows={2}
                  className="bs-input resize-none"
                  placeholder="Optional"
                />
                {form.note.error && (
                  <p id={form.note.errorId} className="bs-error text-sm">
                    {form.note.error}
                  </p>
                )}
              </div>
              <TurnstileSlot theme="light" />
              {form.formError && (
                <p role="alert" className="bs-error">
                  {form.formError}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  className="bs-button w-full sm:w-auto"
                  disabled={form.isSubmitting}
                >
                  {form.isSubmitting ? 'Sending…' : 'Send my answer'}
                </button>
                {form.isEditing && (
                  <button type="button" onClick={form.cancel} className="bs-link min-h-11">
                    Keep my earlier answer
                  </button>
                )}
              </div>
            </form>
          )}
        </RsvpForm>
      </section>
    );
  }

  const answer = rsvp.rsvp;
  if (!answer) {
    return (
      <section className="bs-card">
        <h2 className="bs-display text-2xl">Replies are closed</h2>
        <p className="mt-2">Text the hosts if you’d still like to come.</p>
      </section>
    );
  }
  const headline =
    answer.status === 'yes'
      ? 'See you in the yard!'
      : answer.status === 'maybe'
        ? 'Hope you can swing by'
        : 'Next time, then';
  const line =
    answer.status === 'no'
      ? 'Thanks for letting us know.'
      : `${answer.status === 'yes' ? 'Coming' : 'Maybe coming'}: ${answer.partySize === 1 ? 'just you' : `${answer.partySize} of you`}`;
  return (
    <section
      key={rsvp.savedCount}
      aria-live="polite"
      className="bs-card bs-rise"
      style={{ rotate: '-0.8deg' }}
    >
      <h2 className="bs-display text-[2rem] leading-tight">{headline}</h2>
      <Scribble className="mt-1 h-3 w-48" />
      <p className="mt-3 text-lg font-semibold">{line}</p>
      {answer.dietary && <p className="bs-hand mt-1 text-xl">food note: {answer.dietary}</p>}
      {answer.note && <p className="bs-hand mt-1 text-xl">“{answer.note}”</p>}
      {rsvp.canEdit ? (
        <button type="button" onClick={rsvp.startEditing} className="bs-link mt-3 min-h-11">
          Change my answer
        </button>
      ) : (
        <p className="mt-3">
          Replies closed{time.deadline ? ` on ${time.deadline}` : ''}. To change yours, text the
          hosts.
        </p>
      )}
    </section>
  );
}
