---
name: Bounty Operator
description: "Architectural still life: stone in daylight and obsidian at night, one acid green light, and orange only where the bug is."
colors:
  # On stone (.theme-light)
  bg: "#f4f3ee"
  surface: "#eceae2"
  surface-2: "#e4e1d7"
  text: "#111310"
  muted: "#595952"
  accent: "#183610"
  accent-solid: "#c8ff2e"
  on-accent: "#111310"
  focus: "#183610"
  bug: "#ff5a1f"
  bug-ink: "#b83605"
  bug-solid: "#ff6a33"
  observed: "#14693e"
  gap: "#7d5700"
  sev-crit: "#b33315"
  sev-high: "#9c4a14"
  sev-med: "#7c5800"
  sev-low: "#1d5394"
  sev-info: "#4b5565"
  danger: "#b33315"
  # On obsidian (:root and .theme-dark)
  bg-night: "#121411"
  surface-night: "#181b16"
  surface-2-night: "#1f231c"
  text-night: "#f4f3ee"
  muted-night: "#a3a198"
  accent-night: "#c8ff2e"
  accent-solid-night: "#c8ff2e"
  on-accent-night: "#111310"
  focus-night: "#c8ff2e"
  bug-night: "#ff5a1f"
  bug-ink-night: "#ff7a47"
  bug-solid-night: "#ff6a33"
  observed-night: "#5ce099"
  gap-night: "#e5b869"
  sev-crit-night: "#f26b4e"
  sev-high-night: "#e5a872"
  sev-med-night: "#e5b869"
  sev-low-night: "#8fb4db"
  sev-info-night: "#a3a198"
  danger-night: "#f26b4e"
typography:
  display:
    fontFamily: "Archivo, Geist, ui-sans-serif, system-ui, sans-serif"
    fontWeight: 700
    fontStretch: "90% to 92%"
    lineHeight: 0.96
    letterSpacing: "-0.032em"
  body:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.6
  code:
    fontFamily: "'Geist Mono', ui-monospace, 'Cascadia Mono', 'SF Mono', Menlo, Consolas, monospace"
    fontSize: "0.8125rem"
rounded:
  chip: "2px"
  control: "4px"
  card: "16px"
  pill: "999px"
spacing:
  base: "4px"
  steps: "4, 8, 12, 16, 24, 32, 48, 72, 96, 112"
  wrap: "80rem"
  tap: "2.75rem"
motion:
  ease-silk: "cubic-bezier(0.16, 1, 0.3, 1)"
  ui: "280ms"
  reveal: "820ms"
---

# Design system: Bounty Operator

The source of every value is Section 1 of `web/public/css/base.css`. Components
and their markup are in `web/site/COMPONENTS.md`. To see them all, build with
`--dev` and open `/_kit`.

## The idea

From the outside it looks fine. Every part passes its own check. The bug is where
two parts meet. The site shows that with real-looking things: a stone and titanium
vault that opens as you scroll, and one object for each of four published bugs.

- **An object explains something.** A visitor reads the title and sees that same
  thing happen within three seconds. If it needs a paragraph, it is the wrong
  object. No crystals, no networks of dots, no decoration.
- **Alive, never busy.** One thing moves on a screen, for a reason. Motion is on
  for everyone, and a button in the footer pauses it.
- **Sharp.** A picture is never shown larger than it was rendered, a film shows one
  whole picture at a time and never two mixed, and nothing that matters is out of
  focus.
- **One thing lit.** Orange is the bug. If two things on a screen are orange, one
  of them is wrong.

## Colour

| Colour | Means |
|---|---|
| Stone | The ground by day. |
| Obsidian | The ground by night: how the work is done, and the end of a page. |
| Acid green | The light and the main button. On stone, words and numbers in this colour are a deep green. |
| Orange | The bug. Never a button for anything else, never decoration. |
| Emerald | A check that passed. |
| Amber | A gap: something not yet proven. |

Severity has its own inks for labels (`--sev-*`). Beads of glass count things:
`--bead-*`. Every text colour passes WCAG 2.2 AA on the ground it is used on.

A page is built from bands, `.theme-light` and `.theme-dark`. Each band names its
ground in `data-nav-band`, and the header follows it. Nothing follows the system's
dark mode.

## Type

All self-hosted, all under the SIL Open Font License.

- **Archivo**, narrow and bold, for headings. Set tight. No word in a heading is set
  apart in another font or colour, except the bug in orange.
- **Geist** for everything that is read.
- **Geist Mono** for code, hashes and anything checked character by character.

Headings are sentence case. No small capital labels above them, no section
numbers, no text under 12px.

## The world

The pictures and films come from our own Blender scenes: warm plaster and
travertine, brushed titanium, black metal, optical glass. By day a low sun from
the upper left with a window's shadow, by night one cool rim light.

- **The vault** (`/js/vault.mjs`): 210 pictures, and more in between where the parts
  move fast, packed by `scripts/build-film.py`,
  drawn on a canvas as the page scrolls. `web/site/scenes.mjs` says which line
  shows at which picture, and how fast the film runs (`PACE`): slow under a line,
  quicker between two. A lens shows the inside before the first scroll.
- **The objects** (`/js/objects.mjs`): one film for the bug, one for the fix, and a
  switch under the picture. The camera stands still, so two or three labels (`.tag`) can point at the
  parts. The picture and its text stand side by side, and fit one screen. On a
  phone the title is read first, then the picture, then the text. A picture is
  shown whole, never cropped.
- With motion paused, or without scripts, the vault is a row of stills with the
  same lines, and each object rests on its poster.

## The numbers

`web/site/exhibits.mjs` draws the numbers of a finding from
`web/site/evidence.mjs` as text and glass beads that can be counted. No canvas, no
image file. `web/tests/evidence.test.mjs` holds each count to its report.

## Motion

`/theme.js` sets `:root[data-motion="on"]` before the first paint unless the
visitor paused it here before. Every rule that starts an animation begins with that
selector. Words of a heading rise as it comes into view, and nothing stays hidden
if a script fails. Pages cross-fade where the browser can.

## The mark

`b/` on an obsidian tile: a bone letter and an acid green slash. The paths live in
`web/site/components.mjs` (`BRAND_MARK`). `scripts/build-icons.mjs` writes the
favicon and the home-screen icons, and `web/site/social/render.mjs` the 1200 × 630
share picture.

Spec, the mascot of the earlier site, is retired. `docs/spec-brand.md` says where
its files are.

## Words

The pages that sell the audit speak as Tradi3 does: “I read your code”, in whole
sentences with their “and”, “so” and “but”. No slogans, no pairs of short sentences
set against each other (“X does this. Y does that.”), no headline that needs the
text under it to make sense. Say what is sold, what it costs and what was found. A
claim is either linked to its public source or left out. A heading names a thing. A
button is a verb and an object. No exclamation marks, no em dashes in running text, no
hedges, no invented customers or numbers.

## What the tests hold

- No raw colour outside Section 1 of `base.css` and the print rules. The two
  palettes carry the same names in the same order.
- No inline style or script, no origin but our own, no `innerHTML`.
- No motion outside the switch.
- The page head and the closing band are styled in `base.css` only.
- Every quote and every number on the evidence pictures matches its report.
