// Tests for the home page (web/site/pages/index.mjs), the social card that shows
// its first screen, and the slips of the two saved reviews (web/site/slip.mjs).

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { scanTags, validateMarkup } from '../../scripts/build-site.mjs';
import { REPORTS } from '../site/evidence.mjs';
import { scanStage } from '../site/exhibits.mjs';
import { renderPage } from '../site/layout.mjs';
import home from '../site/pages/index.mjs';
import { IMMUNEFI } from '../site/pages/method/_shared.mjs';
import { CARD, cardDocument } from '../site/social/card.mjs';
import { reportSlip } from '../site/slip.mjs';
import { EXAMPLES } from '../public/example.mjs';
import { checkRefs, parseReview } from '../public/parse.mjs';
import { manifestFor } from '../public/review-core.mjs';
import { assertNoBannedNames } from './private-lists.mjs';

const WEB_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const site = { pages: [home], has: () => true, preloadsFor: () => [] };
const markup = renderPage(home, site);
const tags = scanTags(markup);
// The workbench and the dialogs are fragments owned by the app; their copy is tested there.
const main = markup.slice(markup.indexOf('<main'), markup.indexOf('</main>'));
const own = main.replace(/<section[^>]*\sid="workspace"[\s\S]*?<\/section>/, ' ');

function textOf(source) {
  return source
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

const find = (name, test) => tags.filter((tag) => tag.name === name && (!test || test(tag.attributes)));

test('the home page passes the generator checks and has one h1', () => {
  const { errors, warnings } = validateMarkup(markup, () => true);
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings, []);
  assert.equal(home.path, '/');
  assert.equal(find('h1').length, 1);
});



test('the proof strip links the three leaderboards, profile, and firm pages', async () => {
  // Each link is parsed and compared whole: origin and path, not a substring of the href.
  const links = find('a').map((tag) => new URL(tag.attributes.get('href'), 'https://bountyoperator.com'));
  const linksTo = (origin, pathname) => links.some((url) => url.origin === origin && url.pathname === pathname && url.search === '' && url.hash === '');
  for (const board of ['audit-comp-firelight-1', 'audit-comp-quantus', 'audit-competition-ens']) {
    assert.ok(linksTo('https://immunefi.com', `/audit-competition/${board}/leaderboard/`), `no link to the ${board} leaderboard`);
  }
  for (const route of ['/services', '/work', '/systems', '/open-source', '/method']) {
    assert.ok(linksTo('https://bountyoperator.com', route), `no link to ${route}`);
  }
  assert.match(textOf(markup), /Built by\s+Tradi3/);
  const text = textOf(own);
  // One wording for the ENS result on every short proof line.
  assert.match(text, /17 valid Critical submissions in Immunefi’s ENS competition, the most of 186 researchers/);
  assert.doesNotMatch(text, /including duplicates|Critical-rated|listed researchers/);
  assert.match(text, /2nd\s*(?:\/|of)\s*133/);
  // The same count wherever the result is stated: 133 is the board's last rank (two more rows are disqualified).
  for (const file of ['public/guide.html', 'public/method.html', 'public/gauntlet.html', 'public/llms.txt', '../README.md', '../docs/public-results.md']) {
    const stated = await readFile(path.join(WEB_DIR, file), 'utf8');
    assert.match(stated, /2nd of 133/, file);
    assert.doesNotMatch(stated, /2nd of 135/, file);
    // The all-time rank moves from day to day: wherever it is printed, the profile it was read
    // from is linked and the day it was read stands beside the number.
    assert.ok(stated.includes(IMMUNEFI.profile), `${file}: the Immunefi profile is linked`);
    const mentions = [...stated.matchAll(new RegExp(`\\b${IMMUNEFI.rank}\\b`, 'g'))];
    assert.ok(mentions.length >= 1, `${file}: the all-time rank is stated`);
    for (const mention of mentions) {
      assert.ok(stated.slice(mention.index, mention.index + 160).includes(IMMUNEFI.readOn), `${file}: the rank is given with the day it was read`);
    }
  }
  assert.match(text, /8th\s*(?:\/|of)\s*65/);
  assert.ok(linksTo('https://immunefi.com', '/profile/Tradi3/'), 'no link to the Immunefi profile');
  assert.match(text, new RegExp(`${IMMUNEFI.badge} on Immunefi\\s*: ${IMMUNEFI.rank} on its all-time leaderboard on ${IMMUNEFI.readOn}`));
});

