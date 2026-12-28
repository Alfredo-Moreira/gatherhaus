'use client';

import {
  RsvpForm,
  TurnstileSlot,
  useEventTime,
  useInvite,
  useRsvp,
  type RsvpStatus,
} from '@/invite-kit';

const CHOICES: Array<{ value: RsvpStatus; label: string }> = [
  { value: 'yes', label: 'Count me in' },
  { value: 'maybe', label: 'Maybe' },
  { value: 'no', label: 'Can’t come' },
];

const HEADINGS: Record<RsvpStatus, { title: string; line: (n: number) => string }> = {
  yes: {
    title: 'See you by the fire',
    line: (n) => (n === 1 ? 'Coming, just you' : `Coming, ${n} of you`),
  },
  maybe: {
    title: 'Fingers crossed',
    line: (n) => `Maybe, ${n === 1 ? 'just you' : `${n} of you`}`,
  },
  no: { title: 'We’ll miss you', line: () => 'Not this time. Happy holidays!' },
};

export function Rsvp() {
  const view = useInvite();
  const rsvp = useRsvp();
  const time = useEventTime();
  const { event } = view;

  if (event.status === 'cancelled' || event.isOver) return null;

  if (rsvp.showForm) {
    return (
      <section aria-labelledby="hg-rsvp" className="hg-card space-y-6 px-5 py-7 sm:px-8">
        <div className="space-y-1 text-center">
          <h2 id="hg-rsvp" className="hg-display text-3xl">
            {rsvp.editing ? 'Change your answer' : 'Will you come?'}
          </h2>
          {time.deadline && <p className="hg-label">Let us know by {time.deadline}</p>}
        </div>
        <RsvpForm>
          {(form) => (
            <form {...form.formProps} className="space-y-6">
              {form.name && (
                <div className="space-y-2">
                  <label htmlFor={form.name.inputProps.id} className="hg-label block">
                    Your name
                  </label>
                  <input {...form.name.inputProps} className="hg-input" autoComplete="name" />
                  {form.name.error && (
                    <p id={form.name.errorId} className="hg-error text-sm">
                      {form.name.error}
                    </p>
                  )}
                </div>
              )}

              <fieldset>
                <legend className="sr-only">Can you come?</legend>
                <div className="grid grid-cols-3 gap-2">
                  {CHOICES.map((choice) => (
                    <label
                      key={choice.value}
                      className="hg-choice px-2 text-center text-[0.95rem] leading-tight"
                    >
                      <input
                        type="radio"
                        name="status"
                        value={choice.value}
                        checked={form.status === choice.value}
                        onChange={() => form.setStatus(choice.value)}
                        className="sr-only"
                      />
                      {choice.label}
                    </label>
                  ))}
                </div>
                {form.errors.status && (
                  <p className="hg-error mt-2 text-center text-sm">{form.errors.status}</p>
                )}
              </fieldset>

              {form.status && form.status !== 'no' && form.max > 1 && (
                <div className="flex items-center justify-between gap-4">
                  <span id="hg-party" className="hg-label">
                    How many of you?
                  </span>
                  <div className="flex items-center gap-3" role="group" aria-labelledby="hg-party">
                    <button
                      type="button"
                      className="hg-step"
                      aria-label="One fewer"
                      disabled={form.partySize <= form.min}
                      onClick={() => form.setPartySize(form.partySize - 1)}
                    >
                      <span aria-hidden>−</span>
                    </button>
                    <output
                      aria-live="polite"
                      className="hg-display w-9 text-center text-4xl tabular-nums"
                    >
                      {form.partySize}
                    </output>
                    <button
                      type="button"
                      className="hg-step"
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
                <div className="space-y-2">
                  <label htmlFor={form.dietary.inputProps.id} className="hg-label block">
                    Allergies or dietary needs
                  </label>
                  <input {...form.dietary.inputProps} className="hg-input" placeholder="Optional" />
                  {form.dietary.error && (
                    <p id={form.dietary.errorId} className="hg-error text-sm">
                      {form.dietary.error}
                    </p>
                  )}
                </div>
              )}
              <div className="space-y-2">
                <label htmlFor={form.note.inputProps.id} className="hg-label block">
                  A note for the hosts
                </label>
                <textarea
                  {...form.note.inputProps}
                  rows={2}
                  className="hg-input resize-none"
                  placeholder="Optional"
                />
                {form.note.error && (
                  <p id={form.note.errorId} className="hg-error text-sm">
                    {form.note.error}
                  </p>
                )}
              </div>

              <TurnstileSlot theme="dark" />
              {form.formError && (
                <p role="alert" className="hg-error text-center text-sm">
                  {form.formError}
                </p>
              )}
              <div className="flex flex-col items-center gap-2">
                <button
                  type="submit"
                  className="hg-button w-full sm:w-auto"
                  disabled={form.isSubmitting}
                >
                  {form.isSubmitting ? 'Sending…' : 'Send my answer'}
                </button>
                {form.isEditing && (
                  <button type="button" onClick={form.cancel} className="hg-link min-h-11">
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
      <section className="hg-card px-6 py-7 text-center">
        <h2 className="hg-display text-2xl">Replies are closed</h2>
        <p className="hg-label mt-2">Get in touch with the hosts if you’d still like to come.</p>
      </section>
    );
  }

  const heading = HEADINGS[answer.status];
  return (
    <section
      key={rsvp.savedCount}
      aria-live="polite"
      className="hg-card hg-confirm space-y-3 px-6 py-8 text-center"
    >
      <h2
        className={`hg-display text-[2.4rem] leading-tight ${answer.status === 'yes' ? 'hg-glow-text' : ''}`}
      >
        {heading.title}
      </h2>
      <p className="text-lg">{heading.line(answer.partySize)}</p>
      {(answer.dietary || answer.note) && (
        <div className="hg-label space-y-1">
          {answer.dietary && <p>Dietary: {answer.dietary}</p>}
          {answer.note && <p>“{answer.note}”</p>}
        </div>
      )}
      {rsvp.canEdit ? (
        <button type="button" onClick={rsvp.startEditing} className="hg-link min-h-11">
          Change my answer
        </button>
      ) : (
        <p className="hg-label">
          Replies closed{time.deadline ? ` on ${time.deadline}` : ''}. To change yours, get in touch
          with the hosts.
        </p>
      )}
    </section>
  );
}
