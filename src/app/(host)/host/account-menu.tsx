import { requireHost } from '@/server/auth/session';
import { SignOutButton } from './sign-out-button';

/** Also the host area's auth gate: no valid host session, no render (redirect to sign-in). */
export async function AccountMenu() {
  const host = await requireHost();
  return (
    <div className="flex items-center gap-3 text-sm text-stone">
      <span className="hidden sm:inline">{host.email}</span>
      <SignOutButton />
    </div>
  );
}
