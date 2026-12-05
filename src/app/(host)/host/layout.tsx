import Link from 'next/link';
import { Suspense } from 'react';
import { AccountMenu } from './account-menu';

// Session reads stay behind Suspense so the frame is in the static shell and navigations are
// instant. Each page puts its own session-dependent content behind its own boundary.
export default function HostLayout({ children }: LayoutProps<'/host'>) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 pb-16">
      <header className="flex h-16 items-center justify-between">
        <Link href="/host" className="font-display text-2xl tracking-tight">
          gatherhaus
        </Link>
        <Suspense fallback={<div className="h-11 w-24" />}>
          <AccountMenu />
        </Suspense>
      </header>
      {children}
    </div>
  );
}
