// /board: the page script.
//
// The built page already shows the day the site was built with. This script
// asks the server for the newest day's data and redraws the sections from it
// with the same code that built them (render.mjs), then runs the search,
// filters and order of the program table.
//
// Requests: GET /api/board/snapshot and /api/board/programs, both to this
// site. One name-only counter, board_used, the first time a filter is used.
//
// Kept in this browser: localStorage "bo:board-seen", the day of the board
// you last looked at, so that the next visit can mark what is new since.
// Nothing about it is sent anywhere.

import { ping } from '../tools/ping.mjs';
import { contestList, costPanel, freshList, ledeLine, platformTable, programTable, select, shownLine, shortDate, tiles, unseenCounts, updatedLine, withFresh } from './render.mjs';
import { mount } from './tree.mjs';

const SEEN_KEY = 'bo:board-seen';
const PAGE = 40;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const byId = (id) => document.getElementById(id);

async function read(url) {
  try {
    const response = await fetch(url, { credentials: 'omit' });
    if (!response.ok) return null;
    const data = await response.json();
    return data && data.v === 1 && DAY.test(data.day) ? data : null;
  } catch {
    return null;
  }
}

/**
 * The figures and the program list of one and the same day: from the server's
 * newest day or, failing that, the copy the site was built with. A pair of
 * different days is refused, because the figures would not describe the list.
 */
async function load() {
  for (const [before, after] of [['/api/board/', ''], ['/board/data/', '.json']]) {
    const [snapshot, list] = await Promise.all([read(`${before}snapshot${after}`), read(`${before}programs${after}`)]);
    if (snapshot && list && Array.isArray(list.programs) && Array.isArray(snapshot.platforms) && snapshot.day === list.day) return { snapshot, list };
  }
  return null;
}

function lastSeen() {
  try {
    const value = localStorage.getItem(SEEN_KEY);
    return typeof value === 'string' && DAY.test(value) ? value : null;
  } catch {
    return null;
  }
}

function remember(day) {
  try {
    localStorage.setItem(SEEN_KEY, day);
  } catch {
    // Storage is off: the next visit simply marks nothing.
  }
}

const state = {
  snapshot: null,
  programs: [],
  limit: PAGE,
  since: lastSeen(),
};

function filters() {
  return {
    query: byId('board-q')?.value ?? '',
    platform: byId('board-platform')?.value ?? '',
    sort: byId('board-sort')?.value ?? 'max',
    pays: byId('board-pays')?.checked === true,
    free: byId('board-free')?.checked === true,
    noKyc: byId('board-nokyc')?.checked === true,
    fresh: byId('board-new')?.checked === true,
  };
}

function hasActiveFilters(value) {
  return Boolean(value.query.trim() || value.platform || value.pays || value.free || value.noKyc || value.fresh || (value.sort && value.sort !== 'max'));
}

function syncClear(value) {
  const clear = byId('board-clear');
  if (clear) clear.hidden = !hasActiveFilters(value);
}

function syncUrl(value) {
  const params = new URLSearchParams();
  const query = value.query.trim();
  if (query) params.set('q', query);
  if (value.platform) params.set('platform', value.platform);
  if (value.sort && value.sort !== 'max') params.set('sort', value.sort);
  if (value.pays) params.set('pays', '1');
  if (value.free) params.set('free', '1');
  if (value.noKyc) params.set('nokyc', '1');
  if (value.fresh) params.set('new', '1');
  const qs = params.toString();
  const next = `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`;
  history.replaceState(history.state, '', next);
}

function restoreFromUrl() {
  const params = new URLSearchParams(location.search);
  const q = byId('board-q');
  const platformSelect = byId('board-platform');
  const sortSelect = byId('board-sort');
  const pays = byId('board-pays');
  const free = byId('board-free');
  const noKyc = byId('board-nokyc');
  const fresh = byId('board-new');
  if (q && params.has('q')) q.value = params.get('q') ?? '';
  if (platformSelect && params.has('platform')) {
    const val = params.get('platform') ?? '';
    if ([...platformSelect.options].some((opt) => opt.value === val)) platformSelect.value = val;
  }
  if (sortSelect && params.has('sort')) {
    const val = params.get('sort') ?? '';
    if ([...sortSelect.options].some((opt) => opt.value === val)) sortSelect.value = val;
  }
  if (pays && params.get('pays') === '1') pays.checked = true;
  if (free && params.get('free') === '1') free.checked = true;
  if (noKyc && params.get('nokyc') === '1') noKyc.checked = true;
  if (fresh && params.get('new') === '1') fresh.checked = true;
  syncClear(filters());
}

