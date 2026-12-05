import { createHash, randomBytes } from 'node:crypto';

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
/** 62^22 > 2^128, so 22 characters always hold 16 bytes. */
export const TOKEN_LENGTH = 22;
export const TOKEN_PATTERN = /^[0-9A-Za-z]{22}$/;

function toBase62(bytes: Uint8Array): string {
  let value = BigInt(`0x${Buffer.from(bytes).toString('hex') || '0'}`);
  let out = '';
  while (value > 0n) {
    out = ALPHABET[Number(value % 62n)] + out;
    value /= 62n;
  }
  return out.padStart(TOKEN_LENGTH, '0');
}

/** A 128-bit random invite or open-link token, base62 (ADR-0005). */
export function generateToken(): string {
  return toBase62(randomBytes(16));
}

/**
 * A stable token derived from a label. Only for seeded dev data, so links survive a reseed;
 * never use it for real invitations.
 */
export function deterministicToken(label: string): string {
  return toBase62(createHash('sha256').update(`gatherhaus-dev:${label}`).digest().subarray(0, 16));
}
