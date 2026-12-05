import { describe, expect, it } from 'vitest';
import { redirectToPath, safeNextPath } from './http';

describe('redirectToPath', () => {
  it('sends a relative Location so the browser keeps its own host', () => {
    const response = redirectToPath('/dev/sign-in?next=%2Fhost');
    expect(response.status).toBe(307);
    expect(response.headers.get('Location')).toBe('/dev/sign-in?next=%2Fhost');
  });

  it('refuses anything that is not a local path', () => {
    expect(() => redirectToPath('https://evil.example.com')).toThrow();
    expect(() => redirectToPath('//evil.example.com')).toThrow();
  });
});

describe('safeNextPath', () => {
  it('keeps local paths and rejects the rest', () => {
    expect(safeNextPath('/host/events?x=1')).toBe('/host/events?x=1');
    expect(safeNextPath('//evil.example.com')).toBe('/host');
    expect(safeNextPath('/\\evil.example.com')).toBe('/host');
    expect(safeNextPath('https://evil.example.com')).toBe('/host');
    expect(safeNextPath(null)).toBe('/host');
  });
});
