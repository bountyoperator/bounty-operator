// The world of the site: the vault that opens as you scroll, and the objects
// that each stand for one real bug.
//
// The pictures and films are rendered from our own Blender scenes and packed by
// scripts/build-film.py. /js/vault.mjs and /js/objects.mjs move them. Without
// those scripts, or with motion paused, every picture here is still and every
// word is on the page.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { button, cx, html } from './components.mjs';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));

/** A short hash of a file, so a changed picture or film is never read from an old cache. */
export function version(path) {
  const file = PUBLIC + path.replace(/^\//, '');
  if (!existsSync(file)) throw new Error(`${path} is not in web/public.`);
  return createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 8);
}

const packs = (size) => {
  const names = readdirSync(`${PUBLIC}film`).filter((name) => new RegExp(`^vault-${size}-\\d+\\.bin$`).test(name));
  return names.map((_, index) => version(`/film/vault-${size}-${index}.bin`)).join(' ');
};

/** The frame 'Look inside' stops at: the vault stands open, and a line is on screen. */
const OPEN_AT = 86;

/**
 * How the scroll plays the film's 210 frames: a share of the scroll in percent,
 * and the frame it has reached there. A line needs time to be read, so the film
 * runs slower under each one and quicker between them.
 */
const PACE = '0 0, 4 10, 20 37, 31 68, 50 94, 59 117, 80 157, 90 199, 100 209';

/**
 * The story, one line at a time. `from` and `to` are the pictures between which
 * a line is on screen; `still` is the picture beside it when nothing moves.
 */
const BEATS = [
  { from: 13, to: 37, side: 'start', text: 'From the outside it looks fine.' },
  { from: 68, to: 94, side: 'end', still: 'inside', alt: 'The vault without its shell: glass chambers and gear rings, with one green line of light through all of them', text: 'Each part works on its own.' },
  { from: 117, to: 157, side: 'start', bug: true, still: 'joint', alt: 'Close up, the green light misses the opening of the lower ring and burns orange on the metal', text: html`The bug is where two of them <em>meet</em>.` },
  { from: 199, to: 230, side: 'end', still: 'closed-night', alt: 'The vault closed again at night, its seams glowing faintly green', text: 'I write a test for it, and run it again after your fix.' },
];

/** The two pictures the film starts from, with their versions, so vault.mjs reads the files the page already has. */
const stills = (tail) => ['vault-day', 'vault-inside'].map((name) => `/art/${name}${tail}.webp?v=${version(`/art/${name}${tail}.webp`)}`).join(' ');

/** A window this narrow for its height gets the tall one. vault.mjs asks the same. */
const picture = (name, { alt, lazy = true, className }) => html`<picture>
      <source media="(max-aspect-ratio: 7/10)" srcset="/art/${name}-tall.webp?v=${version(`/art/${name}-tall.webp`)}">
      <img class="${className}" src="/art/${name}.webp?v=${version(`/art/${name}.webp`)}" alt="${alt}" width="1920" height="1080" decoding="async"${lazy ? html` loading="lazy"` : html` fetchpriority="high"`}>
    </picture>`;

/** The first screen and the film under it. `hero` is what stands beside the closed vault. */
export function vault({ hero, foot }) {
  return html`<section class="vault" data-vault data-nav-band="light" data-nav-bare data-pace="${PACE}" data-open-at="${OPEN_AT}" data-packs-wide="${packs('wide')}" data-packs-tall="${packs('tall')}" data-stills-wide="${stills('')}" data-stills-tall="${stills('-tall')}" aria-labelledby="hero-title">
  <div class="vault__stage">
    ${picture('vault-day', { alt: '', lazy: false, className: 'vault__still' })}
    <canvas class="vault__canvas" data-vault-canvas aria-hidden="true"></canvas>
    <div class="vault__hero theme-light" data-vault-hero="now">
      <div class="wrap vault__front">
        ${hero}
        <p class="vault__look">${button({ label: 'Look inside', href: '#inside', variant: 'secondary', icon: 'eye', attrs: { 'data-vault-open': true } })}</p>
      </div>
      <div class="wrap vault__foot">${foot}</div>
    </div>
    <ol class="vault__beats theme-dark" data-vault-lines tabindex="-1" aria-label="Inside the vault">${BEATS.map((beat, index) => html`<li${beat.still === 'inside' && html` id="inside"`} class="${cx('vault__beat', `vault__beat--${beat.side}`, beat.bug && 'vault__beat--bug', !beat.still && 'vault__beat--text')}" data-beat="before" data-from="${beat.from}" data-to="${beat.to}">
      ${beat.still && picture(`vault-${beat.still}`, { alt: beat.alt, className: 'vault__frame' })}
      <p class="vault__line">${beat.text}</p>
    </li>`)}</ol>
  </div>
</section>`;
}

