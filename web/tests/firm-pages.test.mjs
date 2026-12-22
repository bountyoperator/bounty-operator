// The pages that sell the audits, held to one source each: prices, times and
// sizes to site/offers.mjs, the request form to what the server takes, and
// every link inside the site to something that is there.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { renderSite, scanTags } from '../../scripts/build-site.mjs';
import { BUDGET_ALIASES, ENGAGEMENT_LABELS, readScopeQuery } from '../public/intake/audit-request.mjs';
import { ENTRIES, search } from '../public/js/cmdk.mjs';
import { raw, textOf as words } from '../site/components.mjs';
import { auditRequestForm } from '../site/fragments/audit-request.mjs';
import { COMPETITIONS, FINDINGS } from '../site/findings.mjs';
import { OFFERS } from '../site/offers.mjs';
import { ENGAGEMENT_TYPES } from '../src/audit-request.ts';

const PUBLIC_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const ORIGIN = 'https://bountyoperator.com';

const { outputs, errors } = await renderSite();
const pathOf = (file) => (file === 'index.html' ? '/' : `/${file.replaceAll('\\', '/').replace(/\.html$/, '')}`);
const pages = new Map([...outputs].filter(([file]) => file.endsWith('.html')).map(([file, markup]) => [pathOf(file), markup]));
const tagsOf = new Map([...pages].map(([route, markup]) => [route, scanTags(markup)]));
const idsOf = new Map([...tagsOf].map(([route, tags]) => [route, new Set(tags.map((tag) => tag.attributes.get('id')).filter(Boolean))]));

const textOf = (markup) => words(raw(markup));
/** "$4,500", without the comma that ends its clause. */
const AMOUNT = /(?<!US)\$\d{1,3}(?:,\d{3})*/;
const AMOUNTS = new RegExp(AMOUNT, 'g');
const mainOf = (route) => pages.get(route).slice(pages.get(route).indexOf('<main'), pages.get(route).indexOf('</main>'));

