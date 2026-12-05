import { getSessionCookie } from 'better-auth/cookies';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * - /dev/**: local tools; a plain 404 unless DEV_LOGIN (env.ts refuses it off localhost).
 * - /host/**, /themes/**: optimistic gate. No session cookie means straight to sign-in (locally,
 *   to the login bypass). The real check (valid session, email still allowlisted) happens in
 *   requireHost() next to the data.
 */
export function proxy(request: NextRequest) {
  const devLogin = process.env.DEV_LOGIN === 'true';
  const { pathname, search } = request.nextUrl;

  if (pathname === '/dev' || pathname.startsWith('/dev/')) {
    return devLogin ? NextResponse.next() : new NextResponse('Not found', { status: 404 });
  }
  if (getSessionCookie(request)) return NextResponse.next();

  const target = devLogin
    ? `/dev/sign-in?next=${encodeURIComponent(pathname + search)}`
    : '/sign-in';
  return NextResponse.redirect(new URL(target, siteOrigin(request, devLogin)));
}

/**
 * Proxy redirects must be absolute, and request.url names the bound address (0.0.0.0) rather than
 * the one the browser used. Production: the public origin. Local dev: whatever host the browser
 * used (localhost, or the Mac's LAN IP from a phone).
 */
function siteOrigin(request: NextRequest, devLogin: boolean): string {
  const host = request.headers.get('host');
  if (devLogin && host) return `http://${host}`;
  return process.env.PUBLIC_ORIGIN ?? request.url;
}

export const config = {
  matcher: ['/host/:path*', '/themes/:path*', '/dev', '/dev/:path*'],
};
