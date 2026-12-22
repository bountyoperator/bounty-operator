# Components and page reference

How a page on bountyoperator.com is written and built. The look and the reasons for it are in [`DESIGN.md`](../../DESIGN.md).

Every page is generated from a module in `web/site/pages/` and styled by `web/public/css/base.css` plus the stylesheets it names. To see every component, run `node scripts/build-site.mjs --dev`, serve `web/public` and open `/_kit`.

## Rules

- Use the tokens in Section 1 of `base.css`. A new colour goes into both palettes, `:root, .theme-dark` and `.theme-light`, under the same name in the same place.
- Use the helpers in `components.mjs`. They escape text and emit the right classes.
- Put page rules in the page's own stylesheet and scope them to a class. Never style a bare element there.
- Write root-relative links with no extension and no trailing slash: `/guide`, `/services#pricing`, `/workbench?profile=report#workspace`.
- No `style="…"`, `<style>`, inline `<script>` or `on…=`. The CSP blocks them and the build fails.
- No text under 12px. Controls are 16px under 768px, so a phone does not zoom in on them.
- Touch targets are 44px. The helpers already are. The one exception is a `button.ref` inside running text.
- Never use `raw()` on anything a user, a model or a file could have written.
- Never edit a generated `.html` file. Change the module and rebuild.

## Add a page

Create `web/site/pages/<name>.mjs`. Only `path` decides the URL.

```js
import { html, sectionHeading } from '../components.mjs';
import { breadcrumbsLd } from '../layout.mjs';

export default {
  path: '/tools/report-check',
  title: 'Report check | Bounty Operator',
  description: 'Paste a draft report and see which claims have no line reference. Runs in the browser.',
  nav: 'open-source',
  styles: ['/css/tools.css'],
  scripts: ['/tools/report-check.mjs'],
  jsonld: [breadcrumbsLd([{ name: 'Tools', path: '/tools' }, { name: 'Report check', path: '/tools/report-check' }])],
  lastmod: '2026-12-22',
  body: html`<section class="section wrap">…</section>`,
};
```

| Field | Required | Meaning |
|---|---|---|
| `path` | yes | Lower-case, starts with `/`, unique. `/` → `index.html`, `/tools/x` → `tools/x.html`. |
| `title` | yes | The full `<title>`, unique. |
| `description` | yes | 50 to 160 characters. |
| `body` | yes | The result of `html\`…\``, printed inside `<main id="main">`. Exactly one `<h1>`. |
| `nav` | no | The current header link: `services`, `work`, `systems` or `open-source`. |
| `og` | no | `{ image, title, description, type, width, height, alt }`. The default picture is `/social-firm-v1.png`. |
| `styles` | no | Stylesheets loaded after `/css/base.css`. |
| `scripts` | no | Module scripts. What they import is preloaded. |
| `preload` | no | Extra `modulepreload` links, or `false` for none. |
| `jsonld` | no | Objects printed as `application/ld+json`. |
| `bodyClass` | no | Class on `<body>`. |
| `lastmod` | no | `YYYY-MM-DD`, for the sitemap. |
| `sitemap` | no | `false` keeps the page out of `sitemap.xml`. |
| `robots` | no | Robots meta content. `noindex` also drops the canonical link and the sitemap entry. |
| `skip` | no | `{ href, label }` for the skip link. |
| `overlays` | no | Printed after the footer. Put dialogs here. |
| `dev` | no | `true`: built only with `--dev`. |

A module may export an array of pages. A module with no default export is a shared helper and is skipped.

The layout adds the head, the skip link, the header, the footer and the search dialog. The header has the four links in `NAV`, search, "Request an audit" and, under 960px, a Menu button. It stays on screen, so anything else that sticks starts at `calc(var(--header-h) + var(--sp-24))`; on `/workbench` it scrolls away. `#account-button` is only on `/workbench`. The footer is dark (`.theme-dark`) and holds the motion button.

`layout.mjs` also exports the JSON-LD helpers `organizationLd()`, `websiteLd()`, `professionalServiceLd()`, `faqPageLd(items)` and `breadcrumbsLd(trail)`.

## Build

```
node scripts/build-site.mjs           # build
node scripts/build-site.mjs --dev     # also build /_kit; a link to a missing page only warns
node scripts/build-site.mjs --check   # CI: write nothing, exit 1 if web/public is out of date
```

