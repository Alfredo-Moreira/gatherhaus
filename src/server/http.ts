/**
 * A redirect to a path on this site with a relative Location header.
 *
 * Behind Zoraxy, or in the dev container, the server is bound to 0.0.0.0, so `request.url` names
 * that address instead of the one the browser used. A relative Location makes the browser resolve
 * it against the URL it actually requested (localhost, a LAN IP, or the public hostname).
 */
export function redirectToPath(path: string, init?: { headers?: HeadersInit }): Response {
  if (!path.startsWith('/') || path.startsWith('//')) throw new Error(`not a local path: ${path}`);
  const headers = new Headers(init?.headers);
  headers.set('Location', path);
  return new Response(null, { status: 307, headers });
}

/** `next` query values must stay on this site. */
export function safeNextPath(next: string | null, fallback = '/host'): string {
  return next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\')
    ? next
    : fallback;
}
