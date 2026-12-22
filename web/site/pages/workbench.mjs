// /workbench: the review tool itself (#workspace), its two saved examples and
// the five verdicts. Reviews run by prompt export, or on the reader's own key.

import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  breadcrumbs,
  button,
  closingBand,
  html,
  icon,
  isHtml,
  raw,
  sectionHeading,
  verdictChip,
} from '../components.mjs';
import { SITE, absoluteUrl, breadcrumbsLd } from '../layout.mjs';
import { OFFERS } from '../offers.mjs';
import { reportSlip } from '../slip.mjs';
import { VERDICTS } from './method/_shared.mjs';

const PATH = '/workbench';
const LASTMOD = '2026-12-22';
const SPRINT = OFFERS.find((offer) => offer.id === 'sprint');
const DEV_BUILD = process.argv.includes('--dev');

async function loadFragment(file) {
  const url = new URL(`../fragments/${file}`, import.meta.url);
  if (!existsSync(fileURLToPath(url))) {
    console.warn(`warning  workbench.mjs: fragments/${file} does not exist yet; its part of the page is empty`);
    return {};
  }
  try {
    return await import(url.href);
  } catch (error) {
    if (!DEV_BUILD) throw error;
    console.warn(`warning  workbench.mjs: fragments/${file} failed to load (${error.message}); its part of the page is empty`);
    return {};
  }
}

function markup(module, name) {
  const value = typeof module[name] === 'function' ? module[name]() : module[name];
  if (value === undefined || value === null || value === '') return null;
  return isHtml(value) ? value : raw(String(value));
}

function lists(module, suffix) {
  return Object.entries(module)
    .filter(([name, value]) => name.toLowerCase().endsWith(suffix) && Array.isArray(value))
    .flatMap(([, value]) => value);
}

const workbenchModule = await loadFragment('workbench.mjs');
const accountModule = await loadFragment('account-dialog.mjs');

const workbenchFragment = markup(workbenchModule, 'workbench');
const overlays = [markup(workbenchModule, 'workbenchDialogs'), markup(accountModule, 'accountDialog')].filter(Boolean);

function workbenchSection() {
  if (!workbenchFragment) return html`<section id="workspace" class="home-workbench" aria-label="Workbench"></section>`;
  if (/\sid="workspace"/.test(String(workbenchFragment))) return workbenchFragment;
  return html`<section id="workspace" class="home-workbench" aria-label="Workbench">${workbenchFragment}</section>`;
}

const publicFile = (filePath) => existsSync(fileURLToPath(new URL(`../../public${filePath}`, import.meta.url)));

const head = html`
<div class="wrap">
  <header class="page-head page-field">
    ${breadcrumbs([{ label: 'Bounty Operator', href: '/' }, { label: 'Open Source', href: '/open-source' }, { label: 'Review workbench' }])}
    <h1>Check a report or a contract in your browser</h1>
    <p class="lede">Every claim is held against the source lines you supply. Export the review as a prompt with no account, or run it with your own API key.</p>
    <div class="cluster page-head__actions">
      ${button({ label: 'Start a review', href: '/workbench?profile=report&via=export#workspace', variant: 'primary', size: 'lg' })}
      ${button({ label: 'Open an example', href: '/workbench?start=example&example=confirmed-critical#workspace', variant: 'secondary', size: 'lg', attrs: { 'data-demo': true, 'data-example': 'confirmed-critical' } })}
    </div>
  </header>
</div>`;

// The two saved reviews, one draft that holds and one that is cut down. Each
// opens in the workbench above as if the reader had run it.
const SAVED = [
  { id: 'confirmed-critical', title: 'This Critical holds', text: 'The draft claims a three-of-five approval can be bypassed. The code and the proof support it.', open: 'Open this review' },
  { id: 'critical-to-medium', title: 'This Critical becomes a Medium', text: 'The draft claims the staked funds can be stolen. The code only lets the reward budget go.', open: 'Open this review' },
];

const examples = html`
<section class="section section--tight wrap" id="examples" aria-labelledby="examples-title">
  ${sectionHeading({ title: 'Two finished reviews to open', id: 'examples-title', lede: 'Both protocols are invented for the example. The reviews are real answers from a model.' })}
  <div class="saved">${SAVED.map((entry) => html`
    <article class="saved__item" aria-labelledby="saved-${entry.id}">
      <h3 id="saved-${entry.id}">${entry.title}</h3>
      <p class="saved__text">${entry.text}</p>
      <p><a class="link" href="/workbench?start=example&example=${entry.id}#workspace" data-example="${entry.id}">${entry.open} ${icon('arrow-right')}</a></p>
      ${reportSlip(entry.id)}
    </article>`)}
  </div>
</section>`;

const verdicts = html`
<section class="section section--tight wrap" aria-labelledby="verdicts-title">
  ${sectionHeading({ title: 'Every review ends in one of five verdicts', id: 'verdicts-title', lede: 'One decision, with the file and line behind it. The draft stays yours to rewrite.' })}
  <ul class="home-verdicts">${VERDICTS.map((verdict) => html`
    <li class="home-verdicts__item">${verdictChip(verdict.id, { size: 'lg' })}<p class="home-verdicts__text">${verdict.meaning}</p></li>`
  )}</ul>
</section>`;

const body = html`
${head}
${workbenchSection()}
${examples}
${verdicts}
<div class="wrap">
  ${closingBand({
    title: 'Have a person read it too',
    text: `Tradi3 reviews a single change ${SPRINT.price.toLowerCase()}, in ${SPRINT.time}.`,
    actions: [
      { label: 'Request an audit', href: '/contact' },
      { label: 'Services and prices', href: '/services#pricing' },
    ],
  })}
</div>`;

const freeUtilityLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: `${SITE.name} review workbench`,
  url: absoluteUrl(PATH),
  applicationCategory: 'SecurityApplication',
  operatingSystem: 'Web',
  isAccessibleForFree: true,
  description:
    'A free workbench that checks a bug report, a Solidity contract or other code against its source lines, by prompt export or with your own API key.',
  creator: {
    '@type': 'Person',
    name: SITE.builder.name,
    url: SITE.builder.url,
    sameAs: SITE.builder.sameAs,
  },
  offers: {
    '@type': 'Offer',
    name: 'Free, by prompt export',
    price: '0',
    priceCurrency: 'USD',
    url: absoluteUrl(PATH),
  },
};

const unique = (items) => [...new Set(items)];
const styles = unique([
  '/css/firm.css',
  '/css/home.css',
  ...lists(workbenchModule, 'styles'),
  ...lists(accountModule, 'styles'),
  ...(publicFile('/css/workbench.css') ? ['/css/workbench.css'] : []),
]);
const scripts = unique(['/app/main.mjs', ...lists(workbenchModule, 'scripts'), ...lists(accountModule, 'scripts')]);

export default {
  path: PATH,
  title: 'Review workbench for reports and contracts | Bounty Operator',
  description:
    'Check a bug report, a Solidity contract or other code against its source lines. Export it as a prompt with no account, or run it with your own API key.',
  nav: 'open-source',
  styles,
  scripts,
  jsonld: [
    breadcrumbsLd([
      { name: 'Open Source', path: '/open-source' },
      { name: 'Review workbench', path: PATH },
    ]),
    freeUtilityLd,
  ],
  lastmod: LASTMOD,
  body,
  ...(overlays.length ? { overlays: html`${overlays}` } : {}),
};