The build writes nothing when a page breaks a rule above, repeats a `path`, `title` or `id`, loads a script, stylesheet or picture from another site, has an `<img>` without `alt`, links to a page that does not exist, or carries JSON-LD that does not parse. It only warns about a page without exactly one `<h1>` and about a `#fragment` with no matching id.

The generated files are listed in `web/site/.generated.json`. One that is no longer produced is deleted. Files the build did not write are never touched.

`scripts/build-icons.mjs` (the mark) and `web/site/social/render.mjs` (the share picture) need Playwright. Run them only when those change.

## The html template

```js
html`<p>${userText}</p>`                                        // escaped
html`<ul>${items.map((item) => html`<li>${item}</li>`)}</ul>`   // arrays join, nested html passes through
html`<p>${isNew && html`<b>New</b>`}</p>`                       // false, null and undefined print nothing
html`<a${attrs({ href, 'aria-current': current ? 'page' : null })}>…</a>`
inline('The guard on `claim` does not cover `exit`.')           // escapes, turns `spans` into <code>
```

## Layout and type

| Class | Use |
|---|---|
| `.wrap` | Page width with gutters. `.wrap--narrow` (46rem). |
| `.section` | Vertical padding. `.section--tight` for less. |
| `.stack` | A column with one gap, 16px. `.stack--8`, `.stack--12`, `.stack--24`. |
| `.cluster` | A row that wraps. `.cluster--tight`. |
| `.grid--2`, `.grid--3` | Equal columns that collapse. |
| `.split` | Two panes, side by side from 960px. |
| `.lede` `.muted` `.small` `.fine` `.meta` | Intro paragraph · secondary ink · 14px · 13px muted · 13px label. |
| `.mono` `.num` `.nowrap` | Code and hashes · tabular figures · no wrapping. |
| `.prose` | Long-form text. The plain elements inside it are styled. |
| `.visually-hidden` `.no-print` | For screen readers only · hidden on paper. |

`h1` to `h6` are styled as they are. `.h1` to `.h4` give another element that look. Give a heading's measure in `em`, not `ch`: a `ch` changes when the webfont lands.

## Parts of every page

**Page head.** The home page and the audit pages (`/services`, `/work`, `/systems`, `/open-source`, `/contact`, `/pricing`) open on a scene or a shelf from `scenes.mjs` and `world.css`. Every other page opens on `.page-head.page-field`: the trail, one `h1`, the lede, then a file line or the actions. `pageHero()`, `docHead()`, `toolHead()` and the template heads print it. Actions go in `.cluster.page-head__actions` at `size: 'lg'`. A second column puts its text in `.page-head__text`.

**Section heading.** `sectionHeading({ title, lede, id, aside })`, under a thin rule. There is no small label above a heading.

**Breadcrumbs.** `breadcrumbs([{ label: 'Bounty Operator', href: '/' }, { label: 'Tools', href: '/tools' }, { label: 'Report check' }])`. A trail of two prints nothing.

**Closing band.** `closingBand({ title, text, actions, note })`, at most one a page. The pages that open on a scene close with `finale()` instead. It builds its own buttons: the first is solid, the rest outlined, up to three.

`base.css` styles the head and the closing band. A page stylesheet may set the margin around them and nothing else; `web/tests/page-frame.test.mjs` checks it.

## Components

