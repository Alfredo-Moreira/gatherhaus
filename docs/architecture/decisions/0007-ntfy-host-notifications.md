# 0007. Self-hosted ntfy for host notifications

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** Owner

## Context and problem statement

The host wants to know right away when someone RSVPs, without checking the dashboard. Nothing in the home lab sends notifications today. How should RSVP alerts reach the hosts' phones?

## Decision drivers

- Instant push to two **Android** phones.
- No reliance on email.
- Reusable by other home-lab apps.
- Runs on the NAS and is reachable off the home network.

## Considered options

1. **Self-hosted ntfy** on the NAS, exposed through the tunnel
2. Web Push from the gatherhaus PWA
3. Email through a Gmail app password
4. Dashboard only

## Decision outcome

Chosen option: **self-hosted ntfy**, deployed on the NAS as its own container (`ntfy`):
- It is published as `ntfy.moreiralabs.org` through the tunnel and Zoraxy, so phones can subscribe from anywhere.
- `auth-default-access: deny-all`. Each host has a ntfy user with read access to `gatherhaus-rsvps`, and gatherhaus has a write-only access token.
- gatherhaus publishes to `http://ntfy:8080/gatherhaus-rsvps` over `internal_public_apps`, through a `Notifier` interface: `NtfyNotifier` in production, `ConsoleNotifier` in development and tests. That's the same pattern as BusGuardian's `Mailer`.
- Both phones are Android, so no iOS `upstream-base-url` relay is needed. Add one if an iPhone ever joins.

### Consequences

- **Good:** instant, free, private, and other home-lab apps can use it too (backup alerts, health alerts).
- **Good:** notification clicks deep-link into the event dashboard.
- **Bad:** one more service on the NAS and one more app on each phone.
- **Bad:** if the NAS is down, notifications stop too. That's acceptable, because RSVPs are down as well.

## More information

Setup steps are in the [deployment doc](../../operations/deployment.md#ntfy). Notification failures are logged and never fail an RSVP.
