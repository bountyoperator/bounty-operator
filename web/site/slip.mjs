// A saved review as a slip: what the draft claims, what the code supports, the
// line that decides it, and the verdict. Everything on it is read from the
// bundled example, so a slip cannot say something its review does not.

import { EXAMPLES } from '../public/example.mjs';
import { extractRefs, parseReview } from '../public/parse.mjs';
import { splitLines } from '../public/review-core.mjs';
import { codeBlock, html, inline, refChip, severityChip, statusChip, verdictChip } from './components.mjs';

/**
 * reportSlip('critical-to-medium'), by the id of a bundled example. The claim is
 * struck through only when the review changed its severity.
 */
export function reportSlip(exampleId) {
  const source = EXAMPLES.find((entry) => entry.id === exampleId);
  if (!source) throw new Error(`slip.mjs: unknown example "${exampleId}"`);
  const labels = source.files.map((file, index) => `input-${index + 1}/${file.name}`);
  const parsed = parseReview(source.review, { labels });
  const finding = parsed.findings[0];
  if (!parsed.ok || !finding) throw new Error(`slip.mjs: the bundled example "${source.id}" has no parsed finding to show`);

  const location = finding.locations[0];
  const file = source.files[labels.indexOf(location?.label)];
  if (!file) throw new Error(`slip.mjs: ${location?.label} is not one of the example's files`);
  const fix = extractRefs(finding.fix, labels)
    .find((ref) => ref.label === location.label && ref.start >= location.start && ref.end <= location.end);
  if (!fix) throw new Error('slip.mjs: the example fix names no line inside the cited range');

  // Keep the entire first fix reference visible, with context inside the finding.
  const from = Math.max(location.start, fix.start - 2);
  const to = Math.min(location.end, fix.end + 1);
  const cited = splitLines(file.content).slice(from - 1, to);
  const indent = Math.min(...cited.filter((line) => line.trim()).map((line) => line.length - line.trimStart().length));
  const deciding = codeBlock({
    code: cited.map((line) => line.slice(indent)).join('\n'),
    start: from,
    highlight: Array.from({ length: fix.end - fix.start + 1 }, (_, index) => fix.start + index),
    label: `${location.label}, lines ${from} to ${to}`,
    wrap: true,
    className: 'slip__code',
  });

  const draft = source.files.find((entry) => /draft/i.test(entry.name));
  if (!draft) throw new Error(`slip.mjs: the bundled example "${source.id}" has no draft report`);
  const draftLine = (pattern, what) => {
    const found = pattern.exec(draft.content);
    if (!found) throw new Error(`slip.mjs: the example draft states no ${what}`);
    return found[1].trim();
  };
  const claimed = draftLine(/^Severity:\s*(critical|high|medium|low)\b/im, 'severity').toLowerCase();
  const draftTitle = draftLine(/^#\s+(.+)$/m, 'title');
  const claim = severityChip(claimed);
  const reviewedOn = new Date(source.generatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

  return html`<div class="slip">
<div class="slip__head"><p class="slip__form">Draft report</p><p>${statusChip('example')}</p></div>
<dl class="slip__fields">
<div class="slip__field slip__field--wide slip__field--title"><dt>Title</dt><dd class="slip__title">${draftTitle}</dd></div>
<div class="slip__field"><dt>Draft claims</dt><dd>${claimed === finding.severity ? claim : html`<s class="slip__claimed">${claim}</s>`}</dd></div>
<div class="slip__field"><dt>Code supports</dt><dd>${severityChip(finding.severity)}</dd></div>
<div class="slip__field slip__field--wide slip__field--review"><dt>Review</dt><dd class="slip__headline">${inline(parsed.headline)}</dd></div>
<div class="slip__field slip__field--wide slip__field--source"><dt>Source</dt><dd>${refChip(location)}${deciding}</dd></div>
<div class="slip__field slip__field--wide slip__field--verdict"><dt>Verdict</dt><dd class="slip__verdict">${verdictChip(parsed.verdict, { size: 'lg' })}<span class="slip__dater">${reviewedOn} · ${source.model}</span></dd></div>
</dl>
</div>`;
}
