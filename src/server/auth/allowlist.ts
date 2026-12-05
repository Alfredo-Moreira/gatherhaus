/** Host access is an email allowlist (ADR-0006). Comparison is case-insensitive. */
export function isHostEmail(
  email: string | null | undefined,
  hostEmails: readonly string[],
): boolean {
  if (!email) return false;
  return hostEmails.includes(email.trim().toLowerCase());
}
