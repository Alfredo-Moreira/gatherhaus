# 0006. Google sign-in with an email allowlist for hosts

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** Owner

## Context and problem statement

Two people (the owner and the primary host) manage events. How do they sign in to the host side, which is on the public internet?

## Decision drivers

- No passwords to manage or forget.
- Adding a co-host later should be trivial.
- Works smoothly on Android, including the installed PWA.
- Precedent: nos_raiz ADR-0008 (OAuth-only, Google first). BeyondBoundsFitness uses Better Auth.

## Considered options

1. **Google OAuth via Better Auth, with an `HOST_EMAILS` allowlist**
2. Local accounts with passkeys or passwords
3. Cloudflare Access on `/host` with no auth code in the app

## Decision outcome

Chosen option: **Google OAuth via Better Auth with an allowlist**.
- Sign-in is refused (no account is created) unless the verified Google email is in `HOST_EMAILS`.
- Every `/host/**` route, host Server Action and `/themes/*/preview` checks the session.

### Consequences

- **Good:** no credential storage, and both hosts already have Google accounts.
- **Good:** adding a co-host is one env change and a redeploy.
- **Bad:** needs a Google Cloud OAuth client with `https://gather.moreiralabs.org` as an authorized redirect origin.
- **Bad:** sign-in depends on Google being available.

## More information

Cloudflare Access on `/host` stays an optional extra layer of defense. It must never be applied to `/i/`, `/o/`, `/media/` or the OG image routes.
