/** The gatherhaus mark: an arched window with one pane lit. */
export function ArchMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 30" className={className} aria-hidden="true">
      <path
        d="M3 29V12.5a9 9 0 0 1 18 0V29Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M12.9 19h4.6v6.6h-4.6z" fill="var(--lamp)" />
    </svg>
  );
}
