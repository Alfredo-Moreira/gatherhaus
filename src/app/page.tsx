import Link from 'next/link';
import { ArchMark } from '@/host-ui/arch-mark';

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-10 px-6 py-16">
      <div className="space-y-6">
        <ArchMark className="h-14 w-11" />
        <div className="space-y-2">
          <h1 className="text-4xl font-medium tracking-tight">gatherhaus</h1>
          <p className="text-lg text-mist">Invitations and RSVPs for gatherings at our house.</p>
        </div>
      </div>
      <div className="space-y-4">
        <p className="text-mist">
          Got an invite? Open the link you were sent. It&rsquo;s just for you.
        </p>
        <Link
          href="/host"
          className="pressable flex h-14 w-full items-center justify-center rounded-full px-6 text-lg font-medium ring-1 ring-white/20"
        >
          Host sign in
        </Link>
      </div>
    </main>
  );
}
