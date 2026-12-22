// The site prints lines from published reports and draws numbers as beads.
// These tests hold both to their sources: each quoted line is looked up in the
// saved text of the report it names (tests/fixtures/published), and each
// drawing is counted against the numbers in that text.

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { EXAMPLES } from '../public/example.mjs';
import { EXAMPLE, PROVEN, REPORTS, SAMPLE } from '../site/evidence.mjs';
import { claimCells, excerpt, reportCells } from '../site/exhibits.mjs';
import { html } from '../site/components.mjs';
import { COMPETITIONS, FINDINGS, finding, findingHref } from '../site/findings.mjs';

const flat = (text) => text.replace(/\s+/g, ' ').trim();
const saved = async (report) => flat(await readFile(new URL(`fixtures/published/${report.source}`, import.meta.url), 'utf8'));
const count = (markup, needle) => String(markup).split(needle).length - 1;
const layers = (markup) => [...String(markup).matchAll(/data-cells-layer="(\d+)"/g)].map((match) => Number(match[1]));

for (const report of Object.values(REPORTS)) {
  test(`report #${report.number}: every quoted line is in the published text`, async () => {
    const body = await saved(report);
    for (const line of [...report.test, ...report.output]) {
      if (line !== null) assert.ok(body.includes(flat(line)), line);
    }
    // The number, the severity, the day and the author are the report's own.
    assert.ok(body.includes(`#${report.number}`));
    assert.match(body, new RegExp(`Report severity:\\** ${report.severity}\\b`, 'i'));
    assert.match(body, /Submitted on .{1,60} by @Tradi3 for/);
    const [, day, year] = /Submitted on (\w+ \d+)(?:st|nd|rd|th) (\d{4})/.exec(body);
    assert.equal(new Date(`${day} ${year} UTC`).toISOString().slice(0, 10), report.date);
    assert.match(report.href, new RegExp(`^https://reports\\.immunefi\\.com/[a-z-]+/${report.number}-`));
    // It is one of the findings on /work, with the same severity and the same link.
    const listed = finding(report.ref);
    assert.equal(listed.severity, report.severity);
    assert.ok(listed.links.some((link) => link.href === report.href && link.label.includes(`#${report.number}`)));
  });
}

