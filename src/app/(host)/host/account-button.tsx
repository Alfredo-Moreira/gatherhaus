'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { authClient } from '@/host-ui/auth-client';

export function AccountButton({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent | KeyboardEvent) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === 'Escape'
          : !root.current?.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account: ${name}`}
        onClick={() => setOpen((value) => !value)}
        className="pressable grid size-10 place-items-center rounded-full bg-twilight text-base font-medium ring-1 ring-white/10"
      >
        {name.trim().charAt(0).toUpperCase() || '?'}
      </button>
      {/* Grows from the button it belongs to; exits faster than it enters. */}
      <div
        role="menu"
        data-open={open}
        className="absolute top-12 right-0 z-20 w-60 origin-top-right rounded-2xl bg-twilight p-2 shadow-[0_24px_60px_-20px_rgb(0_0_0/0.6)] ring-1 ring-white/10 transition-[opacity,transform] duration-150 ease-out data-[open=false]:pointer-events-none data-[open=false]:scale-[0.97] data-[open=false]:opacity-0 data-[open=false]:duration-100"
      >
        <div className="px-3 pt-2 pb-3">
          <p className="font-medium">{name}</p>
          <p className="truncate text-sm text-mist">{email}</p>
        </div>
        <button
          type="button"
          role="menuitem"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await authClient.signOut();
              router.push('/sign-in');
            })
          }
          className="w-full rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-white/6 disabled:opacity-60"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
