'use client';

import { useState, useTransition } from 'react';
import { authClient } from '@/host-ui/auth-client';

const ERRORS: Record<string, string> = {
  forbidden: 'That account isn’t a gatherhaus host. Use the Google account on the host list.',
};

export function SignInForm(props: { google: boolean; devHosts: string[]; error?: string }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState(
    props.error ? (ERRORS[props.error.toLowerCase()] ?? 'Sign-in didn’t work. Try again.') : null,
  );

  const signInWithGoogle = () =>
    startTransition(async () => {
      setMessage(null);
      await authClient.signIn.social({
        provider: 'google',
        callbackURL: '/host',
        errorCallbackURL: '/sign-in',
      });
    });

  return (
    <div className="space-y-6">
      {message && (
        <p
          role="alert"
          className="rounded-2xl border border-danger/30 bg-paper px-4 py-3 text-sm text-danger"
        >
          {message}
        </p>
      )}
      {props.google && (
        <button
          type="button"
          onClick={signInWithGoogle}
          disabled={pending}
          className="inline-flex h-12 w-full items-center justify-center gap-3 rounded-full bg-charcoal px-6 font-medium text-linen transition-transform duration-150 ease-out active:scale-[0.97] disabled:opacity-60"
        >
          Continue with Google
        </button>
      )}
      {props.devHosts.length > 0 && (
        <div className="space-y-3 rounded-3xl border border-dashed border-line p-4">
          <p className="text-sm font-medium">
            Dev sign-in <span className="font-normal text-stone">(local only)</span>
          </p>
          {props.devHosts.map((email) => (
            // A plain link: /dev/sign-in sets the session cookie and redirects.
            <a
              key={email}
              href={`/dev/sign-in?as=${encodeURIComponent(email)}`}
              className="flex h-12 w-full items-center justify-center rounded-full border border-charcoal font-medium transition-transform duration-150 ease-out active:scale-[0.97]"
            >
              Continue as {email}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
