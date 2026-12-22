// /method: why bug bounty reports get closed. The twelve checks, what makes a
// report land, and the eight-stage gauntlet.
//
// Depth is fixed by .local/build/PUBLIC-METHOD.md. For each check the page
// gives its name, the one question it asks, why reports fail it and the
// verdict it leads to. For each gauntlet stage: its name, its question and the
// names of what it outputs. How a check is executed is the hosted product and
// is not described here.

import { button, card, dossier, html, icon, rail, sectionHeading, statusChip, verdictChip } from '../../components.mjs';
import { SITE, absoluteUrl, breadcrumbsLd } from '../../layout.mjs';
import {
  CHECKS,
  GAUNTLET_EXAMPLE,
  LASTMOD,
  QUESTIONS,
  RECORD_CLAIM,
  STYLES,
  checksRunLine,
  exampleFrame,
  forcedChip,
  pageHero,
  pipeline,
  proofLine,
  relatedLinks,
  stageList,
  tickList,
  verdictList,
  workbenchLink,
} from './_shared.mjs';

const PATH = '/method';
const TITLE = 'Twelve checks to run on a report before you file it';

// ---------------------------------------------------------------------------
// The twelve checks (the data is CHECKS in _shared.mjs)
// ---------------------------------------------------------------------------

function leadChips(check) {
  return check.leads.map((lead) => (typeof lead === 'string' ? verdictChip(lead) : forcedChip(lead.label)));
}

function checkCard(check) {
  const id = `check-${check.n}`;
  const number = String(check.n).padStart(2, '0');
  return html`
<article class="finding check-card" id="${id}" aria-labelledby="${id}-title">
  <header class="finding__head">
    <div class="finding__tags"><span class="finding__id">Check ${number}: ${check.name}</span></div>
    <h3 class="finding__title" id="${id}-title">${QUESTIONS[check.n]}</h3>
  </header>
  <dl class="finding__rows">
    ${rail('observed', html`<p class="check-card__asks">${check.asks}</p>`, { label: 'Asks' })}
    ${rail('gap', html`<p>${check.why}</p>`, { label: 'Why reports fail' })}
    ${rail('next', html`<p class="check-card__leads">${leadChips(check)}</p>`, { label: 'Leads to' })}
  </dl>
</article>`;
}

const checksIndex = html`
<nav class="toc" aria-label="The twelve checks">
  <p class="meta">The twelve checks</p>
  <ol class="toc__list">${CHECKS.map(
    (check) => html`<li><a href="#check-${check.n}"><span class="toc__n">${String(check.n).padStart(2, '0')}</span>${QUESTIONS[check.n]}</a></li>`,
  )}</ol>
</nav>`;

// ---------------------------------------------------------------------------
// Closure reasons, mapped to checks
// ---------------------------------------------------------------------------

function checkRefs(numbers) {
  return numbers.map((number, index) => html`${index > 0 ? ' ' : ''}<a class="checkref" href="#check-${number}">${String(number).padStart(2, '0')}</a>`);
}

const CLOSURES = [
  ['Out of scope', 'The file isn’t in scope, the version isn’t the live one, or the rules exclude this kind of bug.', [4, 5]],
  ['Intended behaviour', 'A comment, a test or a commit message says it was built to work this way.', [3]],
  ['Trusted role or user error', 'An admin, an operator or the victim has to do the deciding step.', [1]],
  ['Duplicate or known issue', 'A known issue, an audit note, a branch, a pull request or one of your own reports has the same cause or the same fix.', [6, 7, 12]],
  ['Impact not demonstrated', 'The test shows the bug but not the loss, a mock does the deciding step, or nobody can get the live contract into the starting state.', [8, 9]],
  ['Severity downgraded', 'The project can recover the loss, or the text argues for a lower row than the one picked.', [10]],
  ['Incomplete submission', 'The proof is missing from the saved report, or the form says one thing and the text another.', [11]],
];

