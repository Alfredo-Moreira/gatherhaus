import type { RsvpCounts } from '@/server/events/queries';

const SEGMENTS = [
  { key: 'yes', label: 'yes', color: 'bg-coming' },
  { key: 'maybe', label: 'maybe', color: 'bg-maybe' },
  { key: 'no', label: 'no', color: 'bg-declined' },
  { key: 'waiting', label: 'waiting', color: 'bg-waiting' },
] as const;

/** Households by reply, as one bar plus a legend. */
export function RsvpBar({ counts, animate = false }: { counts: RsvpCounts; animate?: boolean }) {
  const parts = SEGMENTS.map((s) => ({ ...s, count: counts[s.key] })).filter((s) => s.count > 0);
  const summary = parts.map((p) => `${p.count} ${p.label}`).join(', ');

  return (
    <div className="space-y-3">
      <div
        role="img"
        aria-label={`Replies by household: ${summary || 'nobody invited yet'}`}
        className={`flex h-2.5 w-full gap-[3px] overflow-hidden rounded-full bg-white/6 ${
          animate ? 'animate-fill-in [animation-delay:450ms]' : ''
        }`}
      >
        {parts.map((p) => (
          <div key={p.key} className={`${p.color} h-full`} style={{ flexGrow: p.count }} />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-mist">
        <span className="text-plaster/70">Households</span>
        <dl className="contents">
          {parts.map((p) => (
            <div key={p.key} className="flex items-center gap-2">
              <span aria-hidden className={`size-2 rounded-full ${p.color}`} />
              <dt className="sr-only">{p.label}</dt>
              <dd>
                <span className="text-plaster tabular-nums">{p.count}</span> {p.label}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
