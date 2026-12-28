import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { submitOpenRsvpAction } from '@/server/invites/actions';
import { loadOpenInvite } from '@/server/invites/load';
import { InvitePage } from '@/themes/invite-page';

export const metadata: Metadata = { title: { absolute: 'You’re invited' } };

/** An event's open link: city only, RSVP by name with a bot check (ADR-0005). */
export default function OpenInvitePage({ params }: PageProps<'/o/[openToken]'>) {
  return (
    <Suspense fallback={null}>
      <OpenInvite params={params} />
    </Suspense>
  );
}

async function OpenInvite({ params }: Pick<PageProps<'/o/[openToken]'>, 'params'>) {
  const { openToken } = await params;
  // Request time from here on: the view depends on the clock (deadlines, "over").
  await connection();
  const view = await loadOpenInvite(openToken);
  if (!view) notFound();

  return (
    <InvitePage
      slug={view.slug}
      view={view.invite}
      actions={{ submit: submitOpenRsvpAction.bind(null, openToken) }}
    />
  );
}