/** Whether an address inside the site leads to a page, a part of one, or a file. */
function lands(url) {
  if (!pages.has(url.pathname)) return existsSync(path.join(PUBLIC_DIR, url.pathname));
  // The account panel is opened by its address, wherever the page loads it (public/app/account.mjs, public/theme.js).
  if (/^#account(?:\/[a-z]+)?$/.test(url.hash)) return true;
  return !url.hash || idsOf.get(url.pathname).has(decodeURIComponent(url.hash.slice(1)));
}

test('every link inside the site lands on a page, a part of one, or a file', () => {
  assert.deepEqual(errors, []);
  let checked = 0;
  for (const [route, tags] of tagsOf) {
    for (const tag of tags) {
      const href = tag.name === 'a' ? tag.attributes.get('href') : null;
      if (!href) continue;
      const url = new URL(href.replaceAll('&amp;', '&'), `${ORIGIN}${route}`);
      // Answered by the Worker, not by a file.
      if (url.origin !== ORIGIN || /^\/(?:api|v1|mcp-server)\//.test(url.pathname)) continue;
      checked += 1;
      assert.ok(lands(url), `${route}: ${href}`);
    }
  }
  assert.ok(checked > 1000, `${checked} links`);
});

// A file that git ignores is there on the computer that made it and nowhere else: the
// site check passes here and fails in every other checkout.
test('no page loads or links to a file that git ignores', (t) => {
  const files = new Set();
  for (const [route, tags] of tagsOf) {
    for (const { attributes } of tags) {
      for (const name of ['href', 'src', 'poster']) {
        const value = attributes.get(name);
        if (!value) continue;
        const url = new URL(value.replaceAll('&amp;', '&'), `${ORIGIN}${route}`);
        if (url.origin === ORIGIN && !pages.has(url.pathname) && existsSync(path.join(PUBLIC_DIR, url.pathname))) files.add(`public${url.pathname}`);
      }
    }
  }
  assert.ok(files.size > 20, `${files.size} files`);
  const { status, stdout } = spawnSync('git', ['check-ignore', '--stdin'], { cwd: path.dirname(PUBLIC_DIR), input: [...files].join('\n'), encoding: 'utf8' });
  // 0: at least one is ignored. 1: none is. Anything else: git is not here, or this is not a checkout.
  if (status !== 0 && status !== 1) return t.skip('git cannot say what it ignores here');
  assert.equal(stdout.trim(), '');
});

test('the four audits are printed with one price, size and time wherever they stand', () => {
  for (const offer of OFFERS) {
    for (const route of ['/', '/services']) {
      const text = textOf(mainOf(route));
      // The home page leaves the size to /services, which every row of its list leads to.
      for (const fact of [offer.name, offer.for, offer.price, offer.time, ...(route === '/' ? [] : [offer.size])]) {
        // /services gives the range, which starts at the price.
        const shown = fact === offer.price && route === '/services' ? offer.range : fact;
        assert.ok(text.includes(shown), `${route}: ${offer.name}: ${shown}`);
      }
    }
    for (const fact of [offer.name, offer.for, offer.size, offer.time, offer.range, offer.note ?? '']) assert.ok(textOf(mainOf('/pricing')).includes(fact), `/pricing: ${offer.name}: ${fact}`);
    assert.ok(idsOf.get('/services').has(offer.anchor), offer.anchor);
    // "From $4,500" is the low end of "$4,500 to $7,500".
    assert.equal(AMOUNT.exec(offer.price)[0], AMOUNT.exec(offer.range)[0], offer.name);
  }
  // An amount on these pages is what an audit costs or what a finding would have cost. Any other is an old price.
  const known = new Set(OFFERS.flatMap((offer) => `${offer.price} ${offer.range} ${offer.note ?? ''}`.match(AMOUNTS)));
  for (const [amount] of JSON.stringify(FINDINGS).matchAll(AMOUNTS)) known.add(amount);
  for (const route of ['/', '/services', '/contact', '/work', '/systems', '/open-source', '/workbench', '/support']) {
    const own = textOf(mainOf(route).replace(/<pre[\s\S]*?<\/pre>/g, ' '));
    for (const [amount] of own.matchAll(AMOUNTS)) assert.ok(known.has(amount), `${route}: ${amount}`);
  }
});

test('the request form offers what is sold, and the server takes every answer', () => {
  const form = String(auditRequestForm());
  const types = [...form.matchAll(/name="engagementType" value="([^"]+)"[^>]*><span class="choice__name">([^<]+)<\/span><span class="choice__price">([^<]+)</g)].map((match) => match.slice(1));
  assert.deepEqual(types.slice(0, -1), OFFERS.map((offer) => [offer.type, offer.name, offer.range]));
  assert.equal(types.at(-1)[0], 'other');
  // The script writes the same label into the text that is copied or emailed.
  for (const [type, label] of types) assert.equal(ENGAGEMENT_LABELS[type], label);
  assert.deepEqual(Object.keys(ENGAGEMENT_LABELS).sort(), [...ENGAGEMENT_TYPES].sort());

  // A budget in a link picks one that the list has.
  const budgets = form.slice(form.indexOf('id="scope-budgetRange"')).match(/<option value="[^"]*"/g).map((option) => option.slice(15, -1));
  for (const label of Object.values(BUDGET_ALIASES)) assert.ok(budgets.includes(label), label);
  for (const offer of OFFERS) assert.ok(budgets.includes(offer.range), offer.range);

  // Every link that fills in the form names a kind of audit it knows.
  let links = 0;
  for (const [route, tags] of tagsOf) {
    for (const tag of tags) {
      const url = new URL((tag.attributes.get('href') ?? '/').replaceAll('&amp;', '&'), ORIGIN);
      if (tag.name !== 'a' || url.origin !== ORIGIN || url.pathname !== '/contact' || !url.search) continue;
      links += 1;
      assert.equal(readScopeQuery(url.search).type, url.searchParams.get('type') ?? '', `${route}: ${url.search}`);
      assert.ok([...url.searchParams.keys()].every((key) => ['type', 'stack', 'budget'].includes(key)), `${route}: ${url.search}`);
    }
  }
  assert.ok(links >= OFFERS.length);
});

test('the site search prints current prices and leads to pages that are there', () => {
  for (const offer of OFFERS) {
    const entry = ENTRIES.find((candidate) => candidate.href === `/services#${offer.anchor}`);
    assert.equal(entry?.label, offer.name);
    assert.equal(entry.hint, `${offer.price}, ${offer.hours ? 'up to 25 hours a month' : offer.time}`);
  }
  for (const entry of ENTRIES) {
    assert.notEqual(Boolean(entry.href), Boolean(entry.copy), `${entry.label}: a page or a text to copy`);
    if (entry.href) assert.ok(lands(new URL(entry.href, ORIGIN)), entry.href);
  }
  const words = { 8: 'Eight', 17: 'seventeen' };
  assert.equal(ENTRIES.find((entry) => entry.href === '/work').hint, `${words[COMPETITIONS.length]} contests, ${words[FINDINGS.length]} published findings`);
});

test('the site search finds by every word, and puts what is named after the query first', () => {
  const labels = (query) => search(ENTRIES, query).map((entry) => entry.label);
  assert.equal(labels('').length, ENTRIES.length);
  // "leaderboard" is one of the words of the track record, which stands above the board in the list.
  assert.deepEqual(labels('board'), ['Bug bounty board', 'Track record']);
  assert.ok(labels('ens').includes('Track record'));
  assert.deepEqual(new Set(labels('price')), new Set(['Services and prices', 'Request an audit', ...OFFERS.map((offer) => offer.name)]));
  assert.deepEqual(labels('  RUST audit '), ['Full protocol audit']);
  assert.deepEqual(labels('no such page'), []);
});
