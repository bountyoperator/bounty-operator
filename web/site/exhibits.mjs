// The site's evidence, drawn in beads you can count: valid reports, and what a
// draft claimed against what its test took. Everything here
// is static markup: /js/evidence.mjs plays the counts, and the page reads the
// same without it.

import { cx, html, icon } from './components.mjs';
import { EXAMPLE } from './evidence.mjs';
import { SEVERITIES } from './findings.mjs';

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

/** The valid reports of one contest, worst first. The page says the same in words beside it. */
export function reportCells(counts) {
  const squares = SEVERITIES.flatMap(({ id }) => Array.from({ length: counts[id] ?? 0 }, () => html`<i class="is-${id}"></i>`));
  return html`<div class="reports" data-cells="rows" aria-hidden="true"><span class="reports__run" data-cells-layer="${squares.length}">${squares}</span></div>`;
}

/** A severity in words, with the bead reportCells() draws for it. */
export function severityMark(severity) {
  const { id, label } = SEVERITIES.find((entry) => entry.id === severity);
  return html`<span class="severity"><i class="is-${id}" aria-hidden="true"></i>${label}</span>`;
}

/** What the beads of reportCells() mean. */
export function reportKey() {
  return html`<p class="reports-key"><span>1 bead is 1 valid report:</span>${SEVERITIES.map(({ id }) => severityMark(id))}</p>`;
}

/** What the report in the site's own example claims, and what its test took: one bead for each `unit` tokens. */
export function claimCells() {
  const { claimed, taken, unit } = EXAMPLE;
  const beads = claimed / unit;
  const real = Math.round(taken / unit);
  const tokens = (value) => value.toLocaleString('en-US');
  return html`<div class="cells cells--claim" data-cells="rows" role="img" aria-label="${beads} beads, one for every ${tokens(unit)} tokens the report says were stolen. Its own test took ${real} of them.">
  <span class="cells__grid"><span class="cells__tiles cells__tiles--open"></span><span class="cells__over"><span class="cells__tiles cells__tiles--flag" data-cells-layer="${real}"></span></span></span>
  <span class="cells__legend"><span class="cells__share"><b>${tokens(claimed)}</b>tokens claimed in the report</span><span class="cells__share cells__share--flag" data-cells-mark><b>${tokens(taken)}</b>tokens taken in its test</span></span>
</div>`;
}