test('the first screen shows one real finding, and the page goes on to the evidence, the price and the request', () => {
  const hero = main.slice(main.indexOf('<section class="firm-hero"'), main.indexOf('id="findings"'));
  const text = textOf(hero);
  // The same name as the page shows it and as the wallet signs it, with the report it comes from.
  assert.match(text, /What the page shows yourname\.eth/);
  assert.match(text, /What the wallet signs/);
  assert.match(text, /U\+200B, an invisible character/);
  assert.ok(hero.includes(`href="${REPORTS.ens.href}"`), 'the finding links to its published report');
  // A screen reader hears the difference in a sentence; the drawn letters are hidden from it.
  assert.match(hero, /<p class="visually-hidden">The page shows yourname\.eth\. The wallet signs a different name/);
  for (const row of hero.match(/<div class="scan__row"[^>]*>/g)) assert.match(row, /aria-hidden="true"/);
  assert.match(hero, /<button class="scan__again" type="button" data-scan-again hidden>/, 'the button waits for the script that serves it');

  for (const id of ['findings', 'track-record', 'services', 'systems', 'faq', 'scope-request']) assert.match(main, new RegExp(`id="${id}"`), id);
  assert.match(main, /href="\/contact"/);
  assert.match(main, /audits@bountyoperator\.com/);
  // The request form has one address, /contact, and earlier designs are gone.
  assert.doesNotMatch(main, /id="audit-scope-form"|BOUNTY OPERATOR \/\/ VERIFY-PIPE|spec-960\.webp|Meet Spec|A bug with standards/);
  assert.doesNotMatch(markup, /data-vault-cutaway|data-agent-console|data-scope-calibrator|<canvas|gallery-hero/);
});

test('every excerpt on the home page names its report and links to it', () => {
  const excerpts = [...main.matchAll(/<figure class="code excerpt" data-report="(\d+)">/g)].map((match) => Number(match[1]));
  assert.deepEqual(excerpts, [REPORTS.ens, REPORTS.plether, REPORTS.quantus, REPORTS.base].map((report) => report.number));
  for (const report of Object.values(REPORTS)) assert.ok(main.includes(`href="${report.href}"`), `#${report.number}`);
  // No other code is printed: a line without a report behind it has no place on the page.
  assert.equal(main.split('<pre').length - 1, excerpts.length);
});

test('structured data: website, organization, professional service, and an FAQ that matches the visible text', () => {
  const types = home.jsonld.map((entry) => entry['@type']);
  assert.deepEqual(types, ['WebSite', 'Organization', 'ProfessionalService', 'FAQPage']);
  // The name a search engine prints for the site, with the spellings that mean the same site.
  assert.deepEqual([home.jsonld[0].name, home.jsonld[0].alternateName, home.jsonld[0].url], ['Bounty Operator', ['BountyOperator', 'bountyoperator.com'], 'https://bountyoperator.com/']);
  assert.equal(home.jsonld[2].founder.name, 'Tradi3');
  assert.equal(home.jsonld[2].founder.url, 'https://immunefi.com/profile/Tradi3/');
  assert.ok(Array.isArray(home.jsonld[2].serviceType) && home.jsonld[2].serviceType.length >= 5);

  const faq = home.jsonld[3].mainEntity;
  assert.ok(faq.length >= 4);
  const visible = textOf(main.slice(main.indexOf('id="faq"')));
  for (const entry of faq) {
    assert.ok(visible.includes(entry.name), entry.name);
    assert.ok(visible.includes(entry.acceptedAnswer.text), `answer to "${entry.name}"`);
  }
});

test('the copy carries no hedges, no third-party method names and no personal name', () => {
  // The source excerpt in the hero is code from the example's contract, not copy.
  const text = textOf(own.replace(/<pre[\s\S]*?<\/pre>/g, ' '));
  const banned = [
    /\bmay\b/i, /\bmight\b/i, /can help/i, /not a guarantee/i, /\bcannot\b/i, /this is not an audit/i, /\bsimply\b/i, /\bpowerful\b/i,
    /!/,
  ];
  for (const pattern of banned) assert.doesNotMatch(text, pattern);
  // Names that must stay out are read from lists git ignores (./private-lists.mjs): a pattern here would publish the name it guards.
  assertNoBannedNames(text, 'the home page', { page: '/' });
  // One em dash is allowed: the one in the <title>. None in the body copy.
  assert.doesNotMatch(text, /—/);
});

