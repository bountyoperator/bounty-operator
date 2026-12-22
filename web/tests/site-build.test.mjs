// Tests for the static page generator, the HTML helpers and the token blocks.

import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { buildSite, modulePreloads, outputFile, renderSite, scanTags, sitemapXml, validateMarkup } from '../../scripts/build-site.mjs';
import { attrs, codeBlock, faq, findingCard, html, inline, raw, refChip, stackTable, textOf } from '../site/components.mjs';
import { SITE, breadcrumbsLd, faqPageLd, renderPage } from '../site/layout.mjs';

const WEB_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const COMPONENTS_URL = pathToFileURL(path.join(WEB_DIR, 'site', 'components.mjs')).href;
const DESCRIPTION = 'A description that is comfortably longer than the fifty character minimum.';

/** A throwaway site: pages are written as modules, the public directory starts empty. */
async function fixtureSite(pages, publicFiles = {}) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'bo-site-'));
  const siteDir = path.join(root, 'site');
  const publicDir = path.join(root, 'public');
  await mkdir(path.join(siteDir, 'pages'), { recursive: true });
  await mkdir(publicDir, { recursive: true });

  for (const [name, source] of Object.entries(pages)) {
    const file = path.join(siteDir, 'pages', name);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, `import { html } from '${COMPONENTS_URL}';\n${source}\n`);
  }
  // Every page links to these from the shared head, header and footer.
  const shared = ['index.html', 'guide.html', 'mcp.html', 'tools.html', 'privacy.html', 'terms.html', 'theme.js', 'favicon.ico', 'icon.svg', 'apple-touch-icon.png', 'site.webmanifest', 'css/base.css'];
  for (const name of [...shared, ...Object.keys(publicFiles)]) {
    const file = path.join(publicDir, name);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, publicFiles[name] ?? 'hand-written');
  }
  return { root, siteDir, publicDir, cleanup: () => rm(root, { recursive: true, force: true }) };
}

function pageSource({ path: pagePath, title, body = '<h1>Title</h1>', extra = '' }) {
  return `export default { path: '${pagePath}', title: '${title}', description: '${DESCRIPTION}', ${extra} body: html\`${body}\` };`;
}

test('html escapes interpolated values and passes trusted markup through', () => {
  const hostile = '<img src=x onerror="alert(1)">';
  assert.equal(html`<p>${hostile}</p>`.toString(), '<p>&lt;img src=x onerror=&quot;alert(1)&quot;&gt;</p>');
  assert.equal(html`<p>${raw('<b>ok</b>')}</p>`.toString(), '<p><b>ok</b></p>');
  assert.equal(html`<ul>${['a', 'b'].map((item) => html`<li>${item}</li>`)}</ul>`.toString(), '<ul><li>a</li><li>b</li></ul>');
  assert.equal(html`<p>${null}${undefined}${false}${0}</p>`.toString(), '<p>0</p>');
  assert.equal(html`<a title="${'"quoted"'}">x</a>`.toString(), '<a title="&quot;quoted&quot;">x</a>');
});

test('attrs drops empty values and refuses attributes the CSP forbids', () => {
  assert.equal(attrs({ id: 'a', hidden: true, title: null, 'data-x': false }).toString(), ' id="a" hidden');
  assert.throws(() => attrs({ style: 'color:red' }), /CSP/);
  assert.throws(() => attrs({ onclick: 'run()' }), /CSP/);
  assert.throws(() => attrs({ 'bad name': 'x' }), /Invalid attribute name/);
});

test('inline turns backtick spans into code elements and escapes the rest', () => {
  assert.equal(html`${inline('call `exit()` <now>')}`.toString(), 'call <code>exit()</code> &lt;now&gt;');
  assert.equal(textOf(html`<p>a <b>b</b> &amp; c</p>`), 'a b & c');
});

test('codeBlock numbers lines from start and marks highlighted, flagged and dimmed lines', () => {
  const markup = codeBlock({ code: 'a < b\nc\nd', start: 10, highlight: [11], flag: [12], dim: [10] }).toString();
  assert.match(markup, /<span class="code__line is-dim" data-n="10">a &lt; b\n<\/span>/);
  assert.match(markup, /<span class="code__line is-hl" data-n="11">c\n<\/span>/);
  assert.match(markup, /<span class="code__line is-flag" data-n="12">d\n<\/span>/);
  assert.doesNotMatch(markup, /data-copy/);
});

