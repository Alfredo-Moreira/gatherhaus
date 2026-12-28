'use client';

import {
  RsvpForm,
  TurnstileSlot,
  useCalendar,
  useCountdown,
  useEventTime,
  useGuestList,
  useIntro,
  useInvite,
  useKnobs,
  useRsvp,
  type RsvpStatus,
} from '@/invite-kit';
import type manifest from './manifest';

// The smallest complete theme: every required state, no styling to speak of. /new-theme copies
// this folder and replaces the visuals; keep the structure (intro → details → RSVP → states).

const CHOICES: Array<{ value: RsvpStatus; label: string }> = [
  { value: 'yes', label: 'Yes' },
  { value: 'maybe', label: 'Maybe' },
  { value: 'no', label: 'No' },
];

export default function Experience() {
  const view = useInvite();
  const knobs = useKnobs<typeof manifest.knobs>();
  const time = useEventTime();
  const calendar = useCalendar();
  const guestList = useGuestList();
  const rsvp = useRsvp();
  const countdown = useCountdown(view.event.startsAt);
  const intro = useIntro(knobs.intro);
  const { event } = view;

  return (
    <main
      style={{
        maxWidth: 560,
        margin: '0 auto',
        padding: 24,
        fontFamily: 'system-ui',
        color: '#f5f5f5',
      }}
    >
      {intro.plan === 'full' && !intro.done && (
        <button type="button" onClick={intro.finish} style={{ minHeight: 44 }}>
          Open the invitation
        </button>
      )}
      {view.justJoined && <p>Keep this link: it’s your own invitation now.</p>}
      {event.status === 'cancelled' && <p role="status">This event was cancelled.</p>}
      {event.isOver && <p>Thanks for coming!</p>}

      <h1 style={{ color: knobs.accentColor }}>{event.title}</h1>
      <p>{event.hostLine}</p>
      <p>{time.full}</p>
      <p>
        {event.locationName}, {event.address ?? event.city}
      </p>
      {event.mapUrl && <a href={event.mapUrl}>Map</a>}
      <div dangerouslySetInnerHTML={{ __html: event.descriptionHtml }} />
      {countdown && !countdown.isPast && <p role="timer">{countdown.days} days to go</p>}
      <p>
        <a href={calendar.googleUrl}>Google Calendar</a>
        {calendar.icsUrl && <a href={calendar.icsUrl}> .ics</a>}
      </p>
      {guestList && (
        <ul aria-label="Who’s coming">
          {guestList.map((g) => (
            <li key={g.publicName}>{g.publicName}</li>
          ))}
        </ul>
      )}

      {rsvp.showForm ? (
        <RsvpForm>
          {(form) => (
            <form {...form.formProps}>
              {form.name && (
                <label>
                  Your name <input {...form.name.inputProps} />
                  {form.name.error && <span id={form.name.errorId}>{form.name.error}</span>}
                </label>
              )}
              <fieldset>
                <legend>Can you come?</legend>
                {CHOICES.map((c) => (
                  <label key={c.value}>
                    <input
                      type="radio"
                      name="status"
                      checked={form.status === c.value}
                      onChange={() => form.setStatus(c.value)}
                    />
                    {c.label}
                  </label>
                ))}
                {form.errors.status && <p>{form.errors.status}</p>}
              </fieldset>
              {form.status !== 'no' && (
                <label>
                  How many
                  <input
                    type="number"
                    min={form.min}
                    max={form.max}
                    value={form.partySize}
                    onChange={(e) => form.setPartySize(Number(e.target.value))}
                  />
                </label>
              )}
              <label>
                Dietary needs <input {...form.dietary.inputProps} />
              </label>
              <label>
                Note <textarea {...form.note.inputProps} />
              </label>
              <TurnstileSlot />
              {form.formError && <p role="alert">{form.formError}</p>}
              <button type="submit" disabled={form.isSubmitting}>
                Send
              </button>
              {form.isEditing && (
                <button type="button" onClick={form.cancel}>
                  Cancel
                </button>
              )}
            </form>
          )}
        </RsvpForm>
      ) : rsvp.rsvp ? (
        <section aria-live="polite">
          <p>
            You said {rsvp.rsvp.status}
            {rsvp.rsvp.status !== 'no' && ` (${rsvp.rsvp.partySize})`}.
          </p>
          {rsvp.canEdit ? (
            <button type="button" onClick={rsvp.startEditing}>
              Change RSVP
            </button>
          ) : (
            <p>Replies are closed. Contact the hosts to change your answer.</p>
          )}
        </section>
      ) : (
        !event.isOver && event.status !== 'cancelled' && <p>Replies are closed.</p>
      )}
    </main>
  );
}
