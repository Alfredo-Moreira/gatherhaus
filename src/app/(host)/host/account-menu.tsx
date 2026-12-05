import { requireHost } from '@/server/auth/session';
import { AccountButton } from './account-button';

/** Also the host area's auth gate: no valid host session, no render (redirect to sign-in). */
export async function AccountMenu() {
  const host = await requireHost();
  return <AccountButton name={host.name} email={host.email} />;
}