test('no markup the CSP would block, and no .html links', () => {
  assert.equal(tags.filter((tag) => tag.attributes.has('style')).length, 0);
  assert.equal(find('style').length, 0);
  for (const tag of find('a')) assert.doesNotMatch(tag.attributes.get('href') ?? '', /\.html(?:$|[?#])/);
});

for (const example of EXAMPLES) {
  test(`the ${example.id} slip shows the saved verdict, draft and cited source`, async () => {
    const slip = String(reportSlip(example.id));
    const manifest = await manifestFor(example.files);
    const parsed = parseReview(example.review, { labels: manifest.map((entry) => entry.label) });
    assert.equal(parsed.ok, true);
    assert.deepEqual(checkRefs(parsed, manifest), []);
    const finding = parsed.findings[0];
    const draft = example.files.find((file) => /draft/i.test(file.name)).content;
    const title = /^#\s+(.+)$/m.exec(draft)[1].trim();
    const claimed = /^Severity:\s*(\w+)/im.exec(draft)[1].toLowerCase();
    assert.ok(textOf(slip).includes(title));
    assert.ok(textOf(slip).includes(parsed.headline));
    assert.ok(textOf(slip).includes(example.model));
    assert.match(slip, new RegExp(`<dt>Code supports</dt><dd><span class="chip sev" data-sev="${finding.severity}"`));
    assert.match(slip, new RegExp(`data-verdict="${parsed.verdict}"`));
    assert.match(slip, /data-status="example"/);
    if (claimed === finding.severity) {
      assert.doesNotMatch(slip, /<s\b|slip__claimed/);
    } else {
      assert.match(slip, new RegExp(`<s class="slip__claimed"><span class="chip sev" data-sev="${claimed}"`));
    }

    const location = finding.locations[0];
    const file = example.files[manifest.findIndex((entry) => entry.label === location.label)];
    const lines = file.content.split('\n');
    const shown = [...slip.matchAll(/<span class="code__line[^"]*" data-n="(\d+)">([\s\S]*?)<\/span>/g)];
    assert.ok(shown.length > 0);
    for (const [, number, code] of shown) {
      assert.ok(Number(number) >= location.start && Number(number) <= location.end);
      assert.equal(textOf(code), textOf(lines[Number(number) - 1]));
    }
  });
}

test('the Halyard slip keeps its Critical, and an unknown id stops the build', () => {
  const halyard = String(reportSlip('confirmed-critical'));
  assert.equal([...halyard.matchAll(/data-sev="critical"/g)].length, 2);
  assert.match(halyard, /data-verdict="submit"/);
  assert.ok(textOf(halyard).includes('if (isOwner[signer]) approvals++;'));
  assert.throws(() => reportSlip('missing-example'), /unknown example/);
});

test('the social card is the first screen of the home page at 1200 x 630', async () => {
  assert.deepEqual(CARD, { width: 1200, height: 630 });
  const card = cardDocument();
  assert.match(card, /<html lang="en">/);
  // The same heading, and the scan printed by the same function.
  const heading = (source) => textOf(source.slice(source.indexOf('<h1'), source.indexOf('</h1>')));
  assert.equal(heading(card), heading(main));
  assert.ok(card.includes(String(scanStage())));
  assert.match(textOf(card), /bountyoperator\.com/);
  assert.doesNotMatch(card, /\sstyle="|brand\/spec-960\.webp/);
  // The saved source of the image is the one this module writes.
  assert.equal((await readFile(path.join(WEB_DIR, 'site', 'social', 'card.html'), 'utf8')).replace(/\r\n/g, '\n'), card);

  const png = await readFile(path.join(WEB_DIR, 'public', 'social-firm-v1.png'));
  assert.equal(png.readUInt32BE(16), CARD.width);
  assert.equal(png.readUInt32BE(20), CARD.height);
});

test('each place links to the public leaderboard it was read from', () => {
  const places = [...main.matchAll(/<li class="place">([\s\S]*?)<\/li>/g)].map((match) => match[1]);
  const expected = [
    ['2nd of 133', 'Firelight', 'audit-comp-firelight-1'],
    ['8th of 65', 'Quantus', 'audit-comp-quantus'],
    ['15th of 186', 'ENS', 'audit-competition-ens'],
  ];
  assert.equal(places.length, expected.length);
  expected.forEach(([place, program, board], index) => {
    assert.ok(textOf(places[index]).startsWith(`${place} ${program},`), place);
    assert.ok(places[index].includes(`href="https://immunefi.com/audit-competition/${board}/leaderboard/"`), board);
  });
});

test('the scanned name keeps its letters in forced colours, where its filter and its blending would not show', async () => {
  const firm = (await readFile(path.join(WEB_DIR, 'public', 'css', 'firm.css'), 'utf8')).replace(/\r\n/g, '\n');
  assert.match(firm, /@media \(forced-colors: active\) \{\n  \.scan__l \{\n    color: CanvasText;\n    filter: none;/);
});
