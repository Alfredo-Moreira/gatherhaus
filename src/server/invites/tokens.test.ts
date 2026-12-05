import { describe, expect, it } from 'vitest';
import { deterministicToken, generateToken, TOKEN_PATTERN } from './tokens';

describe('generateToken', () => {
  it('is 22 base62 characters', () => {
    for (let i = 0; i < 200; i++) expect(generateToken()).toMatch(TOKEN_PATTERN);
  });

  it('does not repeat', () => {
    const tokens = new Set(Array.from({ length: 5000 }, generateToken));
    expect(tokens.size).toBe(5000);
  });
});

describe('deterministicToken', () => {
  it('is stable per label and distinct across labels', () => {
    expect(deterministicToken('holiday/silvas')).toBe(deterministicToken('holiday/silvas'));
    expect(deterministicToken('holiday/silvas')).not.toBe(deterministicToken('holiday/okafors'));
    expect(deterministicToken('holiday/silvas')).toMatch(TOKEN_PATTERN);
  });
});
