---
name: Bounty Operator
description: "A scanner screen: white ground, blue-black ink, translucent blue for what a thing is made of, and one orange for the finding."
colors:
  # The page (:root and .theme-light)
  bg: "#ffffff"
  surface: "#f3f7fc"
  surface-2: "#e9f0f9"
  line-control: "#6d7f9c"
  text: "#0a1730"
  muted: "#45546e"
  placeholder: "#5b6a84"
  accent: "#0b4bc2"
  accent-hover: "#08388f"
  btn-primary-bg: "#0a1730"
  btn-primary-hover: "#0b4bc2"
  btn-primary-ink: "#ffffff"
  focus: "#0b4bc2"
  scan-ground: "#eff4fa"
  scan-soft: "#cfe0f6"
  scan-line: "#8db3e6"
  scan-fill: "#2f74d8"
  scan-edge: "#0b2f7d"
  flag: "#ff7a1a"
  flag-edge: "#c84400"
  flag-soft: "#ffe6d4"
  flag-ink: "#a83c00"
  count-crit: "#7f2c00"
  count-high: "#c04400"
  count-med: "#f0721c"
  count-low: "#f5a05c"
  observed: "#0c6b3c"
  gap: "#7d5600"
  sev-crit: "#b4300a"
  sev-high: "#9a4a00"
  sev-med: "#745a00"
  sev-low: "#1c5aa8"
  sev-info: "#4a5a75"
  danger: "#b3261e"
  brand-tile: "#0a1730"
  brand-glyph: "#ffffff"
  brand-slash: "#ff7a1a"
  # On ink (.theme-dark): the footer
  bg-ink: "#0a1730"
  surface-ink: "#13233f"
  text-ink: "#f3f7fd"
  muted-ink: "#aebcd6"
  accent-ink: "#9cc3ff"
  flag-on-ink: "#ff8a33"
typography:
  headline-page:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.125rem, 1.45rem + 2.9vw, 3.75rem)"
    fontWeight: 560
    fontStretch: "112%"
    lineHeight: 1.04
    letterSpacing: "-0.028em"
  headline-section:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.625rem, 1.25rem + 1.6vw, 2.5rem)"
    fontWeight: 560
    fontStretch: "112%"
    lineHeight: 1.1
    letterSpacing: "-0.022em"
  headline-sub:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.125rem, 1.05rem + 0.3vw, 1.3125rem)"
    fontWeight: 620
    lineHeight: 1.3
  lede:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.0625rem, 1rem + 0.3vw, 1.25rem)"
    lineHeight: 1.5
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  code:
    fontFamily: "'Red Hat Mono', ui-monospace, 'Cascadia Mono', 'SF Mono', Menlo, Consolas, monospace"
    fontSize: "0.8125rem"
rounded:
  chip: "3px"
  control: "6px"
  card: "8px"
spacing:
  base: "4px"
  steps: "4, 8, 12, 16, 24, 32, 48, 72, 96, 112"
  wrap: "80rem"
  tap: "2.75rem"
motion:
  ease-out: "cubic-bezier(0.22, 1, 0.36, 1)"
  ease-snappy: "cubic-bezier(0.23, 1, 0.32, 1)"
  fast: "140ms"
  ui: "200ms"
  dialog: "220ms"
  panel: "320ms"
---

# Design system: Bounty Operator

The source of every value is Section 1 of `web/public/css/base.css`. Components
and their markup are in `web/site/COMPONENTS.md`. To see them all, build with
`--dev` and open `/_kit`.

## The idea

The bugs that matter sit where two correct parts disagree. So the site works
like a scanner: it shows what a thing is made of, and lights the place where the
parts do not match.

- **Show the evidence.** Each picture is a real finding from a published report,
  drawn from its own numbers. Nothing on a page is decoration.
- **Make it countable.** 1,000 shares of room, 100 percent of a balance, 15 valid
  reports: one square each, so a reader can check the size with their own eyes.
- **One thing lit.** The finding is orange. If two things on a screen are orange,
  one of them is wrong.

## Colour

| Colour | Means |
|---|---|
| White and pale blue | The ground. Cards sit on it with a hairline and barely a shadow. |
| Blue-black ink | Text, and the one main button. |
| Translucent blue | What a thing is made of: letters, bytes, days, reports. |
| Strong blue | Something to press: links, focus, the current step. |
| Orange | The finding, and the slash in the mark. Never a button, never a heading. |
| Green | A check that passed. |
| Ochre | A gap: something not yet proven. |

Severity has its own four inks for labels (`--sev-*`), and four steps of the
same orange where findings are counted (`--count-*`), darkest for the worst.
Every text colour passes WCAG 2.2 AA on the ground it is used on.

There is one look. Nothing follows the system's dark mode. `.theme-dark` holds
the same names for the one place set on ink, the footer.

## Type

Two families, both self-hosted under the SIL Open Font License: 112 KB together.

- **Archivo** for everything that is read. It has a width axis: `h1` and `h2` are
  set wide (112%, weight 560), the rest at text width.
- **Red Hat Mono** for code, file references, hashes and anything a reader has to
  check character by character. Ligatures are off, so `!=` stays two characters.

Headings are sentence case. There are no small capital labels above them, no
section numbers, and no text under 12px.

## Shape and space

Radii are small: 3px on a chip, 6px on a control, 8px on a card. Lines are 1px.
Spacing runs on a 4px base. The page is 80rem wide with equal edges. On a touch
screen every control is at least 44px tall.

Every inner page opens the same way: a pale band with the trail, one `h1`, one
lead paragraph and up to two actions. It ends on one closing band and the footer.

## The pictures of evidence

They are built by `web/site/exhibits.mjs` from the numbers in
`web/site/evidence.mjs`, as text and CSS squares: no canvas, no image file, no
library. They read in full with scripts off.

- **The name** (home page): the same ENS name as the page shows it and as the
  wallet signs it, with the hidden character lit.
- **Squares**: shares, percents, bytes, working days or reports, with the ones
  that matter lit. `web/tests/evidence.test.mjs` holds each count to its report.
- **The report slip** (`/workbench`): a draft's claim next to what the code supports.

## Motion

Motion explains one thing: the scan crossing the name, and the squares filling in
the order things happened. Rows and panels enter with a short rise. Nothing else
moves by itself.

Every rule waits for `:root[data-motion="on"]`. `/theme.js` sets it before the
first paint from the system setting, and the footer has a button to pause or play
it. With motion off, each picture shows its finished state.

## The mark

`b/` on an ink tile: a white letter and an orange slash. The slash is the same
finding orange. The paths live in `web/site/components.mjs` (`BRAND_MARK`).
`scripts/build-icons.mjs` writes the favicon and the home-screen icons from them,
and `web/site/social/render.mjs` writes the 1200 × 630 share picture.

Spec, the mascot of the earlier site, is retired. `docs/spec-brand.md` says where
its files are.

## Words

Plain and short. Say what is sold, what it costs and what was found. A claim is
either linked to its public source or left out. A heading names a thing. A button
is a verb and an object. No exclamation marks, no em dashes in running text, no
hedges, no invented customers or numbers.

## What the tests hold

- No raw colour outside Section 1 of `base.css` and the print rules. The two
  palettes carry the same names in the same order.
- No inline style or script, no origin but our own, no `innerHTML`.
- No motion outside the switch, and no text hidden until a scroll.
- The page head and the closing band are styled in `base.css` only.
- Every quote and every number on the evidence pictures matches its report.