test('an excerpt prints its lines unchanged, and marks each cut', () => {
  for (const report of Object.values(REPORTS)) {
    const printed = String(excerpt(report));
    // Every line is printed whole in a span of its own, escaped as the page escapes it, in the report's order.
    const lines = [...printed.matchAll(/<span class="code__line[^"]*">([^<]*)\n<\/span>/g)].map((match) => match[1]);
    assert.deepEqual(lines, [...report.test, ...report.output].filter((line) => line !== null).map((line) => String(html`${line}`)));
    assert.equal(count(printed, 'class="excerpt__cut"'), report.test.filter((line) => line === null).length);
  }
});

test('the sample finding on /services is report #89347 in its own words', async () => {
  const body = await saved(SAMPLE.report);
  // Emphasis marks are not words. The saved title is in lower case and without its hyphen.
  const words = body.replace(/[*`]/g, '');
  const loose = (text) => text.toLowerCase().replaceAll('-', ' ');
  assert.ok(loose(words).includes(loose(SAMPLE.title)), 'title');
  for (const text of [SAMPLE.wrong, SAMPLE.fix, SAMPLE.run, SAMPLE.commit, SAMPLE.result, ...SAMPLE.output, ...SAMPLE.files.flat()]) {
    assert.ok(words.includes(text.replaceAll('`', '')), text);
  }
});

test('the answers on /systems are held by the published report', async () => {
  const body = await saved(PROVEN.report);
  for (const check of PROVEN.checks) for (const text of check.from) assert.ok(body.includes(flat(text)), text);
  assert.equal(1 - PROVEN.after / PROVEN.before, 0.99);
  assert.ok(body.includes(`balance before : ${PROVEN.before}`) && body.includes(`balance after : ${PROVEN.after}`));
  const page = await readFile(new URL('../public/systems.html', import.meta.url), 'utf8');
  for (const check of PROVEN.checks) assert.ok(page.includes(String(html`<dt>${check.ask}</dt><dd>${check.answer}</dd>`)), check.ask);
});

test('the example on /systems is drawn from the draft, the log and the review the workbench opens', async () => {
  const file = (name) => readFile(new URL(`../public/examples/${EXAMPLE.id}/${name}`, import.meta.url), 'utf8');
  const tokens = (value) => value.toLocaleString('en-US');
  const draft = await file('draft-report.md');
  // The draft claims the deposits; its own log shows the reward budget, down to the last wei of the reserve.
  assert.ok(draft.includes(`steals the funds held by the staking contract: ${tokens(EXAMPLE.claimed)} TSR in the test`));
  assert.ok(draft.includes(`attacker profit (TSR) ${EXAMPLE.taken}\n  reserve left (wei) 1\n`));
  const review = await file('review.md');
  assert.match(review, /^Counts: critical=0 high=0 medium=1 /m);
  assert.match(review, /withdraw\(\) never reads the reserve/);
  // It is the example the workbench opens first, so the link on the page leads to it.
  assert.equal(EXAMPLES[0].id, EXAMPLE.id);

  // One bead for every 10,000 tokens: 107 in all, 18 to a row, and the last row stops after 17.
  const firm = (await readFile(new URL('../public/css/firm.css', import.meta.url), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
  const rule = (selector) => firm.split(`\n${selector} {`)[1].split('}')[0];
  const beads = EXAMPLE.claimed / EXAMPLE.unit;
  const columns = Number(/--n: (\d+);/.exec(rule('.cells'))[1]);
  const [rows, right, , bottom] = [
    ...rule('.cells__tiles').match(/height: calc\((\d+) \* var\(--u\)\);/).slice(1),
    ...rule('.cells__tiles--open').match(/100% ([\d.]+)%, ([\d.]+)% ([\d.]+)%, [\d.]+% 100%/).slice(1),
  ].map(Number);
  assert.equal((rows - 1) * columns + (beads % columns), beads);
  assert.ok(Math.abs(right - ((rows - 1) / rows) * 100) < 0.001 && Math.abs(bottom - right) < 0.001, 'the short row starts where the last row does');
  const real = Math.round(EXAMPLE.taken / EXAMPLE.unit);
  assert.ok(rule('.cells__over > .cells__tiles').includes(`width: calc(${real} * var(--u));`));
  assert.deepEqual(layers(claimCells()), [real]);
  assert.match(String(claimCells()), new RegExp(`aria-label="${beads} beads, one for every ${tokens(EXAMPLE.unit)} tokens`));
});

test('a contest has one bead for each valid report', () => {
  for (const contest of COMPETITIONS) {
    const markup = String(reportCells(contest.counts));
    for (const [severity, reports] of Object.entries(contest.counts)) assert.equal(count(markup, `class="is-${severity}"`), reports, `${contest.name}: ${severity}`);
    assert.deepEqual(layers(markup), [Object.values(contest.counts).reduce((sum, reports) => sum + reports, 0)], contest.name);
  }
});

test('the findings are numbered without a gap, and each one links to a public source', () => {
  const refs = FINDINGS.map((finding) => finding.ref).sort();
  assert.deepEqual(refs, refs.map((_, index) => `T3-${String(index + 1).padStart(3, '0')}`));
  // Immunefi publishes the PDF of a contest on Google Drive and links it from the contest page.
  const hosts = ['reports.immunefi.com', 'drive.google.com', 'audits.sherlock.xyz', 'cantina.xyz', 'gist.github.com', 'github.com'];
  for (const { ref, links } of FINDINGS) {
    assert.equal(findingHref(ref), `/work#${ref.toLowerCase()}`);
    assert.ok(links.length > 0, ref);
    for (const { href } of links) assert.ok(hosts.includes(new URL(href).hostname), `${ref}: ${href}`);
    // Cantina shows a finding only after a sign-in. Its contest pages are open to anyone.
    for (const { href } of links) assert.doesNotMatch(href, /^https:\/\/cantina\.xyz\/code\//, ref);
    // A report number in the address is the number the link is labelled with.
    for (const { href, label } of links) {
      const number = /^https:\/\/reports\.immunefi\.com\/[^/]+\/(\d+)-/.exec(href)?.[1];
      if (number) assert.ok(label.includes(`#${number}`), `${ref}: ${label}`);
    }
  }
});
