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
  { value: 'yes', label: 'Joyfully accepts' },
  { value: 'maybe', label: 'Hopes to attend' },
  { value: 'no', label: 'Regretfully declines' },
];

function partyLine(status: RsvpStatus, size: number): string {
  if (status === 'no') return 'Regretfully declining';
  const people = size === 1 ? 'one' : `${size}`;
  return status === 'yes' ? `Joyfully accepting, for ${people}` : `Hoping to attend, for ${people}`;
}

/** The reply: a classic response card, or the answer once it's in. */
export function ReplyCard({ justSaved }: { justSaved: boolean }) {
  const view = useInvite();
  const rsvp = useRsvp();
  const time = useEventTime();

  if (view.event.status === 'cancelled' || view.event.isOver) return null;

  if (rsvp.showForm) {
    return (
      <section aria-labelledby="es-reply-title" className="es-reply px-6 py-8 sm:px-10">
        <h2 id="es-reply-title" className="es-display text-center text-2xl italic">
          {time.deadline ? `Kindly reply by ${time.deadline}` : 'Kindly reply'}
        </h2>
        <RsvpForm>
          {(form) => (
            <form {...form.formProps} className="mt-6 space-y-7 text-left">
              {form.name && (
                <div>
                  <label htmlFor={form.name.inputProps.id} className="es-muted text-base italic">
                    Your name
                  </label>
                  <input {...form.name.inputProps} className="es-line-input" autoComplete="name" />
                  {form.name.error && (
                    <p id={form.name.errorId} className="mt-1 text-base text-[#9b2230]">
                      {form.name.error}
                    </p>
                  )}
                </div>
              )}

              <fieldset aria-describedby={form.errors.status ? 'es-status-error' : undefined}>
                <legend className="sr-only">Will you come?</legend>
                {CHOICES.map((choice) => (
                  <label key={choice.value} className="es-choice">
                    <input
                      type="radio"
                      name="status"
                      value={choice.value}
                      checked={form.status === choice.value}
                      onChange={() => form.setStatus(choice.value)}
                      className="sr-only"
                    />
                    <span className="es-choice-mark" aria-hidden />
                    <span className="es-display text-xl italic">{choice.label}</span>
                  </label>
                ))}
                {form.errors.status && (
                  <p id="es-status-error" className="mt-2 text-base text-[#9b2230]">
                    {form.errors.status}
                  </p>
                )}
              </fieldset>

              {form.status && form.status !== 'no' && form.max > 1 && (
                <div className="flex items-center justify-between gap-4">
                  <span id="es-party-label" className="es-muted italic">
                    Number attending
                  </span>
                  <div
                    className="flex items-center gap-4"
                    role="group"
                    aria-labelledby="es-party-label"
                  >
                    <button
                      type="button"
                      className="es-step"
                      aria-label="One fewer"
                      disabled={form.partySize <= form.min}
                      onClick={() => form.setPartySize(form.partySize - 1)}
                    >
                      <span aria-hidden>−</span>
                    </button>
                    <output
                      aria-live="polite"
                      className="es-display w-8 text-center text-3xl tabular-nums"
                    >
                      {form.partySize}
                    </output>
                    <button
                      type="button"
                      className="es-step"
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
                <div>
                  <label htmlFor={form.dietary.inputProps.id} className="es-muted text-base italic">
                    Allergies or dietary needs
                  </label>
                  <input {...form.dietary.inputProps} className="es-line-input" />
                  {form.dietary.error && (
                    <p id={form.dietary.errorId} className="mt-1 text-base text-[#9b2230]">
                      {form.dietary.error}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label htmlFor={form.note.inputProps.id} className="es-muted text-base italic">
                  A note for the hosts
                </label>
                <textarea
                  {...form.note.inputProps}
                  rows={2}
                  className="es-line-input resize-none"
                />
                {form.note.error && (
                  <p id={form.note.errorId} className="mt-1 text-base text-[#9b2230]">
                    {form.note.error}
                  </p>
                )}
              </div>

              <TurnstileSlot theme="light" />

              {form.formError && (
                <p role="alert" className="text-center text-base text-[#9b2230]">
                  {form.formError}
                </p>
              )}

              <div className="flex flex-col items-center gap-3 pt-1">
                <button type="submit" className="es-button" disabled={form.isSubmitting}>
                  {form.isSubmitting ? 'Sending…' : 'Send reply'}
                </button>
                {form.isEditing && (
                  <button type="button" onClick={form.cancel} className="es-link min-h-11 italic">
                    Keep my earlier reply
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
    // Replies closed with no answer on record.
    return (
      <section className="es-reply px-6 py-8 text-center sm:px-10">
        <h2 className="es-display text-2xl italic">Replies are closed</h2>
        <p className="es-muted mt-2">
          To let the hosts know you’re coming, get in touch with them directly.
        </p>
      </section>
    );
  }

  const heading =
    answer.status === 'yes'
      ? null
      : answer.status === 'maybe'
        ? 'We hope you can make it'
        : 'You’ll be missed';

  return (
    <section aria-live="polite" className="es-reply px-6 py-8 text-center sm:px-10">
      {answer.status === 'yes' ? (
        <>
          <h2 className="sr-only">See you there</h2>
          <svg
            key={justSaved ? 'drawn' : 'static'}
            className="es-draw mx-auto block h-24 w-full max-w-[22rem] overflow-visible"
            data-static={justSaved ? undefined : ''}
            viewBox="0 0 440 110"
            aria-hidden
          >
            <text
              x="220"
              y="78"
              textAnchor="middle"
              fontSize="76"
              fontFamily="var(--es-script), cursive"
            >
              See you there
            </text>
          </svg>
        </>
      ) : (
        <h2 className="es-script text-[2.6rem] leading-tight">{heading}</h2>
      )}
      <p className="es-display mt-3 text-xl italic">{partyLine(answer.status, answer.partySize)}</p>
      {(answer.dietary || answer.note) && (
        <dl className="es-muted mx-auto mt-3 max-w-sm space-y-1 text-base">
          {answer.dietary && (
            <div>
              <dt className="sr-only">Dietary needs</dt>
              <dd>{answer.dietary}</dd>
            </div>
          )}
          {answer.note && (
            <div>
              <dt className="sr-only">Your note</dt>
              <dd className="italic">“{answer.note}”</dd>
            </div>
          )}
        </dl>
      )}
      {answer.status === 'no' && <p className="es-muted mt-3">Thank you for letting us know.</p>}
      {rsvp.canEdit ? (
        <button type="button" onClick={rsvp.startEditing} className="es-link mt-5 min-h-11 italic">
          Change my reply
        </button>
      ) : (
        <p className="es-muted mt-4 text-base italic">
          Replies closed{time.deadline ? ` on ${time.deadline}` : ''}. To change yours, get in touch
          with the hosts.
        </p>
      )}
    </section>
  );
}
