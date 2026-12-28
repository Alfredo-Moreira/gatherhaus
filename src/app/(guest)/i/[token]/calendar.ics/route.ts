import { notFound } from 'next/navigation';
import { env } from '@/server/env';
import { icsFile } from '@/server/invites/calendar';
import { loadPersonalInvite } from '@/server/invites/load';

/** The invite as a calendar file, with the full address (personal links only). */
export async function GET(_request: Request, { params }: RouteContext<'/i/[token]/calendar.ics'>) {
  const { token } = await params;
  const loaded = await loadPersonalInvite(token);
  if (!loaded || loaded.invite.event.status === 'cancelled') notFound();
  const { event } = loaded.invite;
  const url = `${env().PUBLIC_ORIGIN}/i/${token}`;
  const body = icsFile({
    uid: `${loaded.invite.key}@gatherhaus`,
    title: event.title,
    description: [event.hostLine, `Your invite: ${url}`].filter(Boolean).join('\n\n'),
    startsAt: new Date(event.startsAt),
    endsAt: event.endsAt ? new Date(event.endsAt) : null,
    location: event.address ?? [event.locationName, event.city].filter(Boolean).join(', '),
    url,
  });
  return new Response(body, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="invite.ics"',
      'Cache-Control': 'private, no-store',
    },
  });
}
