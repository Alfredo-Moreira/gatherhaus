# `/new-theme` skill blueprint

**Status:** Blueprint (2026-12-04). The skill gets built in roadmap milestone M3, as `.claude/skills/new-theme/`.

The skill turns a description like *"something cozy for a holiday dinner, snowy, warm lights, a bit magical"* into a finished, tested, reviewed theme in `src/themes/<slug>/`, ready for the host to preview on her phone. It's the main way the theme library grows ([ADR-0004](../architecture/decisions/0004-code-themes-own-the-experience.md)).

## Modes

| Invocation | Does |
| --- | --- |
| `/new-theme <description>` (with optional inspiration images attached or as paths) | Creates a new theme as `status: 'draft'` |
| `/new-theme revise <slug> <feedback>` | Changes an existing theme from the host's feedback, applying the [versioning rule](theme-system.md#registry-and-lifecycle) |
| `/new-theme promote <slug>` | Runs the full gates again, then sets `status: 'stable'` |

## Workflow

### 0. Load context
- Make sure the dev stack is up (`make up`, [ADR-0010](../architecture/decisions/0010-docker-only-development.md)). Everything below runs in its containers.
- Read [theme-system.md](theme-system.md), [starter-themes.md](starter-themes.md) and `src/themes/registry.ts` (existing slugs and occasions).
- Read the index in `src/invite-kit/fx/` so existing effects get reused.
- Derive a slug that isn't taken.

### 1. Brief (a short grill)
Ask **at most 5 questions** (AskUserQuestion), covering only what the description didn't already make clear:
- Occasion and **mood words** (3–5)
- **Structure:** envelope or reveal, scroll story, single stage, or 3D scene
- **Signature moment:** the one thing guests will remember
- **Motion intensity:** subtle, lively or maximal
- **Music vibe**
- **Knobs** the host should control

Then propose **2–3 concept directions**, each a paragraph describing the signature moment, and let the owner pick one or blend them.

### 2. Write the brief
Create `src/themes/<slug>/README.md` with:
- concept and mood
- structure and signature moment
- palette (hex) and typography (font pairing)
- motion language (easing, tempo, what moves, what stays still)
- reduced-motion variant
- knobs
- asset list with budgets
- music brief

This is the spec the implementation is checked against.

### 3. Assets
1. **Plan:** list every asset with format, dimensions and budget. Show the expected credit cost, and **ask before generating video**.
2. **Images with OpenArt:**
   - Use one shared style prefix per theme so the images look like a set.
   - No text in the images, and no real people, brands or copyrighted characters.
   - Make transparent cut-outs with Runway background removal.
3. **Video loops (optional) with Runway:** at most 8 s, seamless, muted. Only when a loop beats a procedural effect.
4. **Music with Suno:** instrumental, 60–90 s, loopable, matching the music brief. Pick the best of 2 takes.
5. **Optimize:**
   - `sharp`: AVIF + WebP at 640/1080/1600 widths
   - `ffmpeg`: 128 kbps mp3/ogg, webm/mp4 at ≤ 3 MB with a poster frame
6. **Record provenance:** add every file to `assets/provenance.json` and report the credits used.

### 4. Scaffold
Copy `src/themes/_template/` and fill in `manifest.ts` (palette, knobs with defaults, audio), `fonts.ts` and the registry entry.

### 5. Implement
- Build `Experience.tsx` to the brief. Load the design and motion skills (see [skills used](#skills-it-leans-on)) before writing UI code.
- Order of work:
  1. layout and typography, static, all states
  2. intro and signature moment
  3. RSVP interactions and confirmation celebration
  4. ambient motion and audio
  5. reduced-motion pass
- Reuse `invite-kit/fx` first. If a new effect is generic, add it to `fx/` with a unit test and say so in the summary.
- Build `og.tsx`.

### 6. Verify
- Run `make check` and the contract suite for the theme in the `playwright` service. All of it must pass.
- Point a seeded event at the new theme (`themeSlug` in `src/server/dev/seed-data.ts`, then `make reset`) and open its invites from `/dev`. That covers every state against real data, not only fixtures.
- Do a performance trace with Playwright on a throttled mobile profile: LCP, long tasks during the intro, JS and asset sizes against the [budgets](theme-system.md#budgets).
- Capture:
  - screenshots of every fixture at 412×915 and 1440×900
  - a **video of the intro → RSVP → confirmation** at 412×915

### 7. Self-review (up to 3 rounds)
- Look at the screenshots and intro frames and critique them against the brief and against `review-animations`, `design-taste-frontend` and `web-design-guidelines`:
  - hierarchy and readability over the art
  - whether the motion has purpose and the timing feels good
  - whether the signature moment lands
  - consistency between states
- Fix, then verify again.

### 8. Hand off
Report:
- a summary of the concept
- preview URLs: `http://localhost:3000/themes/<slug>/preview?state=fresh` and the seeded invite links from `/dev`. For the host's phone: `DEV_BIND=0.0.0.0` and `DEV_LAN_HOSTS=<Mac's LAN IP>` in `.env`, `make up`, then `http://<Mac's LAN IP>:3000/…`
- the paths to the screenshots and intro video
- the credits used
- any new `fx/` additions
- open questions

The theme stays `draft` until `/new-theme promote`. **Never commit without asking.**

## Quality gates (all required before `promote`)

- [ ] All contract tests pass for every fixture, at both viewports, with reduced motion on and off
- [ ] No full address in open-link HTML or OG images
- [ ] RSVP can be reached within one tap or scroll after the intro. The intro can be skipped and lasts at most 6 s
- [ ] Return visits get the short intro
- [ ] The reduced-motion variant is reviewed and still looks intentional
- [ ] Audio is off by default and the toggle is visible
- [ ] JS, asset sizes and LCP are within budget
- [ ] No serious axe violations. Text contrast is AA at rest
- [ ] `provenance.json` covers every generated or sourced asset
- [ ] README brief and changelog are up to date
- [ ] The host has seen the preview on her phone and approved it

## Guardrails

- Only touch `src/themes/<slug>/`, `src/themes/registry.ts` and new files in `src/invite-kit/fx/`. Never edit another theme or change invite-kit APIs. If an API change is needed, stop and propose it.
- Apply the versioning rule when revising a theme used by an upcoming published event: changes must be backward-compatible, or the theme gets forked to `<slug>-v2`.
- Generated media: no text in images, no real people, no brands or copyrighted characters, no artist-name style prompts.
- Ask before every paid video generation and before anything expected to use more than about 50 credits in total.

## Skills it leans on

These get confirmed in the skills phase:
- **Design:** `frontend-design`, `design-taste-frontend`/`taste-skill`, `web-design-guidelines`, `accessibility`
- **Motion:** `emil-design-eng`, `emilkowalski-motion`, `motion`/`framer-motion-animator`, `gsap-*`, `threejs-*`, `choreograph`
- **Review:** `review-animations`, `animation-performance`
- **Connectors:** OpenArt, Runway, Suno

A companion **`/review-theme <slug>`** skill runs steps 6–7 on their own. Use it after manual edits or before promoting.
