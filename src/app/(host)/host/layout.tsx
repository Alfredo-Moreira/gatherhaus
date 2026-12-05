import Link from 'next/link';
import { Suspense } from 'react';
import { ArchMark } from '@/host-ui/arch-mark';
import { AccountMenu } from './account-menu';

// Session reads stay behind Suspense so the frame is in the static shell and navigations are
// instant. Each page puts its own session-dependent content behind its own boundary.
export default function HostLayout({ children }: LayoutProps<'/host'>) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 pb-20 sm:px-8">
      <header className="flex h-20 items-center justify-between">
        <Link href="/host" className="flex items-center gap-2.5 rounded-lg">
          <ArchMark className="h-7 w-[22px]" />
          <span className="text-xl font-medium tracking-tight">gatherhaus</span>
        </Link>
        <Suspense fallback={<div className="size-10 rounded-full bg-twilight" />}>
          <AccountMenu />
        </Suspense>
      </header>
      {children}
    </div>
  );
}
