import Link from 'next/link';

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 px-6 py-16">
      <div className="space-y-3">
        <p className="font-display text-5xl tracking-tight">gatherhaus</p>
        <p className="text-lg text-stone">Invitations and RSVPs for gatherings at our house.</p>
      </div>
      <p className="text-sm text-stone">
        Got an invite? Open the link you were sent. It&rsquo;s just for you.
      </p>
      <Link
        href="/host"
        className="inline-flex h-12 items-center justify-center rounded-full bg-charcoal px-6 font-medium text-linen transition-transform duration-150 ease-out active:scale-[0.97]"
      >
        Host sign in
      </Link>
    </main>
  );
}
