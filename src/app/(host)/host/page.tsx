import type { Metadata } from 'next';
import { Suspense } from 'react';
import { requireHost } from '@/server/auth/session';

export const metadata: Metadata = { title: 'Events' };

export default function HostHome() {
  return (
    <main className="mt-6 space-y-6">
      <Suspense fallback={<div className="h-10 w-48 animate-pulse rounded-full bg-line/60" />}>
        <Greeting />
      </Suspense>
      <section className="rounded-3xl border border-line bg-paper p-6">
        <p className="font-medium">No events yet</p>
        <p className="mt-1 text-stone">
          Creating events and inviting guests arrives in the next milestone.
        </p>
      </section>
    </main>
  );
}

async function Greeting() {
  const host = await requireHost();
  const firstName = host.name.split(' ')[0] || 'there';
  return <h1 className="font-display text-4xl tracking-tight">Hi, {firstName}</h1>;
}
