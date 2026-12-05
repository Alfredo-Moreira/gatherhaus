import { eq } from 'drizzle-orm';
import { NextResponse, type NextRequest } from 'next/server';
import { isHostEmail } from '@/server/auth/allowlist';
import { devAuth } from '@/server/auth/auth';
import { db, schema } from '@/server/db/client';
import { env } from '@/server/env';
import { safeNextPath } from '@/server/http';

/**
 * Local login bypass: GET /dev/sign-in?as=<host email>&next=/host signs in as that host (default:
 * the first in HOST_EMAILS) and redirects. 404 unless DEV_LOGIN, which env.ts only allows on a
 * localhost PUBLIC_ORIGIN. The allowlist hooks still apply.
 */
export async function GET(request: NextRequest) {
  // Read the request before settings, so prerendering stops here during `next build`.
  const params = request.nextUrl.searchParams;
  const settings = env();
  if (!settings.DEV_LOGIN || !settings.isLocal) {
    return new NextResponse('Not found', { status: 404 });
  }

  const as = (params.get('as') ?? settings.HOST_EMAILS[0]!).toLowerCase();
  if (!isHostEmail(as, settings.HOST_EMAILS)) {
    return NextResponse.json({ error: `${as} is not in HOST_EMAILS` }, { status: 403 });
  }

  const helpers = (await devAuth().$context).test;
  const [existing] = await db()
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(eq(schema.user.email, as));
  const userId = existing?.id ?? (await createHostUser(helpers, as)).id;
  const { cookies } = await helpers.login({ userId });

  // Relative Location: the dev server is bound to 0.0.0.0, so request.url names that address.
  const response = new NextResponse(null, {
    status: 307,
    headers: { Location: safeNextPath(params.get('next')) },
  });
  for (const cookie of cookies) {
    response.cookies.set(cookie.name, cookie.value, {
      path: cookie.path,
      httpOnly: cookie.httpOnly,
      secure: cookie.secure,
      sameSite: cookie.sameSite?.toLowerCase() as 'lax' | 'strict' | 'none' | undefined,
      // testUtils reports Unix seconds; Next.js reads a number as milliseconds.
      expires: cookie.expires ? new Date(cookie.expires * 1000) : undefined,
    });
  }
  return response;
}

type TestHelpers = Awaited<ReturnType<typeof devAuth>['$context']>['test'];

/** A host not seeded yet (HOST_EMAILS changed): create it, through the allowlist hooks. */
function createHostUser(helpers: TestHelpers, email: string) {
  const name = email
    .split('@')[0]!
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return helpers.saveUser(helpers.createUser({ email, name, emailVerified: true }));
}