/**
 * A film on its first picture. The picture is an <img>, because a poster cannot
 * wait until it is near. `sizes` says how wide it is shown, for the two smaller
 * copies of it; without it there is only the full one. `first` is the picture at
 * the top of a page, which does not wait at all.
 */
const film = ({ name, state, alt, sizes, first = false }) => {
  const at = (type, size = '') => `/film/${name}${size}.${type}?v=${version(`/film/${name}${size}.${type}`)}`;
  const smaller = sizes && html` srcset="${[800, 1200].map((wide) => `${at('webp', `-${wide}`)} ${wide}w`).join(', ')}, ${at('webp')} 1600w" sizes="${sizes}"`;
  return html`<div class="object__film"${state && html` data-state="${state}"`}>
    <img src="${at('webp')}" alt="" width="1600" height="900" decoding="async"${smaller}${first ? html` fetchpriority="high"` : html` loading="lazy"`}>
    <video${state && html` data-state="${state}"`} muted loop playsinline preload="none" width="1600" height="900" aria-label="${alt}"><source src="${at('webm')}" type="video/webm"><source src="${at('mp4')}" type="video/mp4"></video>
  </div>`;
};

/**
 * A short label that points at one part of a picture. world.css says where, by
 * name (`.tag--ens-page`): the camera of these films stands still, so a part
 * stays where it is. The words stand to its right, or at `side`: 'left', 'up' or
 * 'down'. The films carry the same facts in their own description.
 */
const tag = (name, { part, says, when, bug, side }) => html`<span class="${cx('tag', `tag--${name}-${part}`, bug && 'tag--bug', side && `tag--${side}`)}"${when && html` data-when="${when}"`}><span class="tag__line"></span><span class="tag__text">${says}</span></span>`;

/** How wide the picture of a bug is on the home page (world.css, .panel). */
const PANEL = '(max-width: 60em) 100vw, 58vw';

/** An object with two states. The bug shows first, and the switch over it shows the fix. Its [data-object] is whatever holds it. */
export function bugObject({ name, bug, fix, tags = [] }) {
  return html`<div class="stage"><div class="object">
  ${film({ name: `${name}-bug`, state: 'bug', alt: bug, sizes: PANEL })}
  ${film({ name: `${name}-fixed`, state: 'fixed', alt: fix, sizes: PANEL })}
  <div class="object__tags" aria-hidden="true">${tags.map((each) => tag(name, each))}</div>
  </div>
  <div class="object__switch" role="group" aria-label="Show">
    <button type="button" class="object__pick object__pick--bug" data-show="bug" aria-pressed="true">The bug</button>
    <button type="button" class="object__pick object__pick--fix" data-show="fixed" aria-pressed="false">The fix</button>
  </div>
</div>`;
}

/** An object that only loops. */
export function loopObject({ name, alt, className, sizes, first }) {
  return html`<div class="${cx('object', 'object--loop', className)}" data-object>${film({ name, alt, sizes, first })}</div>`;
}

/** A wide picture of the world at the head of a page or a band. */
export function scene({ name, alt = '', className, first = false, height = 1125 }) {
  return html`<img class="${cx('scene', className)}" src="/art/${name}.webp?v=${version(`/art/${name}.webp`)}" alt="${alt}" width="2000" height="${height}" decoding="async"${first ? html` fetchpriority="high"` : html` loading="lazy"`}>`;
}

/**
 * The head of a page: a picture (`name`) or a film (`loop`) of the world across
 * the window, with the title on its calm side.
 */
export function worldHead({ name, loop, alt = '', theme = 'dark', title, lede, actions, className }) {
  const media = loop ? loopObject({ name: loop, alt, className: 'world__media', first: true }) : scene({ name, alt, className: 'world__media', first: true });
  return html`<header class="${cx('world', `theme-${theme}`, className)}" data-nav-band="${theme}" data-nav-bare>
  ${media}
  <div class="wrap world__inner">
    <h1 class="display" data-reveal="words">${title}</h1>
    <p class="lede" data-reveal>${lede}</p>
    ${actions && html`<div class="cluster" data-reveal>${actions}</div>`}
  </div>
</header>`;
}

/** The end of a page: the vault at night, one sentence, one button. */
export function finale({ id = 'finale', name = 'vault-closed-night', title, text, aside }) {
  return html`<section class="finale theme-dark" data-nav-band="dark" id="${id}" aria-labelledby="${id}-heading">
  ${scene({ name, className: cx('finale__scene', name === 'vault-closed-night' && 'finale__scene--aside') })}
  <div class="wrap finale__inner">
    <h2 class="display" id="${id}-heading" data-reveal="words">${title}</h2>
    <p class="lede" data-reveal>${text}</p>
    <div class="cluster" data-reveal>
      ${button({ label: 'Request an audit', href: '/contact', variant: 'primary', size: 'lg', iconEnd: 'arrow-up-right' })}
      ${aside}
    </div>
  </div>
</section>`;
}
