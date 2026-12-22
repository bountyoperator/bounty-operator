// How every page moves: the glide of the wheel, the header that takes the
// colour of the band under it, and headings that rise as they come into view.
//
// Motion is on unless the visitor pauses it (theme.js keeps the choice in
// data-motion on <html>). Paused, or without this script, every page is
// complete and still. No inline style is written: the CSP would block it, so
// everything that moves runs on the Web Animations API or on an attribute.

const root = document.documentElement;
export const motionOn = () => root.getAttribute('data-motion') === 'on';

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

/**
 * Settles once the first screen has been painted and the browser has a moment.
 * Films wait for it: asked for sooner, a canvas or a video holds the whole page
 * still until the browser's graphics process has started.
 */
export const painted = new Promise((resolve) => {
  const name = 'first-contentful-paint';
  const seen = (list) => list.getEntriesByName(name).length > 0;
  if (typeof PerformanceObserver === 'undefined' || seen(performance)) {
    resolve();
    return;
  }
  const watch = new PerformanceObserver((list) => { if (seen(list)) resolve(); });
  watch.observe({ type: 'paint', buffered: true });
  // A browser that does not report paints, or a tab in the background.
  setTimeout(resolve, 2000);
}).then(() => new Promise((resolve) => {
  if (window.requestIdleCallback) window.requestIdleCallback(resolve, { timeout: 300 });
  else setTimeout(resolve, 0);
}));
const HEADER = 76;
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// ---------------------------------------------------------------------------
// The glide. The wheel moves a target, and the page follows it.
// ---------------------------------------------------------------------------

// `span` is set for a move that takes a fixed time, from `from`, starting at `start`.
const glide = { target: 0, at: 0, frame: 0, last: 0, from: 0, start: 0, span: 0 };
const furthest = () => Math.max(0, root.scrollHeight - window.innerHeight);

/** Something under the pointer that scrolls by itself keeps its wheel. */
function scrollsItself(node, down) {
  for (let el = node instanceof Element ? node : null; el && el !== document.body; el = el.parentElement) {
    if (el.matches('dialog, textarea, select, [data-own-scroll]')) return true;
    if (el.scrollHeight <= el.clientHeight + 1) continue;
    const { overflowY } = getComputedStyle(el);
    if (overflowY !== 'auto' && overflowY !== 'scroll') continue;
    const end = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
    if (down ? !end : el.scrollTop > 0) return true;
  }
  return false;
}

function step(now) {
  const seconds = clamp((now - glide.last) / 1000, 0.001, 0.05);
  glide.last = now;
  if (glide.span) {
    const part = clamp((now - glide.start) / glide.span, 0, 1);
    glide.at = glide.from + (glide.target - glide.from) * (part < 0.5 ? 2 * part * part : 1 - 2 * (1 - part) ** 2);
  } else {
    glide.at += (glide.target - glide.at) * (1 - Math.exp(-9.5 * seconds));
  }
  if (Math.abs(glide.target - glide.at) < 0.4) glide.at = glide.target;
  window.scrollTo({ top: glide.at, behavior: 'instant' });
  glide.frame = glide.at === glide.target ? 0 : requestAnimationFrame(step);
}

/** Move the page to a height in px, at the pace of the wheel or in a number of seconds. */
export function glideTo(top, seconds = 0) {
  glide.target = clamp(top, 0, furthest());
  if (!motionOn()) {
    window.scrollTo({ top: glide.target, behavior: 'instant' });
    return;
  }
  const now = performance.now();
  Object.assign(glide, { from: window.scrollY, start: now, span: seconds * 1000 });
  if (glide.frame) return;
  glide.at = glide.from;
  glide.last = now;
  glide.frame = requestAnimationFrame(step);
}

function stopGlide() {
  cancelAnimationFrame(glide.frame);
  glide.frame = 0;
  glide.span = 0;
}

/** Put the page at a height at once, whatever it was doing. */
export function jumpTo(top) {
  stopGlide();
  window.scrollTo({ top: clamp(top, 0, furthest()), behavior: 'instant' });
}

function onWheel(event) {
  if (event.defaultPrevented || event.ctrlKey || event.shiftKey || !event.deltaY || !motionOn()) return;
  if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
  if (document.querySelector('dialog:modal') || root.hasAttribute('data-nav-open')) return;
  if (scrollsItself(event.target, event.deltaY > 0)) return;
  event.preventDefault();
  const px = event.deltaMode === 1 ? event.deltaY * 34 : event.deltaMode === 2 ? event.deltaY * window.innerHeight : event.deltaY;
  glideTo((glide.frame && !glide.span ? glide.target : window.scrollY) + px);
}

