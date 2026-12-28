import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { requireHost } from '@/server/auth/session';
import { FIXTURE_LABELS, FIXTURES, fixtureView, isFixtureName } from '@/themes/_fixtures';
import { InvitePage } from '@/themes/invite-page';
import { getTheme, themes } from '@/themes/registry';
import { PreviewBar } from './preview-bar';

export const metadata: Metadata = { title: 'Theme preview' };

/**
 * A theme against a fixture, no database: /themes/<slug>/preview?state=<fixture>&knobs=<base64 json>.
 * Hosts only. `chrome=0` hides the preview bar (screenshots, the gallery's iframes).
 */
export default function ThemePreviewPage({
  params,
  searchParams,
}: PageProps<'/themes/[slug]/preview'>) {
  return (
    <Suspense fallback={null}>
      <ThemePreview params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function decodeKnobs(value: string | string[] | undefined): Record<string, unknown> {
  if (typeof value !== 'string') return {};
  try {
    const parsed: unknown = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

async function ThemePreview({ params, searchParams }: PageProps<'/themes/[slug]/preview'>) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  await requireHost();
  const theme = getTheme(slug);
  if (!theme) notFound();

  const state = isFixtureName(query.state) ? query.state : 'fresh';
  const view = fixtureView(state, theme, { knobs: decodeKnobs(query.knobs) });

  return (
    <>
      <InvitePage
        // Remount on every change, so the intro replays and the state starts clean.
        key={`${slug}:${state}:${JSON.stringify(view.event.knobs)}`}
        slug={slug}
        view={view}
        initialEditing={state === 'editing'}
      />
      {query.chrome !== '0' && (
        <PreviewBar
          slug={slug}
          state={state}
          states={FIXTURES.map((name) => ({ name, label: FIXTURE_LABELS[name] }))}
          knobs={view.event.knobs}
          themes={Object.values(themes).map((t) => ({
            slug: t.slug,
            name: t.name,
            status: t.status,
          }))}
          knobSpecs={Object.entries(theme.knobs).flatMap(([key, spec]) =>
            spec.type === 'choice'
              ? [{ key, label: spec.label, options: [...spec.options] }]
              : spec.type === 'toggle'
                ? [{ key, label: spec.label, options: ['on', 'off'] }]
                : [],
          )}
        />
      )}
    </>
  );
}
