// The site's evidence, drawn. One name, scanned; three counts you can check by
// eye; and places on public leaderboards. Everything here is static markup:
// /js/evidence.mjs plays the scan and the counts, and the page reads the same
// without it.

import { cx, html, icon, raw, severityChip } from './components.mjs';
import { EXAMPLE, REPORTS, STANDINGS } from './evidence.mjs';
import { SEVERITIES } from './findings.mjs';

/** Each letter is its own box, so each is scanned as its own object. */
const letters = (text) => [...text].map((letter) => html`<span class="scan__l">${letter}</span>`);

/**
 * What a scanner does to a shape: a pale body that thickens to a dense edge.
 * `rim` and `body` are blur radii in px, so small type takes a lighter pass.
 * The colours are the --scan-* and --flag-* tokens, set in firm.css.
 */
function denseFilter({ id, tone, rim, body, rimCurve, bodyCurve }) {
  return html`<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="${rim}" result="near"/><feComponentTransfer in="near" result="nearEdge"><feFuncA type="table" tableValues="${rimCurve}"/></feComponentTransfer><feFlood class="${tone}-rim" result="rimInk"/><feComposite in="rimInk" in2="nearEdge" operator="in" result="rimWide"/><feComposite in="rimWide" in2="SourceAlpha" operator="in" result="rim"/><feGaussianBlur in="SourceAlpha" stdDeviation="${body}" result="far"/><feComponentTransfer in="far" result="farEdge"><feFuncA type="table" tableValues="${bodyCurve}"/></feComponentTransfer><feFlood class="${tone}-body" result="bodyInk"/><feComposite in="bodyInk" in2="farEdge" operator="in" result="bodyWide"/><feComposite in="bodyWide" in2="SourceAlpha" operator="in" result="body"/><feMerge><feMergeNode in="body"/><feMergeNode in="rim"/></feMerge></filter>`;
}

const INK_CURVES = { rimCurve: '1 1 .9 .5 .2 0', bodyCurve: '.9 .8 .6 .4 .3 .22' };
const FLAG_CURVES = { rimCurve: '1 1 .7 .35 .14 0', bodyCurve: '.95 .9 .8 .7 .64 .6' };

const FILTERS = html`<svg class="scan__defs" width="0" height="0" aria-hidden="true" focusable="false">${[
  denseFilter({ id: 'scan-lg', tone: 'scan', rim: 3, body: 14, ...INK_CURVES }),
  denseFilter({ id: 'scan-sm', tone: 'scan', rim: 1, body: 4, ...INK_CURVES }),
  denseFilter({ id: 'flag-lg', tone: 'flag', rim: 4, body: 14, ...FLAG_CURVES }),
  denseFilter({ id: 'flag-sm', tone: 'flag', rim: 1.5, body: 5, ...FLAG_CURVES }),
]}</svg>`;

/** The first screen's exhibit: one ENS name as the page shows it and as the wallet signs it. */
export function scanStage() {
  const report = REPORTS.ens;
  return html`<div class="scan" data-scan>
  ${FILTERS}
  <div class="wrap scan__inner">
    <p class="visually-hidden">The page shows yourname.eth. The wallet signs a different name: an invisible character, U+200B, sits before the dot.</p>
    <div class="scan__row" aria-hidden="true">
      <span class="scan__label">What the page shows</span>
      <span class="scan__name">yourname.eth</span>
    </div>
    <div class="scan__row" aria-hidden="true">
      <span class="scan__label">What the wallet signs</span>
      <span class="scan__window" data-scan-window>
        <span class="scan__pane scan__pane--solid" data-scan-solid><span class="scan__shift"><span class="scan__name">yourname<span class="scan__tail" data-scan-tail>.eth</span></span></span></span>
        <span class="scan__pane scan__pane--lit" data-scan-lit><span class="scan__shift"><span class="scan__name">${letters('yourname')}<span class="scan__gap" data-scan-gap><span class="scan__box"></span><span class="scan__tag" data-scan-tag><span>U+200B, an invisible character</span></span></span>${letters('.eth')}</span></span></span>
        <span class="scan__bar" data-scan-bar></span>
      </span>
    </div>
    <div class="scan__foot">
      <p class="scan__source">${severityChip(report.severity)}<span>Found in the ENS app, August 2026.</span> ${reportLink(report)}</p>
      <button class="scan__again" type="button" data-scan-again hidden>${icon('refresh')}Scan again</button>
    </div>
  </div>
</div>`;
}

/** The link every exhibit ends on: the published report the numbers come from. */
export function reportLink(report) {
  return html`<a class="link link--external" href="${report.href}" target="_blank" rel="noopener noreferrer">Read report #${report.number}${icon('arrow-up-right')}</a>`;
}

/** Lines copied from a published report: its test, then what the test printed. */
export function excerpt(report) {
  const line = (text, state) => html`<span class="${cx('code__line', state)}">${text}${'\n'}</span>`;
  return html`<figure class="code excerpt" data-report="${report.number}"><pre class="code__pre" tabindex="0" role="region" aria-label="Test and result from report #${report.number}"><code>${report.test.map((text) =>
    text === null ? html`<span class="excerpt__cut" aria-hidden="true"></span>` : line(text),
  )}${report.output.map((text) => line(text, 'is-pass'))}</code></pre></figure>`;
}

/** 1,000 shares of room the vault needs; the last one is missing. */
export function headroomCells() {
  return html`<div class="cells cells--headroom" data-cells="fill" role="img" aria-label="1,000 squares, one for each share of room the vault needs. 999 are filled and the last one is missing.">
  <span class="cells__grid"><span data-cells-layer="25"><span class="cells__tiles"></span></span><span class="cells__last" data-cells-mark></span></span>
  <span class="cells__tag cells__tag--end" data-cells-mark>The missing share</span>
</div>`;
}

