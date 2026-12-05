# 0008. AI-generated theme art and music, committed with provenance

- **Status:** Accepted
- **Date:** 2026-12-04
- **Deciders:** Owner

## Context and problem statement

Themes should feel illustrated and alive, with backgrounds, ornaments, short video loops and their own music. Where do those assets come from, and where do they live?

## Decision drivers

- A distinct look for each theme without commissioning art.
- No licensing worries for music.
- Assets must ship inside the image (the NAS doesn't build, and themes are code).
- Mobile performance budgets.
- The owner's Claude setup already has OpenArt, Runway and Suno connectors.

## Considered options

1. **Code plus AI-generated art (OpenArt/Runway) and music (Suno)**
2. Purely procedural (CSS/SVG/canvas/WebGL only)
3. Code plus the host's own photos only

## Decision outcome

Chosen option: **code plus AI-generated art and music**. The `/new-theme` skill can:
- generate still art with OpenArt (backgrounds, ornaments, textures; transparent cut-outs through Runway background removal)
- generate optional short video loops with Runway
- generate a loopable instrumental track with Suno

All assets are optimized and committed in `src/themes/<slug>/assets/`. Each one is recorded in `assets/provenance.json` (tool, model, prompt, date, source id) and summarized in the theme README.

Procedural effects stay the default for motion. Generated media is for texture and character.

### Consequences

- **Good:** each theme has its own visual identity and soundtrack.
- **Good:** provenance makes assets reproducible and auditable.
- **Bad:** generation costs credits. The skill reports credits used and asks before generating video.
- **Bad:** the repo grows. Budgets: images AVIF/WebP, music ≤ 1.5 MB, video loops ≤ 3 MB, about 6 MB per theme in total ([theme-system.md](../../themes/theme-system.md#budgets)). Revisit with Git LFS if the repo goes over about 500 MB.
- **Bad:** whether AI output can be used commercially depends on each provider's plan terms. That's fine for private household use; recheck if gatherhaus ever goes public.

## More information

The workflow is in [new-theme-skill.md](../../themes/new-theme-skill.md).
