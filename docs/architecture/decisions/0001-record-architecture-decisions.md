# 0001. Record architecture decisions

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** Owner

## Context and problem statement

gatherhaus will be built across many sessions, a lot of it by Claude Code and project skills. Decisions made in conversation get lost unless they're written down somewhere both people and agents read.

## Decision drivers

- Agents (and future us) need to know *why*, not only *what*.
- It should match the sibling projects (hybridx, nos_raiz), which already use MADR ADRs.

## Considered options

1. MADR ADRs in `docs/architecture/decisions/`
2. A single decisions section in the README
3. No formal record

## Decision outcome

Chosen option: **MADR ADRs**, because it's already the convention across the owner's projects and the `adr` skill supports it.

### Consequences

- **Good:** decisions are searchable and linkable from CLAUDE.md and the docs.
- **Bad:** a little overhead per decision.

## More information

The index is in [README.md](README.md). The PRD decision log links to the ADRs.