const closureList = html`
<ul class="closures" aria-label="Closure reasons and the checks that catch them">
  <li class="closures__head" aria-hidden="true"><span>Closed as</span><span>What the triager saw</span><span>Checks</span></li>
  ${CLOSURES.map(
    ([reason, saw, numbers]) => html`<li class="closures__row"><p class="closures__reason">${reason}</p><p class="closures__saw">${saw}</p><span class="checkrefs"><span class="visually-hidden">Checks </span>${checkRefs(numbers)}</span></li>`,
  )}
</ul>`;

// ---------------------------------------------------------------------------
// What makes a report land
// ---------------------------------------------------------------------------

const LANDS = [
  { text: 'A test you ran yourself, with its command and output, and a normal run next to it.', checks: [3, 8] },
  { text: 'A last check on the thing the impact names: a balance, an owner, a stored record.', checks: [4, 8] },
  { text: 'The exact lines on one fixed version of the code, and a concrete fix.', checks: [5] },
  { text: 'A title that says in one sentence what breaks and what it costs, and numbered steps kept apart from the test code.', checks: [1] },
  { text: 'What you didn’t test, and how it differs from the closest known issue.', checks: [6] },
  { text: 'The impact copied word for word from the program’s table.', checks: [4, 10] },
  { text: 'Filed within hours of reproducing it, with the variants in one report.', checks: [7, 12] },
];

const landList = html`
<ul class="lands">${LANDS.map(
  (item) => html`<li class="lands__item">${icon('check')}<p class="lands__text">${item.text}</p><span class="checkrefs">${checkRefs(item.checks)}</span></li>`,
)}</ul>`;

// ---------------------------------------------------------------------------
// Body
// ---------------------------------------------------------------------------

const heroAside = html`
<div class="glance">
  <p class="meta">The five verdicts</p>
  ${verdictList()}
  <p class="fine">The gauntlet gives you one of these, with what’s blocking the report and the quickest way to fix it.</p>
</div>`;