/** 100 squares of balance; one transaction takes 99. */
export function tipCells() {
  return html`<div class="cells cells--tip" data-cells="flood" role="img" aria-label="100 squares, one for each percent of the balance. 98 went out as the tip, one paid the fee and one was left.">
  <span class="cells__grid"><span><span class="cells__tiles"></span></span><span class="cells__over" data-cells-layer="10"><span class="cells__tiles cells__tiles--flag"></span></span></span>
  <span class="cells__legend"><span class="cells__share cells__share--flag" data-cells-mark><b>98%</b> went out as the tip</span><span class="cells__share cells__share--flag" data-cells-mark><b>1%</b> paid the fee</span><span class="cells__share" data-cells-mark><b>1%</b> was left</span></span>
</div>`;
}

/** 32 bytes the contract expects against the 96 the prover sends. */
export function rootCells() {
  const row = (label, extra) => html`<span class="cells__row"><span class="cells__label">${label}${extra && html`<span class="cells__tag" data-cells-mark>Not expected</span>`}</span><span class="${cx('cells__bytes', extra && 'cells__bytes--flag')}" data-cells-layer="32"></span></span>`;
  return html`<div class="cells cells--roots" data-cells="rows" role="img" aria-label="The contract expects one block root, 32 bytes. The prover sends three, 96 bytes. The two extra roots are marked.">
  <span class="cells__side">The contract expects one root</span>
  ${row('Block 30')}
  <span class="cells__side">The prover sends three</span>
  ${row('Block 10', true)}
  ${row('Block 20', true)}
  ${row('Block 30')}
</div>`;
}

/**
 * How long an audit takes, on one scale for all of them: a square is a working
 * day, five to a week, and an open square is the longer end of the range. A
 * retainer is counted in hours, so its squares are smaller.
 */
export function timeCells({ days, hours, time, size }) {
  const squares = (count, from, solid) => Array.from({ length: count }, (_, index) => html`<i${from + index < solid ? '' : raw(' class="is-open"')}></i>`);
  if (hours) {
    return html`<div class="time time--hours" data-cells="rows" role="img" aria-label="${size}"><span class="time__run" data-cells-layer="${hours}">${squares(hours, 0, hours)}</span></div>`;
  }
  const [solid, most] = days;
  const weeks = Array.from({ length: Math.ceil(most / 5) }, (_, week) => {
    const count = Math.min(5, most - week * 5);
    return html`<span class="time__run" data-cells-layer="${count}">${squares(count, week * 5, solid)}</span>`;
  });
  return html`<div class="time" data-cells="rows" role="img" aria-label="${time}">${weeks}</div>`;
}

/** The valid reports of one contest, worst first. The page says the same in words beside it. */
export function reportCells(counts) {
  const squares = SEVERITIES.flatMap(({ id }) => Array.from({ length: counts[id] ?? 0 }, () => html`<i class="is-${id}"></i>`));
  return html`<div class="reports" data-cells="rows" aria-hidden="true"><span class="reports__run" data-cells-layer="${squares.length}">${squares}</span></div>`;
}

/** A severity in words, with the square reportCells() draws for it. */
export function severityMark(severity) {
  const { id, label } = SEVERITIES.find((entry) => entry.id === severity);
  return html`<span class="severity"><i class="is-${id}" aria-hidden="true"></i>${label}</span>`;
}

/** What the squares of reportCells() mean. */
export function reportKey() {
  return html`<p class="reports-key"><span>1 square is 1 valid report:</span>${SEVERITIES.map(({ id }) => severityMark(id))}</p>`;
}

/** What the draft in the site's own example claims, and what its test took: one square for each `unit` tokens. */
export function claimCells() {
  const { claimed, taken, unit } = EXAMPLE;
  const squares = claimed / unit;
  const real = Math.round(taken / unit);
  const tokens = (value) => value.toLocaleString('en-US');
  return html`<div class="cells cells--claim" data-cells="rows" role="img" aria-label="${squares} squares, one for every ${tokens(unit)} tokens the draft says were stolen. Its own test took ${real} of them.">
  <span class="cells__grid"><span class="cells__tiles cells__tiles--open"></span><span class="cells__over"><span class="cells__tiles cells__tiles--flag" data-cells-layer="${real}"></span></span></span>
  <span class="cells__legend"><span class="cells__share"><b>${tokens(claimed)}</b>tokens, says the draft</span><span class="cells__share cells__share--flag" data-cells-mark><b>${tokens(taken)}</b>tokens, in its own test</span></span>
</div>`;
}

/** Places on public leaderboards: one tick for each ranked entrant, the darker one is Tradi3. */
export function standings() {
  return html`<ol class="places">${STANDINGS.map((entry) => html`<li class="place">
  <p class="place__head"><span class="place__n">${entry.ordinal} of ${entry.of}</span><span class="place__where">${entry.program}, ${entry.date}</span><a class="link link--external" href="${entry.href}" target="_blank" rel="noopener noreferrer">Leaderboard<span class="visually-hidden"> for ${entry.program}</span>${icon('arrow-up-right')}</a></p>
  <span class="place__field" aria-hidden="true">${Array.from({ length: entry.of }, (_, index) => (index + 1 === entry.place ? html`<i class="is-place"></i>` : html`<i></i>`))}</span>
</li>`)}</ol>`;
}
