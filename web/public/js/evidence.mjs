// Plays the counts on the firm's pages: the beads that stand for days, reports
// or tokens are laid out one by one, once, as they come into view.
//
// The markup is already in its final state, so with motion paused, or without
// this script, nothing is missing. Everything runs on the Web Animations API:
// no inline style is written, which the CSP would block.

import { motionOn } from './motion.mjs';

const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';

/** Each layer is uncovered in whole beads, then what is wrong is marked. */
const wipe = (from) => [{ clipPath: from }, { clipPath: 'inset(0 0 0 0)' }];
const steps = (layer) => `steps(${layer.dataset.cellsLayer})`;
const FROM_LEFT = 'inset(0 100% 0 0)';

const COUNTS = {
  // One run after another, week by week.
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
  const waiting = new Map();
  if (motionOn() && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!motionOn() || !entry.isIntersecting || !isSeen(entry)) continue;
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
    for (const animations of waiting.values()) for (const animation of animations) animation.cancel();
  });
}

if (typeof document !== 'undefined') init();
