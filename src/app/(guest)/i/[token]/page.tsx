import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { recordOpenAction, submitRsvpAction } from '@/server/invites/actions';
import { loadPersonalInvite } from '@/server/invites/load';
import { InvitePage } from '@/themes/invite-page';

export const metadata: Metadata = { title: { absolute: 'You’re invited' } };

/** A household's personal invite. The theme renders everything below the provider. */
export default function PersonalInvitePage({ params, searchParams }: PageProps<'/i/[token]'>) {
  return (
    <Suspense fallback={null}>
      <PersonalInvite params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function PersonalInvite({ params, searchParams }: PageProps<'/i/[token]'>) {
  const { token } = await params;
  const { joined } = await searchParams;
  // Request time from here on: the view depends on the clock (deadlines, "over").
  await connection();
  // Unknown and draft both land here. Cache Components has sent the shell already, so this is
  // a 200 with noindex rather than a 404 (docs/architecture/overview.md#routes).
  const view = await loadPersonalInvite(token, { justJoined: joined === '1' });
  if (!view) notFound();

  return (
    <InvitePage
      slug={view.slug}
      view={view.invite}
      actions={{
        submit: submitRsvpAction.bind(null, token),
        beacon: recordOpenAction.bind(null, token),
      }}
    />
  );
}