| Helper | Notes |
|---|---|
| `button({ label, href, variant, size, icon, iconEnd, iconOnly, block, external, disabled, id, attrs })` | Variants `primary`, `secondary` (default), `quiet`, `danger`. Sizes `sm`, `md`, `lg`. `aria-busy="true"` shows a spinner. |
| `link({ label, href, external })` | `external` opens a new tab and adds the arrow. |
| `severityChip('high')` | `critical` `high` `medium` `low` `info` `unrated` |
| `verdictChip('prove-first', { size })` | `submit` `rewrite-then-submit` `prove-first` `hold-duplicate` `drop` `fix-before-deploy` `no-blocking-issues`. `verdictLabel(id)` gives the words. |
| `statusChip('resolved')` | `proven` `needs-test` `unsupplied` `resolved` `open` `running` `queued` `done` `failed` `example` `free` `operator` |
| `chip(label, { tone, dashed })` | Tones `observed` `unproven` `ok` `danger` `neutral`. |
| `refChip('input-1/Vault.sol:60-69', { href })` | Stays on one line: the file name shortens, the line numbers do not. |
| `hashChip(sha256)` | The first 12 characters; the whole value in the title. |
| `card({ title, meta, body, foot })` | Never nest cards. |
| `kv([['Profile', 'Solidity review']])` | A key and value list. |
| `dossier({ verdict, headline, counts })`, `counts({ critical: 1 })` | The head of a review. |
| `codeBlock({ code, name, start, numbers, highlight, flag, dim, dimOthers, copy, label, wrap })` | `highlight` and `flag` take lines or `[from, to]` pairs. |
| `notice({ tone, title, body, id, live })` | Tones `info` `success` `warn` `error`. `live` prints an empty live region. |
| `table({ caption, columns, rows, dense })` | A column takes `sort`, `align: 'end'` and `mono`. |
| `stackTable({ caption, columns, rows, plain, wide })` | Turns into a list on a phone. `wide` stacks below 960px. |
| `disclosure({ summary, hint, body, open })`, `faq(items, { exclusive })` | Give the same items to `faqPageLd()`. |
| `field({ label, for, control, help, error, optional })` | With `input()`, `select()`, `textarea()`, `checkbox()`, `segmented()`. Help is always visible: there are no tooltips. |
| `tabs({ label, items })`, `stepper({ label, steps })` | The page script owns the panels and the arrow keys. |
| `progress({ label })`, `skeleton(kind, { lines })` | Show an elapsed time beside the bar. |
| `dialog({ id, title, size, body, foot })` | Sizes `sm`, `md`, `lg`. Open it with `showModal()` and put it in the page's `overlays`. |
| `icon('copy', { label })` | The names are in `ICONS`. Pass `label` when the icon is the only content of a control. |
| `brandMark()` | The `b/` mark. |

To add an icon, draw it on a 24px grid with a 1.75 stroke and round caps, add `--icon-<name>` and `.icon--<name>` beside the others in `base.css`, and add the name to `ICONS`.

The vault, the four objects and the wide pictures are in `web/site/scenes.mjs`. The evidence pictures are in `web/site/exhibits.mjs` and their numbers in `web/site/evidence.mjs`. The slips of the two saved reviews are in `web/site/slip.mjs`.

## The finding card

```js
findingCard(finding, {
  bar: { name: 'input-1/TidalStaking.sol', hash: sha256, tag: '179 lines' },
  code: { code, name: 'input-1/TidalStaking.sol', start: 60, highlight: [64], copy: true },
  reveal: true,
})
```

`finding` is what `parse.mjs` returns for one finding:

```js
{ id: 'F-1', title, severity: 'critical', basis: 'proven-in-source',
  locations: [{ label: 'input-1/TidalStaking.sol', start: 60, end: 69 }],
  impact, path: ['step', 'step'],
  counterargument: { objection, status: 'resolved' | 'open', why },
  gap: 'none' | 'one artifact' | ['artifact', 'artifact'],
  fix, test: 'code' | { …codeBlock options }, next }
```

Options: `level` (heading level of the title, `0` for a paragraph), `bar`, `code`, `rows` (which rows, in order), `reveal` (the entrance animation), `refHref` (`(ref) => url`), `id`, `className`.

The rows, in order, are `impact`, `observed`, `counter`, `gap`, `fix`, `test` and `next`. The label of `observed` is green. The label of `counter` is green when resolved and ochre while open, and `gap` is ochre. `rail(kind, body, { label, status })` prints one row for a custom card.

## What theme.js does on every page

It is loaded in `<head>` and blocks, so its marks on `<html>` are there before the first paint.

- `data-js`: scripts run, so CSS can leave room for what a script will arrange.
- `data-motion`: `on` unless the visitor paused it here before. The footer button changes it, and `motionchange` on `document` tells other code.
- `data-known`: this browser has signed in here before, so the account button reads Sign in.
- Old links to `/#workspace` and `/#account…` go on to `/workbench`.
- It wires `[data-copy]`, `[data-close-dialog]`, `[data-menu-toggle]` and `[data-motion-toggle]`.
- It counts one `page_seen`, with nothing else in the request.

## Motion

Every animation waits for `:root[data-motion="on"]`, and the still state is complete without it. `.panel-enter` fades and lifts one panel. `.stagger` does the same for the children of a list, one after another. `findingCard({ reveal: true })` draws a card row by row. The beads are played by `/js/evidence.mjs` with the Web Animations API, because the CSP blocks inline styles.

## Building the same markup from script

The app builds results with `createElement` and `textContent`. Text from a model or a file is never parsed as markup. Use the same classes as the helpers, and mind two details: a reference chip needs both inner spans (`.ref__file`, `.ref__lines`), and each `.code__line` ends with a line feed and carries its number in `data-n`. `web/public/app/ui.mjs` has the helpers.
