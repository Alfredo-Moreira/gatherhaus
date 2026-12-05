import { describe, expect, it } from 'vitest';
import { parseEnv } from './env';

const local = {
  DATABASE_URL: 'postgresql://gatherhaus:dev@localhost:5434/gatherhaus',
  PUBLIC_ORIGIN: 'http://localhost:3000',
  HOST_EMAILS: 'A@Example.com, b@example.com',
  BETTER_AUTH_SECRET: 'x'.repeat(32),
  DEV_LOGIN: 'true',
};

const production = {
  DATABASE_URL: 'postgresql://gatherhaus:secret@postgres:5432/gatherhaus',
  PUBLIC_ORIGIN: 'https://gather.moreiralabs.org/',
  HOST_EMAILS: 'a@example.com',
  BETTER_AUTH_SECRET: 'y'.repeat(64),
  GOOGLE_CLIENT_ID: 'id',
  GOOGLE_CLIENT_SECRET: 'secret',
  NTFY_URL: 'http://ntfy:80',
  NTFY_TOKEN: 'tk_x',
  TURNSTILE_SITE_KEY: 'site',
  TURNSTILE_SECRET_KEY: 'secret',
};

describe('parseEnv', () => {
  it('accepts a local dev setup with dev login and no Google client', () => {
    const env = parseEnv(local);
    expect(env.isLocal).toBe(true);
    expect(env.DEV_LOGIN).toBe(true);
    expect(env.HOST_EMAILS).toEqual(['a@example.com', 'b@example.com']);
  });

  it('accepts a complete production setup and trims the trailing slash', () => {
    const env = parseEnv(production);
    expect(env.isLocal).toBe(false);
    expect(env.PUBLIC_ORIGIN).toBe('https://gather.moreiralabs.org');
    expect(env.DEV_LOGIN).toBe(false);
  });

  it('refuses dev login on a public origin', () => {
    expect(() => parseEnv({ ...production, DEV_LOGIN: 'true' })).toThrow(/DEV_LOGIN/);
  });

  it('refuses plain http on a public origin', () => {
    expect(() =>
      parseEnv({ ...production, PUBLIC_ORIGIN: 'http://gather.moreiralabs.org' }),
    ).toThrow(/PUBLIC_ORIGIN/);
  });

  it('requires Google credentials unless dev login is on', () => {
    expect(() => parseEnv({ ...local, DEV_LOGIN: 'false' })).toThrow(/GOOGLE_CLIENT_ID/);
  });

  it('requires ntfy and Turnstile on a public origin', () => {
    expect(() => parseEnv({ ...production, NTFY_TOKEN: '', TURNSTILE_SECRET_KEY: '' })).toThrow(
      /NTFY_TOKEN[\s\S]*TURNSTILE_SECRET_KEY/,
    );
  });

  it('rejects short secrets and empty allowlists', () => {
    expect(() => parseEnv({ ...local, BETTER_AUTH_SECRET: 'short' })).toThrow(/BETTER_AUTH_SECRET/);
    expect(() => parseEnv({ ...local, HOST_EMAILS: ' , ' })).toThrow(/HOST_EMAILS/);
  });
});
