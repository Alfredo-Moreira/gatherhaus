'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { authClient } from '@/host-ui/auth-client';

export function SignOutButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await authClient.signOut();
          router.push('/sign-in');
        })
      }
      className="h-11 rounded-full px-4 font-medium text-charcoal transition-colors hover:bg-line/60 disabled:opacity-60"
    >
      Sign out
    </button>
  );
}
