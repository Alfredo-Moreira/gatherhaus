import type { MetadataRoute } from 'next';

// Nothing here is meant for search engines (every response also sends X-Robots-Tag: noindex).
// Link-preview crawlers are allowed on invites so pasted links unfurl; some of them honor robots.txt.
const PREVIEW_BOTS = [
  'facebookexternalhit',
  'Facebot',
  'WhatsApp',
  'Twitterbot',
  'Slackbot',
  'Slackbot-LinkExpanding',
  'TelegramBot',
  'Discordbot',
  'LinkedInBot',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: PREVIEW_BOTS, allow: ['/i/', '/o/'], disallow: ['/host/', '/themes/', '/api/'] },
      { userAgent: '*', disallow: '/' },
    ],
  };
}
