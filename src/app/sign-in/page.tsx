import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { ArchMark } from '@/host-ui/arch-mark';
import { env } from '@/server/env';
import { SignInForm } from './sign-in-form';

export const metadata: Metadata = { title: 'Sign in' };

export default function SignInPage({ searchParams }: PageProps<'/sign-in'>) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-10 px-6 py-16">
      <div className="space-y-6">
        <ArchMark className="h-14 w-11" />
        <div className="space-y-2">
          <h1 className="text-4xl font-medium tracking-tight">gatherhaus</h1>
          <p className="text-lg text-mist">Sign in to plan your next gathering.</p>
        </div>
      </div>
      <Suspense fallback={<div className="h-14 rounded-full bg-twilight" />}>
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
