import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { env } from '@/server/env';
import { SignInForm } from './sign-in-form';

export const metadata: Metadata = { title: 'Sign in' };

export default function SignInPage({ searchParams }: PageProps<'/sign-in'>) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 px-6 py-16">
      <div className="space-y-2">
        <h1 className="font-display text-4xl tracking-tight">Welcome back</h1>
        <p className="text-stone">Sign in to plan your next gathering.</p>
      </div>
      <Suspense fallback={<div className="h-12 rounded-full bg-line" />}>
        <SignInOptions searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function SignInOptions({ searchParams }: Pick<PageProps<'/sign-in'>, 'searchParams'>) {
  await connection();
  const { error } = await searchParams;
  const settings = env();
  return (
    <SignInForm
      google={Boolean(settings.GOOGLE_CLIENT_ID)}
      devHosts={settings.DEV_LOGIN ? settings.HOST_EMAILS : []}
      error={typeof error === 'string' ? error : undefined}
    />
  );
}
