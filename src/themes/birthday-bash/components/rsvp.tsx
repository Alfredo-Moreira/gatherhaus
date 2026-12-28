'use client';

import { motion } from 'motion/react';
import type { CSSProperties } from 'react';
import {
  RsvpForm,
  TurnstileSlot,
  useEventTime,
  useInvite,
  useRsvp,
  type RsvpStatus,
} from '@/invite-kit';

const CHOICES: Array<{ value: RsvpStatus; label: string; tone: string; on: string }> = [
  { value: 'yes', label: 'I’m in!', tone: 'var(--bb-a)', on: 'var(--bb-on-a)' },
  { value: 'maybe', label: 'Maybe', tone: 'var(--bb-b)', on: 'var(--bb-on-b)' },
  { value: 'no', label: 'Can’t', tone: 'var(--bb-c)', on: 'var(--bb-on-c)' },
];

/** A scatter of confetti that doesn't move: the reduced-motion celebration. */
function StillConfetti() {
  const bits = Array.from({ length: 26 }, (_, i) => ({
    x: (i * 37) % 100,
    y: (i * 53) % 100,
    r: (i * 47) % 180,
    tone: ['var(--bb-a)', 'var(--bb-b)', 'var(--bb-c)'][i % 3],
  }));
  return (
    <svg
      className="bb-confetti-still motion-safe:hidden"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden
    >
      {bits.map((b, i) => (
        <rect
          key={i}
          x={b.x}
          y={b.y}
          width="2.2"
          height="4.4"
          fill={b.tone}
          transform={`rotate(${b.r} ${b.x} ${b.y})`}
        />
      ))}
    </svg>
  );
}

export function Rsvp() {
  const view = useInvite();
  const rsvp = useRsvp();
  const time = useEventTime();
  const { event } = view;
  if (event.status === 'cancelled' || event.isOver) return null;

  if (rsvp.showForm) {
    return (
      <section
        aria-labelledby="bb-rsvp"
        className="bb-sticker space-y-5"
        data-tone="paper"
        style={{ rotate: '-1deg' }}
      >
        <div>
          <h2 id="bb-rsvp" className="bb-display text-[2.4rem] leading-none">
            {rsvp.editing ? 'Changed your mind?' : 'Are you in?'}
          </h2>
          {time.deadline && (
            <p className="mt-2 font-medium opacity-80">Tell us by {time.deadline}</p>
          )}
        </div>
        <RsvpForm>
          {(form) => (
            <form {...form.formProps} className="space-y-5">
              {form.name && (
                <div className="space-y-1.5">
                  <label htmlFor={form.name.inputProps.id} className="block font-semibold">
                    Your name
                  </label>
                  <input {...form.name.inputProps} className="bb-input" autoComplete="name" />
                  {form.name.error && (
                    <p id={form.name.errorId} className="bb-error text-sm">
                      {form.name.error}
                    </p>
                  )}
                </div>
              )}
              <fieldset>
                <legend className="sr-only">Are you coming?</legend>
                <div className="grid grid-cols-3 gap-2.5">
                  {CHOICES.map((choice) => (
                    <label
                      key={choice.value}
                      className="bb-choice"
                      style={
                        {
                          '--bb-choice': choice.tone,
                          '--bb-choice-ink': choice.on,
                        } as CSSProperties
                      }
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
                  <p className="bb-error mt-2 text-sm">{form.errors.status}</p>
                )}
              </fieldset>

              {form.status && form.status !== 'no' && form.max > 1 && (
                <div className="flex items-center justify-between gap-3">
                  <span id="bb-party" className="font-semibold">
                    How many of you?
                  </span>
                  <div className="flex items-center gap-3" role="group" aria-labelledby="bb-party">
                    <button
                      type="button"
                      className="bb-step"
                      aria-label="One fewer"
                      disabled={form.partySize <= form.min}
                      onClick={() => form.setPartySize(form.partySize - 1)}
                    >
                      <span aria-hidden>−</span>
                    </button>
                    <output
                      aria-live="polite"
                      className="bb-display w-10 text-center text-[2.6rem] leading-none tabular-nums"
                    >
                      {form.partySize}
                    </output>
                    <button
                      type="button"
                      className="bb-step"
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
                    Anything you can’t eat?
                  </label>
                  <input {...form.dietary.inputProps} className="bb-input" placeholder="Optional" />
                  {form.dietary.error && (
                    <p id={form.dietary.errorId} className="bb-error text-sm">
                      {form.dietary.error}
                    </p>
                  )}
                </div>
              )}
              <div className="space-y-1.5">
                <label htmlFor={form.note.inputProps.id} className="block font-semibold">
                  A note for the party
                </label>
                <textarea
                  {...form.note.inputProps}
                  rows={2}
                  className="bb-input resize-none"
                  placeholder="Optional"
                />
                {form.note.error && (
                  <p id={form.note.errorId} className="bb-error text-sm">
                    {form.note.error}
                  </p>
                )}
              </div>
              <TurnstileSlot theme="auto" />
              {form.formError && (
                <p role="alert" className="bb-error">
                  {form.formError}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <button type="submit" className="bb-button w-full" disabled={form.isSubmitting}>
                  {form.isSubmitting ? 'Sending…' : 'Send it!'}
                </button>
                {form.isEditing && (
                  <button type="button" onClick={form.cancel} className="bb-link min-h-11">
                    Never mind, keep my answer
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
      <section className="bb-sticker" data-tone="paper">
        <h2 className="bb-display text-3xl">Replies are closed</h2>
        <p className="mt-2 font-medium">Message the hosts if you still want to come.</p>
      </section>
    );
  }

  const fresh = rsvp.savedCount > 0;
  const tone = answer.status === 'yes' ? 'a' : answer.status === 'maybe' ? 'b' : 'c';
  const headline =
    answer.status === 'yes'
      ? 'You’re in!'
      : answer.status === 'maybe'
        ? 'Maybe it is'
        : 'Aww, next time';
  const line =
    answer.status === 'no'
      ? 'Thanks for letting us know. We’ll save you a slice.'
      : `${answer.status === 'yes' ? 'Coming' : 'Maybe coming'}: ${answer.partySize === 1 ? 'just you' : `${answer.partySize} of you`}`;

  return (
    <section
      aria-live="polite"
      className="bb-sticker relative"
      data-tone={tone}
      style={{ rotate: '1.5deg' }}
    >
      {answer.status === 'yes' && fresh && <StillConfetti />}
      <motion.h2
        key={rsvp.savedCount}
        className="bb-display text-[3rem] leading-none"
        initial={fresh ? { scale: 1.7, rotate: -14, opacity: 0 } : false}
        animate={{ scale: 1, rotate: -3, opacity: 1 }}
        transition={{ type: 'spring', duration: 0.6, bounce: 0.5 }}
      >
        {headline}
      </motion.h2>
      <p className="mt-3 text-lg font-semibold">{line}</p>
      {answer.dietary && <p className="mt-1 font-medium">Food note: {answer.dietary}</p>}
      {answer.note && <p className="mt-1 font-medium">“{answer.note}”</p>}
      {rsvp.canEdit ? (
        <button type="button" onClick={rsvp.startEditing} className="bb-link mt-4 min-h-11">
          Change my answer
        </button>
      ) : (
        <p className="mt-4 font-medium">
          Replies closed{time.deadline ? ` on ${time.deadline}` : ''}. To change yours, message the
          hosts.
        </p>
      )}
    </section>
  );
}