const body = html`
${pageHero({
  trail: [{ label: 'Bounty Operator', href: '/' }, { label: 'Method' }],
  title: TITLE,
  lede: `${RECORD_CLAIM} Every check exists because real reports were closed for that reason.`,
  actions: html`${button({ label: 'Start a free review', href: workbenchLink(), variant: 'primary', size: 'lg' })}${button({ label: 'Go to the gauntlet', href: '#gauntlet', size: 'lg' })}`,
  note: 'Free: 1 review a day on your own model. No card.',
  after: proofLine(),
  aside: heroAside,
})}

<section class="section section--tight wrap" aria-labelledby="closures">
  ${sectionHeading({
    title: 'Why reports get closed',
    id: 'closures',
    lede: 'A triager stops at the first one that fits. The numbers are the checks that catch it before you file.',
  })}
  ${closureList}
</section>

<section class="section wrap" aria-labelledby="checks">
  ${sectionHeading({
    title: 'The twelve checks',
    id: 'checks',
    lede: 'Each one asks a question about your report.',
  })}
  <div class="checks">
    ${checksIndex}
    <div class="checks__list">
      <div class="findings">${CHECKS.map(checkCard)}</div>
      <p class="checks__run">${icon('play')}<span>${checksRunLine()}</span></p>
    </div>
  </div>
</section>

<section class="section wrap" aria-labelledby="land">
  ${sectionHeading({
    title: 'What makes a report land',
    id: 'land',
    lede: 'The reports that were paid have these in common. The numbers are the checks each one answers.',
  })}
  ${landList}
</section>

<section class="section wrap" aria-labelledby="gauntlet">
  ${sectionHeading({
    title: 'The eight-stage gauntlet',
    id: 'gauntlet',
    lede: 'The same checks in eight stages, run on your draft, your code and the program’s rules. The quick checks that can end a report come first.',
    aside: html`${statusChip('operator')} <a class="link" href="/gauntlet">How a run looks</a>`,
  })}
  ${pipeline()}
  ${stageList({ checkBase: '' })}
  <div class="gauntlet-end">
    ${exampleFrame({
      label: 'What stage 8 hands you · invented protocol',
      body: dossier({ verdict: GAUNTLET_EXAMPLE.verdict, headline: GAUNTLET_EXAMPLE.headline, counts: GAUNTLET_EXAMPLE.counts }),
    })}
    <p class="fine">You get one verdict, what’s blocking the report, the quickest way to fix it and a filing deadline. <a class="link" href="/gauntlet">Read the full example dossier</a></p>
  </div>
</section>

<section class="section wrap" aria-labelledby="run">
  ${sectionHeading({
    title: 'Two ways to run it',
    id: 'run',
    lede: 'Both run on your own model and your own key.',
  })}
  <div class="grid grid--2">
    ${card({
      title: 'One review type at a time',
      meta: statusChip('free'),
      body: html`<div class="stack stack--12">
        <p>Pick the review type that matches the check you are on: scope, design intent, prior art, proof, severity, triager or report. Free: 1 review a day.</p>
        ${tickList([
          'All 11 review types, on your own key',
          'Code security, Solidity and draft-report reviews also work in ChatGPT or Claude: copy the prompt, paste the answer back',
          'A downloadable review packet with a SHA-256 hash of every file',
        ])}
      </div>`,
      foot: html`${button({ label: 'Start a free review', href: workbenchLink(), variant: 'secondary' })}`,
    })}
    ${card({
      title: 'The full gauntlet',
      meta: statusChip('operator', 'For existing subscribers'),
      body: html`<div class="stack stack--12">
        <p>A run takes the draft through all eight stages and ends in one verdict. Each stage reads the output of the stages before it.</p>
        ${tickList([
          'What’s blocking the report, and the quickest way to fix it',
          'The severity your proof supports, and a filing deadline',
          'Open to existing Operator subscribers. Operator takes no new ones',
        ])}
      </div>`,
      foot: html`${button({ label: 'See a gauntlet run', href: '/gauntlet', variant: 'secondary' })}`,
    })}
  </div>
</section>

<section class="section section--tight wrap">
  ${relatedLinks([
    { label: 'Challenge a draft report', href: '/challenge-report', text: 'Every claim in your draft, checked against the code.' },
    { label: 'Triager simulation', href: '/triager-simulation', text: 'The three reasons a triager closes this report, ranked.' },
    { label: 'Prior-art overlap', href: '/prior-art-check', text: 'Same root cause, or only the same symptom.' },
    { label: 'Solidity review', href: '/solidity-review', text: 'Entry points, invariants and value flow in Solidity contracts.' },
    { label: 'Code security review', href: '/code-security-review', text: 'Authorization, data handling and failure paths in any codebase.' },
    { label: 'Your model, your key', href: '/your-model-your-key', text: 'Where your code goes and what is stored.' },
    { label: 'Compare', href: '/compare', text: 'Bounty Operator next to a chat app, an audit skill and platform pre-checks.' },
  ])}
</section>`;

const DESCRIPTION =
  'Why bug bounty reports get closed: twelve checks, the question each one asks, why reports fail it and the verdict it leads to. From 105 real case files.';

const articleLd = {
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: TITLE,
  description: DESCRIPTION,
  url: absoluteUrl(PATH),
  mainEntityOfPage: absoluteUrl(PATH),
  datePublished: '2026-10-03',
  dateModified: LASTMOD,
  author: { '@type': 'Person', name: SITE.builder.name, url: SITE.builder.url },
  publisher: { '@type': 'Organization', name: SITE.name, url: `${SITE.origin}/`, logo: { '@type': 'ImageObject', url: absoluteUrl('/icon-512.png') } },
  image: absoluteUrl(SITE.defaultImage),
};

const checksLd = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'The twelve checks',
  numberOfItems: CHECKS.length,
  itemListElement: CHECKS.map((check) => ({
    '@type': 'ListItem',
    position: check.n,
    name: check.name,
    description: check.asks,
    url: `${absoluteUrl(PATH)}#check-${check.n}`,
  })),
};

export default {
  path: PATH,
  title: 'Why bug bounty reports get rejected | Bounty Operator',
  description: DESCRIPTION,
  nav: 'open-source',
  styles: STYLES,
  og: { type: 'article', title: TITLE },
  jsonld: [breadcrumbsLd([{ name: 'Method', path: PATH }]), articleLd, checksLd],
  lastmod: LASTMOD,
  body,
};
