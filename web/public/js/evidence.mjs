// Plays the evidence: the scan on the home page's first screen, and the squares
// that count something on the firm's pages, each once, as it comes into view.
//
// The markup is already in its final state, so with motion paused, or without
// this script, nothing is missing. Everything runs on the Web Animations API:
// no inline style is written, which the CSP would block.

const root = document.documentElement;
const motionOn = () => root.getAttribute('data-motion') === 'on';

const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';

/**
 * The scan. The bar crosses the lower name from left to right. Behind it the
 * scanned name shows, ahead of it the name in ink. Between the last letter and
 * the dot it slows down: the hidden character opens there and pushes ".eth"
 * along with the bar.
 */
export function playScan(stage) {
  const part = (name) => stage.querySelector(`[data-scan-${name}]`);
  const frame = part('window').getBoundingClientRect();
  const gap = part('gap').getBoundingClientRect();
  const start = gap.left - frame.left;
  const end = gap.right - frame.left;
  const width = frame.width;

  const before = 1150;
  const during = 900;
  const after = 750;
  const duration = before + during + after;
  const stops = [
    { x: 0, offset: 0, easing: 'cubic-bezier(0.5, 0, 0.6, 1)' },
    { x: start, offset: before / duration, easing: 'cubic-bezier(0.35, 0, 0.35, 1)' },
    { x: end, offset: (before + during) / duration, easing: 'cubic-bezier(0.4, 0, 0.5, 1)' },
    { x: width, offset: 1 },
  ];
  // Every part moves on the same clock, so a pane and its content cancel out exactly.
  const move = (element, place) => element.animate(
    stops.map(({ x, offset, easing }) => ({ offset, easing, transform: `translateX(${place(x)}px)` })),
    { duration, fill: 'both' },
  );

  stage.setAttribute('data-scan-state', 'running');
  const lit = part('lit');
  const solid = part('solid');
  const running = [
    move(lit, (x) => x - width),
    move(lit.firstElementChild, (x) => width - x),
    move(solid, (x) => x),
    move(solid.firstElementChild, (x) => -x),
    move(part('tail'), (x) => Math.min(Math.max(x - start, 0), end - start)),
    move(part('bar'), (x) => x),
    part('bar').animate([{ opacity: 0 }, { opacity: 1, offset: 0.04 }, { opacity: 1, offset: 0.92 }, { opacity: 0 }], { duration, fill: 'both' }),
    // The character is named once the bar has passed it.
    part('tag').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: before + during + 300, fill: 'backwards', easing: EASE_OUT }),
  ];
  const stop = () => {
    for (const animation of running) animation.cancel();
    stage.setAttribute('data-scan-state', 'done');
  };
  running[0].finished.then(stop, () => {});
  return stop;
}

/** The counts: each layer of squares is uncovered in whole squares, then what is wrong is marked. */
const wipe = (from) => [{ clipPath: from }, { clipPath: 'inset(0 0 0 0)' }];
const steps = (layer) => `steps(${layer.dataset.cellsLayer})`;
const FROM_TOP = 'inset(0 0 100% 0)';
const FROM_LEFT = 'inset(0 100% 0 0)';

const COUNTS = {
  // Rows of shares come in one after another, up to the one that is missing.
  fill: (layers) => layers.map((layer) => [layer, wipe(FROM_TOP), { duration: 1000, easing: steps(layer) }]),
  // The balance goes row by row.
  flood: (layers) => layers.map((layer) => [layer, wipe(FROM_TOP), { duration: 900, delay: 300, easing: steps(layer) }]),
  // One run of squares after another: a root and the three that came back, or week by week.
  rows: (layers) => layers.map((layer, index) => [layer, wipe(FROM_LEFT), { duration: 420, delay: index * 420, easing: steps(layer) }]),
};

/** Enough of it is on the screen: most of it, or half the window when it is taller than that. */
const SEEN = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6];
const isSeen = ({ intersectionRatio, intersectionRect, rootBounds }) => intersectionRatio >= 0.6 || intersectionRect.height >= rootBounds.height / 2;

function countParts(exhibit) {
  const layers = COUNTS[exhibit.dataset.cells]([...exhibit.querySelectorAll('[data-cells-layer]')]);
  const end = Math.max(...layers.map(([, , { duration, delay = 0 }]) => delay + duration));
  const marks = [...exhibit.querySelectorAll('[data-cells-mark]')].map((mark) => [mark, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: end, easing: EASE_OUT }]);
  return [...layers, ...marks];
}

/** The exhibit in its first frame, paused until it is seen. */
function prepareCount(exhibit) {
  return countParts(exhibit).map(([element, frames, timing]) => {
    const animation = element.animate(frames, { ...timing, fill: 'backwards' });
    animation.pause();
    return animation;
  });
}

function init() {
  const stage = document.querySelector('[data-scan]');
  let stopScan = null;

  if (stage) {
    const again = stage.querySelector('[data-scan-again]');
    const play = () => {
      stopScan?.();
      stopScan = playScan(stage);
    };
    // Asked for by name, so it plays whatever the motion setting is.
    again.addEventListener('click', play);
    again.hidden = false;
    if (motionOn()) {
      // The name is measured in its own face, and the reader gets a moment with it first.
      document.fonts.ready.then(() => setTimeout(() => {
        if (motionOn()) play();
        else stage.setAttribute('data-scan-state', 'done');
      }, 500));
    } else {
      stage.setAttribute('data-scan-state', 'done');
    }
  }

  const waiting = new Map();
  if (motionOn() && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || !isSeen(entry)) continue;
        observer.unobserve(entry.target);
        for (const animation of waiting.get(entry.target) ?? []) animation.play();
      }
    }, { threshold: SEEN });
    for (const exhibit of document.querySelectorAll('[data-cells]')) {
      waiting.set(exhibit, prepareCount(exhibit));
      observer.observe(exhibit);
    }
  }

  document.addEventListener('motionchange', (event) => {
    if (event.detail.motion === 'on') return;
    stopScan?.();
    for (const animations of waiting.values()) for (const animation of animations) animation.cancel();
  });
}

if (typeof document !== 'undefined') init();