function onAnchor(event) {
  if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
  const id = link?.getAttribute('href').slice(1);
  const goal = id && document.getElementById(id);
  if (!goal || goal.matches('main')) return;
  event.preventDefault();
  if (window.location.hash !== `#${id}`) {
    // The address itself is changed, so that :target marks the place. The jump that comes with it is undone, and glided.
    const from = window.scrollY;
    window.location.hash = id;
    window.scrollTo({ top: from, behavior: 'instant' });
  }
  glideTo(window.scrollY + goal.getBoundingClientRect().top - HEADER);
  // Reading and Tab continue from the place the link names.
  if (!goal.hasAttribute('tabindex')) goal.setAttribute('tabindex', '-1');
  goal.focus({ preventScroll: true });
}

// ---------------------------------------------------------------------------
// The header takes the colours of the band under it.
// ---------------------------------------------------------------------------

function syncHeader() {
  root.setAttribute('data-scrolled', String(window.scrollY > 24));
  let theme = 'dark';
  let bare = false;
  for (const band of document.querySelectorAll('[data-nav-band]')) {
    const box = band.getBoundingClientRect();
    if (box.top > HEADER / 2 || box.bottom <= HEADER / 2) continue;
    theme = band.getAttribute('data-nav-band');
    // Over a scene the header has no ground of its own, until words come up behind it.
    bare = band.hasAttribute('data-nav-bare') && box.top > -140;
    if (!band.hasAttribute('data-vault')) continue;
    if (motionOn() && band.getAttribute('data-vault') !== 'still') {
      bare = band.hasAttribute('data-nav-bare');
      continue;
    }
    // Without its film the vault is a light first screen, and dark stills under it.
    const first = band.querySelector('[data-vault-hero]').getBoundingClientRect().bottom > HEADER / 2;
    theme = first ? 'light' : 'dark';
    bare = first && box.top > -140;
  }
  root.toggleAttribute('data-nav-bare', bare);
  if (root.getAttribute('data-nav-theme') !== theme) root.setAttribute('data-nav-theme', theme);
}

// ---------------------------------------------------------------------------
// Headings rise word by word, and blocks follow.
// ---------------------------------------------------------------------------

/** Wrap each word in two boxes, one that clips and one that moves. Emphasis stays around its words. */
function splitWords(heading) {
  const moving = [];
  const walk = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        walk(child);
        continue;
      }
      if (child.nodeType !== Node.TEXT_NODE || !child.data.trim()) continue;
      const pieces = document.createDocumentFragment();
      for (const part of child.data.split(/(\s+)/)) {
        if (!part) continue;
        if (!part.trim()) {
          pieces.append(' ');
          continue;
        }
        const clip = document.createElement('span');
        const word = document.createElement('span');
        clip.className = 'word';
        word.className = 'word__in';
        word.textContent = part;
        clip.append(word);
        pieces.append(clip);
        moving.push(word);
      }
      child.replaceWith(pieces);
    }
  };
  walk(heading);
  return moving;
}

function show(element, delay = 0) {
  element.setAttribute('data-shown', '');
  if (!motionOn()) return;
  if (element.getAttribute('data-reveal') === 'words') {
    splitWords(element).forEach((word, index) => {
      word.animate([{ transform: 'translateY(112%) rotate(4deg)' }, { transform: 'none' }], { duration: 1050, delay: delay + index * 55, easing: EASE, fill: 'backwards' });
    });
    return;
  }
  element.animate(
    [{ opacity: 0, transform: 'translateY(2rem)' }, { opacity: 1, transform: 'none' }],
    { duration: 900, delay, easing: EASE, fill: 'backwards' },
  );
}

function watchReveals() {
  const waiting = [...document.querySelectorAll('[data-reveal]:not([data-shown])')];
  // On a slow line world.css may have shown everything already. What a reader can see stays.
  const late = !root.hasAttribute('data-reveals') && waiting.length > 0 && getComputedStyle(waiting[0]).opacity === '1';
  root.setAttribute('data-reveals', '');
  if (late || !motionOn() || typeof IntersectionObserver !== 'function') {
    for (const element of waiting) element.setAttribute('data-shown', '');
    return;
  }
  const seen = new IntersectionObserver((entries) => {
    let order = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      seen.unobserve(entry.target);
      show(entry.target, order * 80);
      order += 1;
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  for (const element of waiting) seen.observe(element);
}

if (typeof window !== 'undefined' && typeof document !== 'undefined' && document.documentElement) {
  window.addEventListener('wheel', onWheel, { passive: false });
  // A key, a finger or the scrollbar takes over from the glide at once.
  window.addEventListener('keydown', stopGlide);
  window.addEventListener('pointerdown', stopGlide, { passive: true });
  window.addEventListener('touchstart', stopGlide, { passive: true });
  window.addEventListener('scroll', syncHeader, { passive: true });
  window.addEventListener('resize', syncHeader, { passive: true });
  document.addEventListener('bandchange', syncHeader);
  document.addEventListener('click', onAnchor);
  document.addEventListener('motionchange', () => {
    if (!motionOn()) stopGlide();
    watchReveals();
    syncHeader();
  });
  syncHeader();
  watchReveals();
}