function drawPrograms() {
  const { snapshot, programs } = state;
  const table = byId('board-programs');
  if (!snapshot || !programs.length || !table) return;
  const active = filters();
  syncClear(active);
  const rows = select(programs, active);
  const open = programs.filter((program) => program.kind !== 'contest').length;
  const shown = Math.min(state.limit, rows.length);
  mount(table, programTable(rows, snapshot, { limit: state.limit }));
  const line = byId('board-count');
  if (line) line.textContent = shownLine(shown, rows.length, open);
  const more = byId('board-more');
  if (more) more.hidden = shown >= rows.length;
}

function drawSections() {
  const { snapshot, since } = state;
  if (!snapshot) return;
  const sections = [['board-tiles', tiles(snapshot)], ['board-platforms', platformTable(snapshot)], ['board-cost', costPanel(snapshot)],
    ['board-fresh', freshList(snapshot, { since })], ['board-contests', contestList(snapshot)]];
  for (const [id, tree] of sections) {
    const target = byId(id);
    if (target) mount(target, tree);
  }
  const lede = byId('board-lede');
  if (lede) lede.textContent = ledeLine(snapshot);
  const updated = byId('board-updated');
  if (updated) updated.textContent = updatedLine(snapshot);
  // A returning visitor reads what happened since their last look.
  const line = byId('board-since');
  if (line && since && since < snapshot.day) {
    const [launched, scope] = unseenCounts(snapshot, since);
    line.textContent = launched + scope === 0
      ? `Nothing launched or added scope since you last looked, on ${shortDate(since, snapshot.day)}.`
      : `Since you last looked, on ${shortDate(since, snapshot.day)}: ${launched} launched and ${scope} added scope. They are marked "New to you".`;
  }
}

function used() {
  ping('board_used');
}

function wire() {
  restoreFromUrl();
  const form = byId('board-controls');
  if (form) {
    form.addEventListener('submit', (event) => event.preventDefault());
    const changed = () => {
      state.limit = PAGE;
      const active = filters();
      syncUrl(active);
      drawPrograms();
      used();
    };
    form.addEventListener('input', changed);
    form.addEventListener('change', changed);
  }
  byId('board-clear')?.addEventListener('click', () => {
    const q = byId('board-q');
    const platformSelect = byId('board-platform');
    const sortSelect = byId('board-sort');
    const pays = byId('board-pays');
    const free = byId('board-free');
    const noKyc = byId('board-nokyc');
    const fresh = byId('board-new');
    if (q) q.value = '';
    if (platformSelect) platformSelect.value = '';
    if (sortSelect) sortSelect.value = 'max';
    if (pays) pays.checked = false;
    if (free) free.checked = false;
    if (noKyc) noKyc.checked = false;
    if (fresh) fresh.checked = false;
    state.limit = PAGE;
    syncUrl(filters());
    drawPrograms();
    used();
    q?.focus();
  });
  byId('board-platforms')?.addEventListener('click', (event) => {
    const button = event.target?.closest?.('[data-filter-platform]');
    if (!button) return;
    const platformId = button.getAttribute('data-filter-platform') ?? '';
    const platformSelect = byId('board-platform');
    const q = byId('board-q');
    if (platformSelect) platformSelect.value = platformId;
    if (q) q.value = '';
    state.limit = PAGE;
    syncUrl(filters());
    drawPrograms();
    used();
    byId('programs')?.scrollIntoView({ behavior: 'auto', block: 'start' });
  });
  const slashTarget = byId('board-q');
  let dropSlash = false;
  let dropSlashTimer = 0;
  const disarmSlash = () => {
    dropSlash = false;
    clearTimeout(dropSlashTimer);
  };
  slashTarget?.addEventListener('beforeinput', (event) => {
    if (!dropSlash || event.data !== '/') return;
    event.preventDefault();
    disarmSlash();
  });
  document.addEventListener('keyup', (event) => {
    if (event.key === '/') disarmSlash();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
    const target = event.target;
    if (target && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable)) return;
    const q = slashTarget ?? byId('board-q');
    if (!q) return;
    event.preventDefault();
    dropSlash = true;
    clearTimeout(dropSlashTimer);
    dropSlashTimer = setTimeout(disarmSlash, 120);
    byId('programs')?.scrollIntoView({ behavior: 'auto', block: 'start' });
    q.focus();
  });
  byId('board-more')?.addEventListener('click', () => {
    state.limit += PAGE * 2;
    drawPrograms();
    used();
  });
}

async function start() {
  wire();
  const built = byId('board')?.dataset.at ?? '';
  const loaded = await load();
  if (!loaded) return;
  const { snapshot, list } = loaded;
  state.snapshot = snapshot;
  state.programs = withFresh(list.programs, snapshot);
  // The built sections stand unless the data is newer or there is a last visit to mark.
  if (snapshot.at !== built || (state.since && state.since < snapshot.day)) drawSections();
  drawPrograms();
  // The next visit compares against this day. Written when the page is left, so a reload keeps the marks.
  addEventListener('pagehide', () => remember(snapshot.day), { once: true });
}

start();
