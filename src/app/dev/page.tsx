import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { devInviteLinks, devOpenLinks } from '@/server/dev/seed';
import { env } from '@/server/env';

export const metadata: Metadata = { title: 'Dev tools' };

/** Local-only index of the mock data (DEV_LOGIN). 404 everywhere else. */
export default function DevPage() {
  return (
    <main className="mx-auto w-full max-w-3xl space-y-10 px-5 py-10">
      <div className="space-y-2">
        <p className="font-display text-4xl tracking-tight">Dev tools</p>
        <p className="text-stone">
          Local only. Mock data from <code>make seed</code>; <code>make reset</code> starts over.
        </p>
      </div>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-line/60" />}>
        <DevContent />
      </Suspense>
    </main>
  );
}

async function DevContent() {
  await connection();
  const settings = env();
  if (!settings.DEV_LOGIN || !settings.isLocal) notFound();
  const [invites, openLinks] = await Promise.all([devInviteLinks(), devOpenLinks()]);
  const byEvent = Map.groupBy(invites, (link) => link.eventTitle);

  return (
    <>
      <section className="space-y-3">
        <h2 className="font-medium">Sign in as</h2>
        <div className="flex flex-wrap gap-2">
          {settings.HOST_EMAILS.map((email) => (
            <a
              key={email}
              href={`/dev/sign-in?as=${encodeURIComponent(email)}`}
              className="rounded-full border border-charcoal px-4 py-2 text-sm font-medium"
            >
              {email}
            </a>
          ))}
          <Link
            href="/host"
            className="rounded-full bg-charcoal px-4 py-2 text-sm font-medium text-linen"
          >
            Host dashboard
          </Link>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="font-medium">Guest invites</h2>
          <p className="text-sm text-stone">
            Each link opens the invite as that guest. The state is the theme fixture it exercises.
            Guest pages arrive in M2.
          </p>
        </div>
        {[...byEvent].map(([title, links]) => (
          <div key={title} className="overflow-hidden rounded-3xl border border-line bg-paper">
            <div className="flex flex-col gap-0.5 border-b border-line px-5 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
              <p className="font-medium">{title}</p>
              <p className="text-sm text-stone">
                {links[0]!.themeSlug} · {links[0]!.eventStatus}
              </p>
            </div>
            <ul className="divide-y divide-line">
              {links.map((link) => (
                <li
                  key={link.path}
                  className="flex flex-col gap-1.5 px-5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <span className="flex items-center justify-between gap-3 sm:justify-start">
                    {link.guest}
                    <span className="shrink-0 rounded-full bg-linen px-2.5 py-0.5 text-xs whitespace-nowrap text-stone">
                      {link.state}
                    </span>
                  </span>
                  <a
                    href={link.path}
                    className="font-mono text-xs break-all underline underline-offset-4"
                  >
                    {link.path}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {openLinks.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-medium">Open links</h2>
          <ul className="space-y-1 text-sm">
            {openLinks.map((link) => (
              <li key={link.path}>
                {link.eventTitle}:{' '}
                <a href={link.path} className="font-mono text-xs underline underline-offset-4">
                  {link.path}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