test('refChip splits the file from the line range', () => {
  const markup = refChip('input-1/src/Vault.sol:60-69').toString();
  assert.match(markup, /<span class="ref__file">input-1\/src\/Vault\.sol<\/span><span class="ref__lines">:60-69<\/span>/);
  assert.match(refChip({ label: 'input-2/a.py', start: 4, end: 4 }).toString(), /ref__lines">:4</);
});

test('findingCard renders the rows in ledger order with their states', () => {
  const markup = findingCard({
    id: 'F-7',
    title: 'Title with `code`',
    severity: 'high',
    basis: 'needs-test',
    locations: [{ label: 'input-1/a.sol', start: 3, end: 9 }],
    impact: 'Impact.',
    path: ['One.', 'Two.'],
    counterargument: { objection: 'Objection.', status: 'open', why: 'Why.' },
    gap: 'none',
    fix: 'Fix.',
    next: 'Next.',
  }).toString();

  const rails = [...markup.matchAll(/data-rail="([a-z]+)"/g)].map((match) => match[1]);
  assert.deepEqual(rails, ['impact', 'observed', 'counter', 'gap', 'fix', 'next']);
  assert.match(markup, /class="chip sev" data-sev="high"/);
  assert.match(markup, /data-status="needs-test"/);
  assert.match(markup, /data-rail="counter" data-status="open"/);
  assert.match(markup, /data-rail="gap" data-status="none"/);
  assert.match(markup, /<h3 class="finding__title" id="f-7-title">Title with <code>code<\/code><\/h3>/);
});

test('scanTags reads attributes and skips escaped text', () => {
  const tags = scanTags('<p class="a" hidden>style="x" &lt;script&gt;</p><script type="application/ld+json">{"a":"<b>"}</script><a href=/x>y</a>');
  assert.deepEqual(tags.map((tag) => tag.name), ['p', 'script', 'a']);
  assert.equal(tags[0].attributes.get('class'), 'a');
  assert.equal(tags[0].attributes.has('style'), false);
  assert.equal(tags[1].content, '{"a":"<b>"}');
  assert.equal(tags[2].attributes.get('href'), '/x');
});

test('validateMarkup rejects what the CSP and the linking rules forbid', () => {
  const resolves = (pathname) => pathname === '/guide';
  const check = (markup) => validateMarkup(`<h1>t</h1>${markup}`, resolves);

  assert.match(check('<script>run()</script>').errors.join(), /inline <script>/);
  assert.match(check('<script src="https://cdn.example/x.js"></script>').errors.join(), /external script/);
  assert.match(check('<style>p{}</style>').errors.join(), /inline <style>/);
  assert.match(check('<p style="color:red">x</p>').errors.join(), /style attribute/);
  assert.match(check('<button onclick="run()">x</button>').errors.join(), /inline event handler onclick/);
  assert.match(check('<a href="/guide.html">x</a>').errors.join(), /ends in \.html/);
  assert.match(check('<a href="guide">x</a>').errors.join(), /relative link/);
  assert.match(check('<a href="/guide/">x</a>').errors.join(), /trailing slash/);
  assert.match(check('<a href="javascript:run()">x</a>').errors.join(), /javascript: URL/);
  assert.match(check('<img src="/a.png">').errors.join(), /no alt attribute/);
  assert.match(check('<p id="a"></p><p id="a"></p>').errors.join(), /id "a" is used 2 times/);
  assert.match(check('<script type="application/ld+json">{broken</script>').errors.join(), /JSON-LD block does not parse/);
  assert.deepEqual(check('<a href="/missing#top">x</a>').unresolved, ['/missing#top']);

  const clean = check('<a href="/guide#steps">x</a><a href="https://example.com/a.html">y</a><a href="mailto:a@b.c">z</a><script type="application/ld+json">{"a":1}</script>');
  assert.deepEqual(clean.errors, []);
  assert.deepEqual(clean.unresolved, []);
});

test('outputFile maps extensionless paths to html files', () => {
  assert.equal(outputFile('/'), 'index.html');
  assert.equal(outputFile('/guide'), 'guide.html');
  assert.equal(outputFile('/tools/report-check'), 'tools/report-check.html');
});

test('sitemapXml lists indexable pages with extensionless URLs', () => {
  const xml = sitemapXml([
    { path: '/guide', lastmod: '2026-10-02' },
    { path: '/' },
    { path: '/404', robots: 'noindex' },
    { path: '/_kit', dev: true },
    { path: '/hidden', sitemap: false },
  ]);
  assert.match(xml, /<loc>https:\/\/bountyoperator\.com\/<\/loc><\/url>/);
  assert.match(xml, /<loc>https:\/\/bountyoperator\.com\/guide<\/loc><lastmod>2026-10-02<\/lastmod>/);
  assert.doesNotMatch(xml, /404|_kit|hidden|\.html/);
});

test('renderPage emits the head contract and no markup the CSP would block', () => {
  const page = {
    path: '/tools/report-check',
    title: 'Report check | Bounty Operator',
    description: DESCRIPTION,
    nav: 'open-source',
    styles: ['/css/tools.css'],
    scripts: ['/tools/report-check.mjs'],
    jsonld: [breadcrumbsLd([{ name: 'Tools', path: '/tools' }]), faqPageLd([{ q: 'Q </script>', a: html`<p>A</p>` }])],
    body: html`<h1>Report check</h1>`,
  };
  const site = {
    has: (pathname) => ['/open-source', '/services', '/contact'].includes(pathname),
    pages: [page],
    preloadsFor: () => ['/parse.mjs'],
  };
  const markup = renderPage(page, site);

  assert.match(markup, /<link rel="canonical" href="https:\/\/bountyoperator\.com\/tools\/report-check">/);
  assert.match(markup, /<meta name="twitter:card" content="summary_large_image">/);
  // One look, on white: one colour scheme and one theme colour, the page's own.
  assert.match(markup, /<meta name="color-scheme" content="light">/);
  assert.equal([...markup.matchAll(/<meta name="theme-color" content="#ffffff">/g)].length, 1);
  assert.equal([...markup.matchAll(/<meta name="theme-color"/g)].length, 1);
  assert.doesNotMatch(markup, /data-theme-toggle|theme-toggle/);
  assert.match(markup, /<script src="\/theme\.js"><\/script>/);
  // Shared headings stay quiet; only the page's functional modules are loaded.
  assert.deepEqual([...markup.matchAll(/<script type="module" src="([^"]+)"/g)].map((match) => match[1]), ['/tools/report-check.mjs']);
  assert.match(markup, /<link rel="stylesheet" href="\/css\/base\.css">\n<link rel="stylesheet" href="\/css\/tools\.css">/);
  // The page's modules load at low priority, so they do not compete with what the first paint needs.
  assert.match(markup, /<link rel="modulepreload" href="\/parse\.mjs" fetchpriority="low">/);
  assert.match(markup, /<script type="module" src="\/tools\/report-check\.mjs" fetchpriority="low"><\/script>/);
  // What the first paint needs keeps the browser's own priority: the stylesheets, the theme script and the font.
  for (const tag of markup.match(/<link rel="(?:stylesheet|preload)"[^>]*>|<script src="\/theme\.js"[^>]*>/g)) assert.doesNotMatch(tag, /fetchpriority/, tag);
  assert.equal(markup.split('fetchpriority="low"').length - 1, markup.split('rel="modulepreload"').length - 1 + markup.split('<script type="module"').length - 1, 'only the modules carry it');
  assert.match(markup, /<a href="\/open-source" aria-current="page">Open Source<\/a>/);
  assert.match(markup, /<a href="\/services">Services<\/a>/);
  // The header asks for an audit request, not for a sign-up.
  assert.match(markup, /class="btn btn--primary btn--sm site-header__cta" href="\/contact"/);
  assert.doesNotMatch(markup, /id="account-button"/);
  // The phone header's Menu button names the navigation it opens.
  assert.match(markup, /<nav class="site-nav" id="site-nav" aria-label="Main">/);
  assert.ok(markup.includes('class="btn btn--quiet btn--icon site-header__menu" type="button" aria-expanded="false" aria-controls="site-nav" data-menu-toggle'));
  assert.match(markup, /audits@bountyoperator\.com/);
  assert.match(markup, /Built by <a href="https:\/\/immunefi\.com\/profile\/Tradi3\/"/);
  assert.doesNotMatch(markup, /Q <\/script>/);

  const { errors } = validateMarkup(markup, () => true);
  assert.deepEqual(errors, []);

  const home = renderPage({ ...page, path: '/', nav: undefined }, { has: () => false, pages: [] });
  assert.doesNotMatch(home, /id="account-button"/);
  // A page that does not exist has no link in the header or the footer.
  assert.doesNotMatch(home, /Track Record|Open Source/);
});

test('the header and footer link firm pages, open source, and trust pages once those pages exist', () => {
  const page = { path: '/services', title: 'Services | Bounty Operator', description: DESCRIPTION, nav: 'services', body: html`<h1>Services</h1>` };
  const all = { has: () => true, pages: [page] };
  const inner = renderPage(page, all);
  assert.match(inner, /<a href="\/services" aria-current="page">Services<\/a>/);
  assert.match(inner, /<nav class="site-nav"[\s\S]*?<a href="\/work">Track Record<\/a>/);
  assert.match(inner, /<nav class="site-nav"[\s\S]*?<a href="\/open-source">Open Source<\/a>/);
  assert.doesNotMatch(inner, /href="\/#pricing"/);
  for (const href of ['/services', '/work', '/systems', '/contact', '/security', '/open-source', '/tools', '/privacy', '/terms', '/licenses', '/support']) {
    assert.match(inner.slice(inner.indexOf('<footer')), new RegExp(`<a href="${href}">`), href);
  }

  // On /contact the header CTA jumps directly to the scope form on the page.
  const contact = renderPage({ ...page, path: '/contact', nav: undefined }, all);
  assert.match(contact, /class="btn btn--primary btn--sm site-header__cta" href="#audit-request"/);

  // Until optional pages exist, nothing links to them.
  const bare = renderPage(page, { has: () => false, pages: [page] });
  assert.doesNotMatch(bare, /href="\/services"|href="\/method"|href="\/security"|href="\/open-source"/);
});

// With scripts off, narrow screens wrap the firm nav cleanly without horizontal overflow.
// With scripts on, a phone puts the nav in the sheet that Menu opens.
test('without scripts every header link wraps cleanly on narrow screens, never a sideways scroll', async () => {
  const css = (await readFile(path.join(WEB_DIR, 'public', 'css', 'base.css'), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
  const block = (open) => {
    const chunks = [];
    let from = 0;
    while (from < css.length) {
      const start = css.indexOf(open, from);
      if (start < 0) break;
      let depth = 0;
      let end = -1;
      for (let index = css.indexOf('{', start); index < css.length; index += 1) {
        if (css[index] === '{') depth += 1;
        else if (css[index] === '}' && (depth -= 1) === 0) {
          end = index;
          break;
        }
      }
      if (end < 0) throw new Error(`the block ${open} does not close`);
      chunks.push(css.slice(css.indexOf('{', start) + 1, end));
      from = end + 1;
    }
    assert.ok(chunks.length > 0, `no block opens with ${open}`);
    return chunks.join('\n');
  };
  const narrow = block('@media (max-width: 59.99em) {');
  assert.match(narrow, /\.site-header__inner \{[\s\S]*?flex-wrap: wrap;/);
  assert.match(narrow, /\.site-nav ul \{[\s\S]*?flex-wrap: wrap;/);
  // Nothing in the header can scroll sideways or size the row past the screen.
  for (const rule of css.matchAll(/([^{}]*\.site-(?:nav|header)[^{}]*)\{([^{}]*)\}/g)) {
    assert.doesNotMatch(rule[2], /overflow(?:-x)?:\s*(?:auto|scroll)|width:\s*max-content|scrollbar-width/, rule[1].trim());
  }
  // Under 480px the button is smaller, so the brand, the button and Menu fit one row. Under 388px the name would push Menu off the screen, so the mark stands alone.
  assert.match(block('@media (max-width: 29.99em) {'), /\.site-header__cta \{/);
  assert.match(block('@media (max-width: 24.24em) {'), /\.site-header \.brand__name \{/);

  // The script that scrolled the current link into view is gone with the scroll.
  assert.doesNotMatch(await readFile(path.join(WEB_DIR, 'public', 'theme.js'), 'utf8'), /site-nav|scrollLeft/);

  // Four firm pages, and nothing else.
  const nav = renderPage({ path: '/services', title: 'Services | Bounty Operator', description: DESCRIPTION, nav: 'services', body: html`<h1>Services</h1>` }, { has: () => true, pages: [] });
  const labels = [...nav.slice(nav.indexOf('<nav class="site-nav"'), nav.indexOf('</nav>')).matchAll(/<a [^>]*>([^<]+)<\/a>/g)].map((match) => match[1]);
  assert.deepEqual(labels, ['Services', 'Track Record', 'Systems', 'Open Source']);
});

test('under 960px with scripts the header is one row that stays, and Menu opens the nav sheet', async () => {
  const css = (await readFile(path.join(WEB_DIR, 'public', 'css', 'base.css'), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
  const start = css.indexOf('@media (max-width: 59.99em) {\n  :root[data-js] .site-header {');
  assert.ok(start >= 0, 'the narrow header block');
  let depth = 0;
  let end = css.indexOf('{', start);
  for (; end < css.length; end += 1) {
    if (css[end] === '{') depth += 1;
    else if (css[end] === '}' && (depth -= 1) === 0) break;
  }
  const phone = css.slice(start, end);
  assert.match(phone, /:root\[data-js\] \.site-header \{\s*position: sticky;\s*\}/);
  assert.match(phone, /:root\[data-js\] \.site-header__menu \{\s*display: inline-flex;\s*\}/);
  assert.match(phone, /:root\[data-js\] \.site-nav:not\(\[data-menu-open\]\) \{\s*display: none;\s*\}/);
  assert.match(phone, /:root\[data-js\] \.site-nav\[data-menu-open\] li \{\s*border-bottom: 1px solid var\(--line\);\s*\}/);
  // Its entrance runs only while the page's motion is on.
  assert.match(phone, /:root\[data-motion="on"\] \.site-nav\[data-menu-open\] \{\s*animation: nav-sheet-in /);
  assert.doesNotMatch(phone, /prefers-reduced-motion/);
  // Wider screens never show the button, and nothing folds the links away where no script runs.
  assert.match(css, /\n\.site-header__menu \{[^}]*display: none;/);
  for (const rule of css.matchAll(/([^{}]*\.site-nav[^{}]*)\{([^{}]*)\}/g)) {
    if (/display:\s*none/.test(rule[2]) && !/!important/.test(rule[2])) assert.match(rule[1], /:root\[data-js\]/, rule[1].trim());
  }
});

test('theme.js: Menu opens and closes the navigation, moves focus into it, and Escape or a link closes it', async () => {
  const vm = await import('node:vm');
  const source = await readFile(path.join(WEB_DIR, 'public', 'theme.js'), 'utf8');
  const listeners = new Map();
  const rootAttributes = new Map();
  const node = (name, parent = null) => {
    const attributes = new Map();
    const self = {
      name,
      parent,
      focused: false,
      getAttribute: (key) => (attributes.has(key) ? attributes.get(key) : null),
      setAttribute: (key, value) => attributes.set(key, String(value)),
      removeAttribute: (key) => attributes.delete(key),
      hasAttribute: (key) => attributes.has(key),
      contains: (other) => {
        for (let at = other; at; at = at.parent) if (at === self) return true;
        return false;
      },
      focus: () => {
        document.activeElement = self;
      },
      closest: (selector) => {
        for (let at = self; at; at = at.parent) if (at.matches(selector)) return at;
        return null;
      },
      matches: () => false,
    };
    return self;
  };
  const nav = node('nav');
  const first = node('first link', nav);
  const second = node('second link', nav);
  const toggle = node('toggle');
  const elsewhere = node('link elsewhere');
  toggle.setAttribute('aria-controls', 'site-nav');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.matches = (selector) => selector === '[data-menu-toggle]';
  for (const link of [first, second, elsewhere]) link.matches = (selector) => selector === 'a[href]';
  nav.querySelector = (selector) => (selector === 'a[href]' ? first : null);
  const document = {
    activeElement: null,
    documentElement: { setAttribute: (key, value) => rootAttributes.set(key, value), getAttribute: (key) => rootAttributes.get(key) ?? null },
    getElementById: (id) => (id === 'site-nav' ? nav : null),
    querySelectorAll: (selector) => (selector === '[data-menu-toggle][aria-expanded="true"]' && toggle.getAttribute('aria-expanded') === 'true' ? [toggle] : []),
    querySelector: () => null,
    addEventListener: (type, handler) => listeners.set(type, handler),
    dispatchEvent: () => {},
  };
  const store = new Map([['bo:known', '1']]);
  const window = {
    localStorage: { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: (key) => store.delete(key) },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    addEventListener() {},
    setTimeout,
  };
  vm.runInNewContext(source, { window, document, navigator: {}, CustomEvent: class {} });
  const click = (target) => listeners.get('click')({ target });
  const key = (target, name) => listeners.get('keydown')({ target, key: name, defaultPrevented: false });
  const open = () => [toggle.getAttribute('aria-expanded'), nav.hasAttribute('data-menu-open')];

  // Before the first paint: scripts run, and this browser has signed in before.
  assert.ok(rootAttributes.has('data-js'));
  assert.ok(rootAttributes.has('data-known'));

  click(toggle);
  assert.deepEqual(open(), ['true', true]);
  assert.equal(document.activeElement, first, 'focus moves to the first link, which comes before the button in the page');
  key(second, 'Escape');
  assert.deepEqual(open(), ['false', false]);
  assert.equal(document.activeElement, toggle, 'Escape puts focus back on the button');
  // Escape anywhere else, a dialog for one, leaves the closed menu and the focus alone.
  document.activeElement = elsewhere;
  key(elsewhere, 'Escape');
  assert.equal(document.activeElement, elsewhere);

  click(toggle);
  click(toggle);
  assert.deepEqual(open(), ['false', false], 'the button closes what it opened');
  click(toggle);
  click(elsewhere);
  assert.deepEqual(open(), ['true', true], 'a link outside the menu leaves it open');
  click(second);
  assert.deepEqual(open(), ['false', false], 'choosing a link in the menu closes it');

  // A new browser, or blocked storage, gets no data-known: the control reads Sign up.
  rootAttributes.clear();
  store.clear();
  vm.runInNewContext(source, { window, document, navigator: {}, CustomEvent: class {} });
  assert.ok(rootAttributes.has('data-js'));
  assert.ok(!rootAttributes.has('data-known'));
});

test('faq and faqPageLd share one list of items', () => {
  const items = [{ q: 'What do you keep?', a: 'Account and `passkey` records.' }];
  assert.match(faq(items).toString(), /<summary class="accordion__summary">What do you keep\?<\/summary>/);
  assert.equal(faqPageLd(items).mainEntity[0].acceptedAnswer.text, 'Account and passkey records.');
});

test('renderSite reports duplicate paths, duplicate titles and bad descriptions', async () => {
  const site = await fixtureSite({
    'a.mjs': pageSource({ path: '/a', title: 'Same' }),
    'b.mjs': pageSource({ path: '/a', title: 'Same' }),
    'c.mjs': `export default { path: '/c.html', title: 'C', description: 'too short', body: '<h1>not html</h1>' };`,
    'helpers.mjs': 'export const shared = 1;',
  });
  try {
    const { errors } = await renderSite(site);
    const all = errors.join('\n');
    assert.match(all, /b\.mjs: path \/a is already used by a\.mjs/);
    assert.match(all, /b\.mjs: title "Same" is already used by a\.mjs/);
    assert.match(all, /c\.mjs: path must be extensionless/);
    assert.match(all, /c\.mjs: description must be 50-160 characters \(it is 9\)/);
    assert.match(all, /c\.mjs: body must be the result of the html/);
  } finally {
    await site.cleanup();
  }
});

test('buildSite writes pages, tracks them, removes only its own stale output and checks drift', async () => {
  const site = await fixtureSite({
    'index.mjs': pageSource({ path: '/', title: 'Home', body: '<h1>Home</h1><a href="/tools/verify">Verify</a>' }),
    'tools/verify.mjs': pageSource({ path: '/tools/verify', title: 'Verify', extra: "lastmod: '2026-10-02'," }),
    '_kit.mjs': pageSource({ path: '/_kit', title: 'Kit', extra: 'dev: true,' }),
  });
  const read = (name) => readFile(path.join(site.publicDir, name), 'utf8');
  try {
    const dev = await buildSite({ ...site, dev: true });
    assert.equal(dev.ok, true, dev.errors.join('\n'));
    assert.deepEqual(dev.written.sort(), ['_kit.html', 'index.html', 'sitemap.xml', 'tools/verify.html']);
    assert.match(await read('_kit.html'), /<meta name="robots" content="noindex, nofollow">/);
    assert.doesNotMatch(await read('sitemap.xml'), /_kit/);

    // A production build drops the dev page it generated earlier and leaves hand-written files alone.
    const production = await buildSite(site);
    assert.equal(production.ok, true, production.errors.join('\n'));
    assert.deepEqual(production.removed, ['_kit.html']);
    assert.equal(existsSync(path.join(site.publicDir, '_kit.html')), false);
    assert.equal(await read('guide.html'), 'hand-written');
    assert.deepEqual(JSON.parse(await readFile(path.join(site.siteDir, '.generated.json'), 'utf8')).files, ['index.html', 'sitemap.xml', 'tools/verify.html']);

    assert.equal((await buildSite({ ...site, check: true })).ok, true);
    await writeFile(path.join(site.publicDir, 'index.html'), 'edited by hand');
    const drift = await buildSite({ ...site, check: true });
    assert.equal(drift.ok, false);
    assert.deepEqual(drift.problems, ['index.html is out of date']);
    assert.equal(await read('index.html'), 'edited by hand');
  } finally {
    await site.cleanup();
  }
});

test('an unresolved internal link fails a production build and only warns in a dev build', async () => {
  const site = await fixtureSite({
    'index.mjs': pageSource({ path: '/', title: 'Home', body: '<h1>Home</h1><a href="/not-written-yet">x</a>' }),
  });
  try {
    const production = await buildSite(site);
    assert.equal(production.ok, false);
    assert.match(production.errors.join(), /"\/not-written-yet" does not resolve/);

    const dev = await buildSite({ ...site, dev: true });
    assert.equal(dev.ok, true);
    assert.match(dev.warnings.join(), /"\/not-written-yet" does not resolve/);
  } finally {
    await site.cleanup();
  }
});

test('modulePreloads follows static imports and ignores dynamic and bare ones', async () => {
  const site = await fixtureSite({}, {
    'app/main.mjs': "import { a } from './state.mjs';\nimport '../parse.mjs';\nconst lazy = () => import('./lazy.mjs');\nimport fs from 'node:fs';",
    'app/state.mjs': "export * from '/review-core.mjs';\nexport const a = 1;",
    'parse.mjs': 'export const p = 1;',
    'review-core.mjs': 'export const r = 1;',
    'app/lazy.mjs': 'export const l = 1;',
  });
  try {
    assert.deepEqual(await modulePreloads(['/app/main.mjs'], site.publicDir), ['/app/state.mjs', '/parse.mjs', '/review-core.mjs']);
  } finally {
    await site.cleanup();
  }
});

test('base.css declares one palette for the page and a complete dark one for what stands on ink', async () => {
  const css = (await readFile(path.join(WEB_DIR, 'public', 'css', 'base.css'), 'utf8')).replace(/\r\n/g, '\n');
  const names = (block) => [...block.matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((match) => match[1]).sort();

  const page = css.match(/\n:root,\n\.theme-light \{([\s\S]*?)\n\}/);
  const ink = css.match(/\n\.theme-dark \{([\s\S]*?)\n\}/);
  assert.ok(page && ink, 'both palettes are present');
  assert.ok(names(page[1]).length > 50);
  // Whatever stands on ink finds every colour it asks for.
  assert.deepEqual(names(ink[1]), names(page[1]));
  assert.match(page[1], /color-scheme: light;/);
  assert.match(page[1], /--bg: #ffffff;/);
  assert.match(ink[1], /color-scheme: dark;/);
  // The site has one look: nothing follows the system's scheme or a stored choice.
  for (const name of ['base.css', 'firm.css', 'home.css', 'workbench.css', 'landing.css', 'docs.css', 'tools.css', 'templates.css', 'account.css', 'runners.css', 'kit.css']) {
    const sheet = await readFile(path.join(WEB_DIR, 'public', 'css', name), 'utf8');
    assert.doesNotMatch(sheet, /prefers-color-scheme|\[data-theme/, name);
  }
  // The theme colour in the head is the page's own.
  assert.equal(SITE.themeColor, '#ffffff');
});

test('stackTable writes the column name into every cell after the first and takes two modifiers', () => {
  const columns = [{ label: 'Result' }, { label: 'Meaning' }, { label: 'What to do' }];
  const rows = [['Match', 'The hashes agree.', 'Nothing.']];

  const plainTable = stackTable({ caption: 'Results', columns, rows }).toString();
  assert.match(plainTable, /^<div class="table-wrap" tabindex="0" role="region" aria-label="Results"><table class="table stack-table">/);
  assert.match(plainTable, /<th scope="row">Match<\/th><td><span class="cell-label">Meaning<\/span>The hashes agree\.<\/td><td><span class="cell-label">What to do<\/span>Nothing\.<\/td>/);

  assert.match(stackTable({ columns, rows, plain: true, className: 'tool-table' }).toString(), /<table class="table stack-table stack-table--plain tool-table">/);
  assert.match(stackTable({ columns, rows, wide: true, dense: true }).toString(), /<table class="table table--dense stack-table stack-table--wide">/);
  // A cell is escaped like any other interpolated value.
  assert.match(stackTable({ columns, rows: [['a', '<b>', 'c']] }).toString(), /<span class="cell-label">Meaning<\/span>&lt;b&gt;/);
});

test('the stack table rules live in base.css once, and the scrolling wrap contains what it scrolls', async () => {
  const cssDir = path.join(WEB_DIR, 'public', 'css');
  const read = async (name) => (await readFile(path.join(cssDir, name), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
  const base = await read('base.css');

  const wrap = base.match(/\n\.table-wrap \{([^}]*)\}/);
  assert.ok(wrap, '.table-wrap is defined in base.css');
  assert.match(wrap[1], /position: relative;/);
  assert.match(wrap[1], /overflow-x: auto;/);

  assert.match(base, /\n\.stack-table \.cell-label \{\s*display: none;\s*\}/);
  assert.match(base, /@media \(max-width: 43\.99em\) \{\s*\.table-wrap > \.table\.stack-table,/);
  assert.match(base, /\.stack-table--plain \.cell-label \{\s*display: none;/);
  assert.match(base, /\.table-wrap > \.table\.stack-table--wide tbody tr \{\s*display: grid;/);

  // No page stylesheet repeats the mechanism: how a stacked row lays out and when its labels show.
  for (const name of ['tools.css', 'templates.css', 'landing.css', 'docs.css', 'home.css']) {
    const css = await read(name);
    assert.doesNotMatch(css, /\.cell-label\b/, `${name}: the cell labels are styled in base.css`);
    assert.doesNotMatch(css, /\.stack-table[^{]*thead/, `${name}: the header row is hidden in base.css`);
    assert.doesNotMatch(css, /\.stack-table[^{]*\{[^}]*display: block/, `${name}: stacking is defined in base.css`);
    assert.doesNotMatch(css, /\.tool-wrap\b/, `${name}: the wrap needs no workaround`);
  }

  const { outputs } = await renderSite();
  for (const [file, markup] of outputs) {
    assert.doesNotMatch(markup, /tool-wrap/, file);
    // Every stacked table carries the labels its stylesheet shows.
    for (const table of markup.matchAll(/<table class="table[^"]*\bstack-table\b[^"]*">[\s\S]*?<\/table>/g)) {
      assert.match(table[0], /<span class="cell-label">/, file);
    }
  }
  assert.doesNotMatch(await readFile(path.join(WEB_DIR, 'public', 'tools', 'slither-focus.mjs'), 'utf8'), /tool-wrap/);
});

test('the pages DESIGN owns render without errors', async () => {
  const { errors, outputs } = await renderSite({ dev: true });
  const own = errors.filter((message) => /^(404|_kit)\.mjs/.test(message));
  assert.deepEqual(own, []);
  if (errors.length === 0) {
    assert.match(outputs.get('404.html'), /<header class="page-head page-field">\s*<h1>No page at this address\.<\/h1>/);
    assert.match(outputs.get('_kit.html'), /data-rail="observed"/);
  }
});

test('textOf leaves no tag behind when one tag is nested inside another', () => {
  const cases = [
    ['<scr<script>ipt>alert(1)</scr</script>ipt>', /alert\(1\)/],
    // Removing the inline tag would join the pieces into a whole <script> tag.
    ['<sc<b>ript>alert(2)</sc</b>ript>', /alert\(2\)/],
    ['<<script>script>alert(3)<</script>/script>', /alert\(3\)/],
    ['<a<a href="/x">>link</a</a>>', /link/],
    ['<p>Call <code>run_review</code>.</p><p>Then <strong>stop</strong>.</p>', /^Call run_review\. Then stop\.$/],
  ];
  for (const [markup, keeps] of cases) {
    const text = textOf(raw(markup));
    assert.doesNotMatch(text, /</, markup);
    assert.match(text, keeps, markup);
  }
  // An inline tag joins its text to the words around it; a tag whose name only starts like one is a word break.
  assert.equal(textOf(raw('a<b>b</b>c<article>d</article>e<a-chip>f</a-chip>g<br>h<CODE>i</CODE>j')), 'abc d e f g hij');
  // A tag that never closes takes the rest with it, so no "<" is left to open one.
  assert.equal(textOf(raw('before <script src="x" after')), 'before');
  assert.equal(textOf(raw('1 < 2 and 3 > 2')), '1 2');
  // Escaped text is not markup: it comes back as the characters the author wrote.
  assert.equal(textOf(html`${'a <script> b'}`), 'a <script> b');
  assert.equal(textOf(html`${'1 < 2 and 3 > 2'}`), '1 < 2 and 3 > 2');
});

test('supporting page content is visible without a scroll-triggered entrance', async () => {
  const css = (await readFile(path.join(WEB_DIR, 'public', 'css', 'base.css'), 'utf8')).replace(/\r\n/g, '\n');
  assert.doesNotMatch(css, /animation: rise-in|@keyframes rise-in/);
  assert.doesNotMatch(css, /\.rise \{[^}]*opacity: 0/);
});

test('the motion switch: on unless the system asks for less, and the visitor\'s choice wins', async () => {
  const vm = await import('node:vm');
  const source = await readFile(path.join(WEB_DIR, 'public', 'theme.js'), 'utf8');

  /** Runs theme.js in a page that asks for less motion or not, with or without a stored choice. */
  const page = ({ less, stored = null, storage = true }) => {
    const attributes = new Map();
    const store = new Map(stored ? [['bo-motion', stored]] : []);
    const listeners = new Map();
    const events = [];
    const button = { hidden: true, textContent: 'Pause motion', querySelector: () => null, closest: (selector) => (selector === '[data-motion-toggle]' ? button : null) };
    const media = { matches: less, listeners: [], addEventListener(type, handler) { this.listeners.push(handler); } };
    const document = {
      documentElement: { setAttribute: (name, value) => attributes.set(name, value), getAttribute: (name) => attributes.get(name) ?? null },
      querySelectorAll: (selector) => (selector === '[data-motion-toggle]' ? [button] : []),
      querySelector: () => null,
      addEventListener: (type, handler) => listeners.set(type, handler),
      dispatchEvent: (event) => events.push(event.type + ':' + event.detail.motion),
    };
    const localStorage = storage
      ? { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: (key) => store.delete(key) }
      : { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } };
    const window = { localStorage, matchMedia: () => media, addEventListener() {}, setTimeout };
    class CustomEvent { constructor(type, init) { this.type = type; this.detail = init.detail; } }
    vm.runInNewContext(source, { window, document, navigator: {}, CustomEvent });
    return {
      motion: () => attributes.get('data-motion'),
      press: () => listeners.get('click')({ target: button }),
      ready: () => listeners.get('DOMContentLoaded')(),
      system: (value) => { media.matches = value; for (const handler of media.listeners) handler(); },
      stored: () => store.get('bo-motion') ?? null,
      button,
      events,
    };
  };

  // The attribute is set as the script runs, before anything is painted.
  assert.equal(page({ less: false }).motion(), 'on');
  assert.equal(page({ less: true }).motion(), 'off');
  // A stored choice wins over the system, both ways.
  assert.equal(page({ less: true, stored: 'on' }).motion(), 'on');
  assert.equal(page({ less: false, stored: 'off' }).motion(), 'off');
  // Anything else in the key is not a choice.
  assert.equal(page({ less: false, stored: 'yes' }).motion(), 'on');

  // A system that asks for less motion: the button offers to play, and pressing it plays and remembers.
  const quiet = page({ less: true });
  quiet.ready();
  assert.equal(quiet.button.hidden, false);
  assert.equal(quiet.button.textContent, 'Play motion');
  quiet.press();
  assert.equal(quiet.motion(), 'on');
  assert.equal(quiet.stored(), 'on');
  assert.equal(quiet.button.textContent, 'Pause motion');
  assert.deepEqual(quiet.events, ['motionchange:on']);
  // Pressing again goes back to what the system asks for, and keeps nothing.
  quiet.press();
  assert.equal(quiet.motion(), 'off');
  assert.equal(quiet.stored(), null);
  assert.deepEqual(quiet.events, ['motionchange:on', 'motionchange:off']);

  // A system with motion: Pause stops it and is remembered.
  const lively = page({ less: false });
  lively.ready();
  assert.equal(lively.button.textContent, 'Pause motion');
  lively.press();
  assert.equal(lively.motion(), 'off');
  assert.equal(lively.stored(), 'off');

  // With no choice stored the page follows a change of the system setting; with one, it does not.
  const follows = page({ less: false });
  follows.system(true);
  assert.equal(follows.motion(), 'off');
  const chosen = page({ less: false, stored: 'off' });
  chosen.system(false);
  assert.equal(chosen.motion(), 'off');

  // Storage blocked: the page still follows the system, and a press still works for this page.
  const blocked = page({ less: true, storage: false });
  assert.equal(blocked.motion(), 'off');
  blocked.press();
  assert.equal(blocked.motion(), 'on');
});

test('every page reports page_seen once, after it has loaded and while it is on screen, and nothing with it', async () => {
  const vm = await import('node:vm');
  const source = await readFile(path.join(WEB_DIR, 'public', 'theme.js'), 'utf8');

  /** Runs theme.js in a page whose visibility, automation flag and fetch the test sets. */
  const page = ({ visibility = 'visible', prerendering = false, webdriver = false, fetch = 'ok' } = {}) => {
    const calls = [];
    const listeners = { window: {}, document: {} };
    const add = (target) => (type, handler) => { (listeners[target][type] ??= []).push(handler); };
    const document = {
      visibilityState: visibility,
      prerendering,
      documentElement: { setAttribute() {}, getAttribute: () => null },
      querySelectorAll: () => [],
      addEventListener: add('document'),
      removeEventListener: (type, handler) => { listeners.document[type] = (listeners.document[type] ?? []).filter((each) => each !== handler); },
      dispatchEvent() {},
    };
    const send = (url, init) => {
      calls.push({ url, init });
      if (fetch === 'throws') throw new TypeError('blocked');
      return fetch === 'rejects' ? Promise.reject(new TypeError('offline')) : Promise.resolve(new Response(null, { status: 204 }));
    };
    const window = {
      localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
      matchMedia: () => ({ matches: false, addEventListener() {} }),
      addEventListener: add('window'),
      setTimeout,
      ...(fetch ? { fetch: send } : {}),
    };
    class CustomEvent { constructor(type, init) { this.type = type; this.detail = init.detail; } }
    vm.runInNewContext(source, { window, document, navigator: { webdriver }, CustomEvent });
    const fire = (target, type) => { for (const handler of listeners[target][type] ?? []) handler({ type }); };
    return { calls, document, load: () => fire('window', 'load'), change: (type) => fire('document', type) };
  };

  // Nothing is sent while the page loads; once it has loaded, one name, and nothing else.
  const shown = page();
  assert.equal(shown.calls.length, 0);
  shown.load();
  assert.equal(shown.calls.length, 1);
  const [{ url, init }] = shown.calls;
  assert.equal(url, '/api/event');
  assert.deepEqual(Object.keys(init).sort(), ['body', 'cache', 'credentials', 'headers', 'keepalive', 'method']);
  assert.deepEqual({ ...init, headers: { ...init.headers } }, {
    method: 'POST', credentials: 'omit', keepalive: true, cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: '{"event":"page_seen"}',
  });
  // Once per page load, whatever happens next.
  shown.change('visibilitychange');
  shown.load();
  assert.equal(shown.calls.length, 1);

  // A page opened in a background tab is counted when it is first shown.
  const background = page({ visibility: 'hidden' });
  background.load();
  assert.equal(background.calls.length, 0);
  background.change('visibilitychange');
  assert.equal(background.calls.length, 0, 'still hidden');
  background.document.visibilityState = 'visible';
  background.change('visibilitychange');
  background.change('visibilitychange');
  assert.equal(background.calls.length, 1);

  // A prerendered page is counted only when the visitor goes to it.
  const prerendered = page({ prerendering: true });
  prerendered.load();
  assert.equal(prerendered.calls.length, 0);
  prerendered.document.prerendering = false;
  prerendered.change('prerenderingchange');
  assert.equal(prerendered.calls.length, 1);

  // A browser driven by automation sends nothing, and neither does one without fetch.
  const driven = page({ webdriver: true });
  driven.load();
  driven.change('visibilitychange');
  assert.equal(driven.calls.length, 0);
  page({ fetch: null }).load();

  // A request that fails, at once or later, changes nothing on the page.
  assert.doesNotThrow(() => page({ fetch: 'throws' }).load());
  const offline = page({ fetch: 'rejects' });
  offline.load();
  assert.equal(offline.calls.length, 1);
  await new Promise((resolve) => setImmediate(resolve));

  // The name is one the Worker accepts and counts.
  const { CLIENT_EVENTS } = await import('../src/funnel.ts');
  assert.ok(CLIENT_EVENTS.has(JSON.parse(init.body).event));
});

test('every animation and transition of motion in the stylesheets waits for the motion switch', async () => {
  const { readdir } = await import('node:fs/promises');
  const dir = path.join(WEB_DIR, 'public', 'css');
  // Working indicators say that something is happening; they stay, and are stilled by the rule below.
  const INDICATORS = [/spinner/, /aria-busy/, /\.progress/, /\.skeleton/, /data-status="running"/, /\.code__copy/];
  for (const name of (await readdir(dir)).filter((entry) => entry.endsWith('.css'))) {
    const css = (await readFile(path.join(dir, name), 'utf8')).replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(css, /prefers-reduced-motion/, name + ' still asks the system directly');
    const rules = css.replace(/@keyframes [^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
    for (const [, selector, body] of rules.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!/(?:^|[\s;])animation(?:-name)?:\s*(?!none)/.test(body)) continue;
      const each = selector.trim();
      if (each.startsWith('@')) continue;
      if (INDICATORS.some((pattern) => pattern.test(each))) continue;
      for (const part of each.split(/,(?![^(]*\))/)) assert.match(part.trim(), /^:root\[data-motion="on"\]/, name + ': ' + part.trim() + ' animates without the switch');
    }
  }
  // With motion off every animation and transition is cut to nothing, whatever started it.
  const base = (await readFile(path.join(dir, 'base.css'), 'utf8')).replace(/\r\n/g, '\n');
  assert.match(base, /\n:root:not\(\[data-motion="on"\]\) \*,\n:root:not\(\[data-motion="on"\]\) \*::before,\n:root:not\(\[data-motion="on"\]\) \*::after \{\n  scroll-behavior: auto !important;\n  transition-duration: 0\.01ms !important;\n  animation-duration: 0\.01ms !important;\n  animation-iteration-count: 1 !important;\n\}/);
});

test('every page carries the motion button, hidden until the script labels it', () => {
  const page = { path: '/x', title: 'X page | Bounty Operator', description: 'A description that is comfortably longer than the fifty character minimum.', body: html`<h1>X</h1>`};
  const markup = renderPage(page, { has: () => false, pages: [page], preloadsFor: () => [] });
  assert.equal([...markup.matchAll(/<button class="motion-toggle" type="button" data-motion-toggle hidden>Pause motion<\/button>/g)].length, 1);
  assert.ok(markup.indexOf('data-motion-toggle') > markup.indexOf('class="site-footer'));
});
