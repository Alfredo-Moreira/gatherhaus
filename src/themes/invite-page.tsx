import { InviteProvider } from '@/invite-kit/provider';
import { parseKnobs } from '@/invite-kit/theme';
import type { InviteActions, InviteView } from '@/invite-kit/types';
import { ThemeExperience } from './experiences';
import { getTheme } from './registry';

const HEX = /^#[0-9a-f]{3,8}$/i;

/**
 * What /i, /o and the preview render: the theme's page color (so overscroll matches), the invite
 * state, and the theme. Server component; the theme itself is a lazily loaded client chunk.
 */
export function InvitePage({
  slug,
  view,
  actions,
  initialEditing,
}: {
  slug: string;
  view: InviteView;
  actions?: InviteActions;
  initialEditing?: boolean;
}) {
  const theme = getTheme(slug);
  const color = theme?.pageColor?.(parseKnobs(theme.knobs, view.event.knobs)) ?? theme?.palette.bg;
  const pageColor = color && HEX.test(color) ? color : '#000000';

  return (
    <>
      <style>{`html,body{background:${pageColor}}`}</style>
      <InviteProvider view={view} actions={actions} initialEditing={initialEditing}>
        <ThemeExperience slug={slug} />
      </InviteProvider>
    </>
  );
}
