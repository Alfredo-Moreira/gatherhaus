import { describe, expect, it } from 'vitest';
import { isHostEmail } from './allowlist';

describe('isHostEmail', () => {
  const hosts = ['a@example.com', 'b@example.com'];

  it('matches allowlisted emails case-insensitively', () => {
    expect(isHostEmail('A@Example.com', hosts)).toBe(true);
    expect(isHostEmail(' b@example.com ', hosts)).toBe(true);
  });

  it('rejects everything else', () => {
    expect(isHostEmail('c@example.com', hosts)).toBe(false);
    expect(isHostEmail('', hosts)).toBe(false);
    expect(isHostEmail(null, hosts)).toBe(false);
    expect(isHostEmail(undefined, hosts)).toBe(false);
  });
});
