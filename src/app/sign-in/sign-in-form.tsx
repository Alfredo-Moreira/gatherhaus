'use client';

import { useState, useTransition } from 'react';
import { authClient } from '@/host-ui/auth-client';

const ERRORS: Record<string, string> = {
  forbidden: 'That Google account isn’t on the host list. Sign in with the account you host with.',
};

export function SignInForm(props: { google: boolean; devHosts: string[]; error?: string }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState(
    props.error
      ? (ERRORS[props.error.toLowerCase()] ?? 'Sign-in didn’t go through. Try again.')
      : null,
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
          className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger ring-1 ring-danger/30"
        >
          {message}
        </p>
      )}
      {props.google && (
        <button
          type="button"
          onClick={signInWithGoogle}
          disabled={pending}
          className="pressable flex h-14 w-full items-center justify-center rounded-full bg-lamp px-6 text-lg font-medium text-night disabled:opacity-60"
        >
          Continue with Google
        </button>
      )}
      {props.devHosts.length > 0 && (
        <div className="space-y-3 rounded-3xl p-4 ring-1 ring-white/12 ring-inset">
          <p className="text-sm text-mist">Local development: sign in without Google</p>
          {props.devHosts.map((email, index) => (
            // A plain link: /dev/sign-in sets the session cookie and redirects.
            <a
              key={email}
              href={`/dev/sign-in?as=${encodeURIComponent(email)}`}
              className={`pressable flex h-12 w-full items-center justify-center rounded-full px-4 font-medium ${
                index === 0 && !props.google ? 'bg-lamp text-night' : 'ring-1 ring-white/20'
              }`}
            >
              {email}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
