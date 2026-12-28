// What a theme can see. Built only by buildInviteView() (src/server/invites/view.ts) or, in
// previews, by the fixtures (src/themes/_fixtures). docs/themes/theme-system.md#inviteview

export type RsvpStatus = 'yes' | 'no' | 'maybe';

export type InviteRsvp = {
  status: RsvpStatus;
  partySize: number;
  dietary: string;
  note: string;
};

export type InviteView = {
  /** personal: a household's own link. open: the event's shared link (city only, name field). */
  mode: 'personal' | 'open';
  /** Rendered by /themes/[slug]/preview against fixtures. RSVPs are simulated, nothing is saved. */
  isPreview: boolean;
  /** Stable per event and opaque. Keys per-device memory such as "has seen the intro". */
  key: string;
  event: {
    title: string;
    hostLine: string;
    /** Sanitized HTML from the host's markdown subset (paragraphs, bold, italics). */
    descriptionHtml: string;
    /** ISO instants, shown in `timezone` (IANA). */
    startsAt: string;
    endsAt: string | null;
    timezone: string;
    locationName: string;
    city: string;
    /** Null unless `addressVisible`. */
    address: string | null;
    /** Null unless `addressVisible`. */
    mapUrl: string | null;
    coverImage: { src: string; width: number; height: number; alt: string } | null;
    rsvpDeadline: string | null;
    status: 'published' | 'cancelled';
    isOver: boolean;
    /** Already validated against the theme's knob schema, with defaults filled in. */
    knobs: Record<string, unknown>;
  };
  /** Null on an open link until the guest joins. */
  guest: { publicName: string; maxPartySize: number } | null;
  rsvp: InviteRsvp | null;
  /** False after the deadline, when cancelled, or when the event is over. */
  rsvpOpen: boolean;
  addressVisible: boolean;
  /** Open links only: the party size cap and the Turnstile site key for the bot check. */
  openLink: { maxPartySize: number; turnstileSiteKey: string | null } | null;
  /** Arrived here right after an open-link RSVP: show the "save this link" moment. */
  justJoined: boolean;
  /** Households that said yes, when the event shows its guest list. Null when it doesn't. */
  guestList: { publicName: string; partySize: number }[] | null;
  calendar: { icsUrl: string | null; googleUrl: string };
};

export type RsvpInput = InviteRsvp & {
  /** Open links only: who's replying. */
  name: string;
};

export type RsvpFieldErrors = Partial<Record<keyof RsvpInput, string>>;

export type RsvpResult =
  | { ok: true; rsvp: InviteRsvp }
  /** Open link: the guest now has a personal link. The page moves there. */
  | { ok: true; redirectTo: string }
  | { ok: false; error: string; fieldErrors?: RsvpFieldErrors };

/** Server Actions the page hands to the provider. Absent in previews. */
export type InviteActions = {
  submit?: (input: RsvpInput, turnstileToken: string | null) => Promise<RsvpResult>;
  beacon?: () => Promise<void>;
};
