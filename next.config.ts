import type { NextConfig } from 'next';

const noIndex = { key: 'X-Robots-Tag', value: 'noindex, nofollow' };

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  // Dev only: other hosts allowed to load dev assets (the playwright container, phones on the LAN
  // opening theme previews). Set by docker-compose.yml; see .env.example.
  allowedDevOrigins: (process.env.DEV_ALLOWED_HOSTS ?? '')
    .split(',')
    .map((host) => host.trim())
    .filter(Boolean),
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          noIndex,
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
          },
        ],
      },
      // Invite URLs carry the household's token: never send them in a Referer.
      { source: '/i/:path*', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }] },
      { source: '/o/:path*', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }] },
    ];
  },
};

export default nextConfig;
