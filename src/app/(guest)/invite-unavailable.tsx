/** The same page for unknown, draft and turned-off links, so it never says which it was. */
export function InviteUnavailable() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div className="max-w-sm space-y-3">
        <h1 className="text-3xl font-medium tracking-tight text-balance">
          This invite isn’t available
        </h1>
        <p className="text-mist">
          The link may be mistyped or no longer active. If you were expecting an invitation, ask the
          person who sent it.
        </p>
      </div>
    </main>
  );
}
