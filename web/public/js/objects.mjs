// The objects: short films that loop while they are on screen, and the switch
// between the bug and the fix. A film loads when it is about to be seen. With
// motion paused each one rests on its poster, and the switch still works.

import { motionOn, painted } from './motion.mjs';

const seen = new Set();

/** Play the film that shows on a stage, and rest the other one. */
function sync(stage) {
  const showing = stage.getAttribute('data-showing');
  for (const film of stage.querySelectorAll('video')) {
    const mine = !film.dataset.state || film.dataset.state === showing;
    if (mine && seen.has(stage) && motionOn() && !document.hidden) {
      if (film.preload === 'none') film.preload = 'auto';
      film.play().catch(() => { /* A browser that refuses to play keeps the poster. */ });
    } else {
      film.pause();
    }
  }
}

function setUp(stage) {
  const buttons = [...stage.querySelectorAll('[data-show]')];
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const next = button.dataset.show;
      if (stage.getAttribute('data-showing') === next) return;
      stage.setAttribute('data-showing', next);
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      const film = stage.querySelector(`video[data-state="${next}"]`);
      if (film && film.readyState) film.currentTime = 0;
      sync(stage);
    });
  }
}

if (typeof document !== 'undefined') {
  const stages = [...document.querySelectorAll('[data-object]')];
  stages.forEach(setUp);
  const watch = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) seen.add(target);
      else seen.delete(target);
      sync(target);
    }
  }, { rootMargin: '12% 0px' });
  painted.then(() => { for (const stage of stages) watch.observe(stage); });
  const all = () => stages.forEach(sync);
  document.addEventListener('motionchange', all);
  document.addEventListener('visibilitychange', all);
}
