# Starter themes

**Status:** Code-only drafts built (2026-12-05), waiting for the host's review. Each brief is the input to a `/new-theme` run. The skill's grill step can refine it, but it shouldn't need to start from scratch.

The drafts were built by hand to the [skill blueprint](new-theme-skill.md) so the hosts could react to real pages before the skill exists. They are procedural only (CSS, SVG, canvas, WebGL): **no AI art or music yet**, so nothing has been spent. Each theme's `README.md` lists where the draft differs from its brief. See them at `/dev` → Theme previews.

Suggested build order:
1. **Elegant Soirée:** the most versatile and exercises the full contract without WebGL.
2. **Holiday Glow:** exercises the WebGL path and its fallback.
3. **Birthday Bash**
4. **Backyard Summer**

Swap the order if a real event comes up.

---

## 1. Elegant Soirée (`elegant-soiree`)

- **Occasions:** dinner party, anniversary, engagement, shower, any "dress nicely" evening
- **Mood:** refined, romantic, candlelit, hushed anticipation
- **Structure:** envelope reveal → letter → single scrolling card
- **Signature moment:**
  1. A linen-textured envelope rests in soft candlelight with a wax seal carrying the host's monogram.
  2. Tapping cracks the seal: a short particle burst of wax flecks and a subtle haptic-feel bounce.
  3. The flap opens and the letter slides up and unfolds into the invitation.
- **Ambient:** gold-foil type shimmers following pointer or device tilt. A slow candlelight vignette flicker.
- **RSVP yes:** gold dust drifts down and "See you there" draws itself in a script stroke.
- **Palette direction:** ivory paper, deep forest green or burgundy, warm gold foil
- **Typography:** high-contrast display serif for titles, a refined script for small accents only, a clean serif or sans for details
- **Motion language:** slow, weighted, eased (long ease-out curves), nothing bouncy except the seal crack
- **Reduced motion:** the envelope is shown already opened, and the card fades in with a static foil gradient
- **Assets:**
  - linen and paper textures
  - envelope pieces (cut-outs)
  - wax seal base (cut-out). The monogram is rendered as text on top
  - candlelight bokeh
- **Music:** solo piano or string quartet, slow, intimate
- **Knobs:**
  - `envelopeColor` (ivory / sage / midnight / burgundy)
  - `foil` (gold / silver / rose gold)
  - `monogram` (text, 1–2 chars)
  - `intro` (toggle)

---

## 2. Holiday Glow (`holiday-glow`)

- **Occasions:** holiday party, winter dinner, cookie swap, New Year's
- **Mood:** cozy, magical, warm inside while it's cold out
- **Structure:** 3D stage → scrolling frosted cards
- **Signature moment:**
  1. A glass **snow globe** (React Three Fiber) holds a tiny glowing house. Guests can drag it to rotate, and a tap or a shake of the phone swirls the snow.
  2. The event title floats inside the globe's glow.
  3. Scrolling down tilts the camera through the snow to frosted-glass cards holding the details.
  4. Fairy lights strung across the top flicker on one by one as you scroll.
- **RSVP yes:** every light flares to full warmth and the snow swirls up in a burst
- **Fallback:** for no WebGL, low power, `saveData` or reduced motion, an illustrated globe still with CSS snow (or no snow when motion is reduced)
- **Palette direction:** midnight blue, warm amber, cranberry, cream
- **Typography:** soft, characterful serif display + clean sans
- **Motion language:** floaty, gentle drift, sparkle, with a playful spring when the globe is shaken
- **Assets:**
  - environment/background art for behind the globe
  - frost overlay texture
  - fallback globe illustration
  - house model (low-poly, built in code or as a small glTF ≤ 300 KB)
- **Music:** celesta and soft jazz piano waltz, fireside warmth
- **Knobs:**
  - `accentColor`
  - `snow` (none / gentle / blizzard)
  - `tagline` (text)
  - `intro` (toggle)

---

## 3. Birthday Bash (`birthday-bash`)

- **Occasions:** birthdays (kids or adults), milestone celebrations
- **Mood:** loud, joyful, bold, a little chaotic in the best way
- **Structure:** single stage with kinetic type → bouncy scroll sections
- **Signature moment:**
  1. Balloons rush up from the bottom and pop one by one to reveal the honoree's name in huge kinetic type.
  2. The age number spins in like a slot machine.
  3. Details sit on sticker-like cards that wobble when touched.
- **RSVP yes:** a **confetti cannon** fires from both bottom corners, plus a balloon pop sequence
- **Palette direction:** a saturated pop palette by default (hot pink, electric blue, sunny yellow), with presets via knob
- **Typography:** chunky rounded display + friendly geometric sans
- **Motion language:** springy and overshooting, with squash and stretch. Fast in, settle with a bounce
- **Reduced motion:** static balloons and stickers. Confetti becomes a one-frame burst illustration that fades in
- **Assets:**
  - balloon set (cut-outs, several colors)
  - sticker shapes
  - streamer textures
  - Confetti is procedural (`fx/Confetti`)
- **Music:** upbeat funk/disco-pop instrumental, short loop
- **Knobs:**
  - `palette` (pop / pastel / neon)
  - `honoree` (text)
  - `age` (number, optional)
  - `confetti` (light / party / absurd)
  - `intro` (toggle)

---

## 4. Backyard Summer (`backyard-summer`)

- **Occasions:** BBQ, pool day, garden party, summer evening
- **Mood:** relaxed, golden-hour warmth, easy
- **Structure:** a scroll story driven by time of day
- **Signature moment:** scrolling moves the sky from bright afternoon to golden hour to sunset to dusk (GSAP ScrollTrigger over layered parallax illustrations).
  - At dusk, **string lights flicker on** bulb by bulb and fireflies drift up.
  - Details appear on hand-made paper cards pinned to a fence.
- **RSVP yes:** every string light pops on together with a warm bloom, and the fireflies swarm briefly into a heart
- **Palette direction:** sky blue → tangerine → sunset pink → dusk purple, with lime-leaf accents
- **Typography:** warm, friendly serif + hand-drawn accent marks
- **Motion language:** smooth scroll-linked parallax, lazy floating, soft glows
- **Reduced motion:** a fixed golden-hour scene, lights already on, no parallax
- **Assets:**
  - parallax layers (sky gradient is procedural; trees, fence, lawn and table as cut-outs)
  - paper card textures
  - String lights and fireflies are procedural
- **Music:** warm acoustic guitar, lo-fi, unhurried
- **Knobs:**
  - `accentColor`
  - `fireflies` (toggle)
  - `tagline` (text)
  - `intro` (toggle)
