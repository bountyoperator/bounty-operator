// /services: what an audit costs and how long it takes, what a finding looks
// like, how the work goes, and which code Tradi3 audits.
//
// The ids are linked from elsewhere: #pricing, the four offers, #stacks and
// the four kinds of code.

import { button, closingBand, html, icon, inline, severityChip } from '../components.mjs';
import { SAMPLE } from '../evidence.mjs';
import { reportLink, timeCells } from '../exhibits.mjs';
import { finding, findingHref } from '../findings.mjs';
import { breadcrumbsLd, professionalServiceLd } from '../layout.mjs';
import { OFFERS } from '../offers.mjs';

const PATH = '/services';

const offerRow = (offer) => html`<article class="twin" aria-labelledby="${offer.anchor}">
  <div class="twin__text">
    <h3 id="${offer.anchor}">${offer.name}</h3>
    <p>${offer.for}</p>
    <p class="offer__price">${offer.range}</p>
    ${offer.note && html`<p class="fine">${offer.note}</p>`}
    <p>${button({ label: html`Get a quote<span class="visually-hidden"> for a ${offer.name.toLowerCase()}</span>`, href: offer.href, iconEnd: 'arrow-right' })}</p>
  </div>
  <div class="offer__side">
    <p class="offer__time">${offer.hours ? html`<strong>${offer.size}</strong><span>${offer.time}</span>` : html`<strong>${offer.time}</strong><span>${offer.size}</span>`}</p>
    ${timeCells(offer)}
    <ul class="lines">${offer.includes.map((line) => html`<li>${line}</li>`)}</ul>
  </div>
</article>`;

/** One published finding, part by part: what the part is for, then the part itself. */
const PARTS = [
  {
    title: 'One version of the code',
    text: 'The audit is tied to one commit, so you and Tradi3 always read the same lines.',
    body: html`<p class="sheet__head">${severityChip(SAMPLE.report.severity)}<span class="mono">commit ${SAMPLE.commit.slice(0, 10)}</span></p>
      <p class="sheet__title">${SAMPLE.title}</p>`,
  },
  {
    title: 'What is wrong',
    text: 'The cause, short enough to repeat to your team.',
    body: html`<p>${SAMPLE.wrong}</p>`,
  },
  {
    title: 'Where it is',
    text: 'The files to open and what to look at in each.',
    body: html`<ul class="sheet__files">${SAMPLE.files.map(([path, symbol]) => html`<li><span class="mono">${path}</span><span class="mono">${symbol}</span></li>`)}</ul>`,
  },
  {
    title: 'A test you can run',
    text: 'It shows the attack, and next to it a control run that behaves as it should.',
    body: html`<pre class="sheet__run" tabindex="0" role="region" aria-label="The test and what it printed"><code><span class="is-command">${SAMPLE.run}</span>
${SAMPLE.output.map((line) => html`${line}
`)}<span class="is-pass">${SAMPLE.result}</span></code></pre>`,
  },
  {
    title: 'How to fix it',
    text: 'In an audit this part comes with a patch. Once your fix is in, the test runs again.',
    body: html`<p>${inline(SAMPLE.fix)}</p>`,
  },
];

const STEPS = [
  {
    title: 'You send the repository',
    text: 'A link, a commit range or a rough line count is enough. If you want a mutual NDA first, that comes before any code.',
  },
  {
    title: 'You get a fixed quote within 24 hours',
    text: 'It names the price, the start date and what is covered.',
  },
  {
    title: 'Tradi3 audits one commit',
    text: 'First comes a list of who can do what, and what has to stay true. Then the work is to break it.',
  },
  {
    title: 'You fix, Tradi3 checks',
    text: 'Every patch is read and every test runs again on your fixed commit, before you deploy. Nothing is published without your written consent.',
  },
];

const STACKS = [
  {
    id: 'smart-contracts',
    title: 'DeFi contracts in Solidity',
    text: 'Vaults, lending, perpetuals, stable swaps, Uniswap v4 hooks and oracle pricing, tested with Foundry, Medusa and Z3.',
    found: ['T3-013', 'T3-006'],
    href: '/contact?type=smart-contract-audit&stack=Solidity',
  },
  {
    id: 'rust-chain',
    title: 'Chains and proofs in Rust',
    text: 'Substrate pallets and transaction extensions, transaction pool rules, Solana programs, and zero-knowledge provers read together with the contract that checks them.',
    found: ['T3-007', 'T3-005'],
    href: '/contact?type=smart-contract-audit&stack=Rust',
  },
  {
    id: 'offchain-wallets',
    title: 'Wallets, web apps and APIs',
    text: 'What the page shows against what the wallet signs: ENS names, EIP-712 messages, Safe transactions, payment screens, TypeScript services and Cloudflare Workers.',
    found: ['T3-011', 'T3-008'],
    href: '/contact?type=smart-contract-audit&stack=TypeScript',
  },
  {
    id: 'bounty-readiness',
    title: 'Contest and bounty rules',
    text: 'Your scope, exclusions, severity table and known issues, read the way a researcher reads them. The checks come from 105 real case files across five platforms.',
    links: [
      { label: 'The twelve checks a finding has to pass', href: '/method' },
      { label: 'Eight contests Tradi3 took part in', href: '/work' },
    ],
    href: '/contact?type=bounty-readiness',
  },
];

const stackRow = (stack) => {
  const links = stack.links ?? stack.found.map((ref) => ({ label: finding(ref).title, note: `${finding(ref).program}`, href: findingHref(ref) }));
  return html`<article class="twin" aria-labelledby="${stack.id}">
  <div class="twin__text">
    <h3 id="${stack.id}">${stack.title}</h3>
    <p>${stack.text}</p>
    <p><a class="link" href="${stack.href}">Get a quote<span class="visually-hidden"> for ${stack.title}</span></a></p>
  </div>
  <ul class="arrows">${links.map((entry) => html`<li><a href="${entry.href}"><span>${entry.label}${entry.note && html`<span class="arrows__note">${entry.note}</span>`}</span>${icon('arrow-right')}</a></li>`)}</ul>
</article>`;
};

const body = html`
<div class="wrap">
  <header class="page-head page-field">
    <h1>Security audits at a fixed price</h1>
    <p class="lede">Tradi3 reads the code, writes the tests and checks your fixes. You know the price before work starts.</p>
    <div class="cluster page-head__actions">
      ${button({ label: 'Request an audit', href: '/contact', variant: 'primary', size: 'lg' })}
      ${button({ label: 'See past findings', href: '/work', size: 'lg' })}
    </div>
  </header>
</div>

<section class="section" id="pricing" aria-labelledby="pricing-heading">
  <div class="wrap">
    <div class="twin twin--head">
      <h2 id="pricing-heading">What it costs and how long it takes</h2>
      <div class="twin__text">
        <p class="lede">The quote depends on the commit, the line count and the language. Send a link and it comes back within 24 hours.</p>
        <p class="time-key"><span><i></i>1 working day</span><span><i class="is-open"></i>the longer end of the range</span></p>
      </div>
    </div>
    <div class="rows">
      ${OFFERS.map(offerRow)}
    </div>
  </div>
</section>

<section class="section section--tint" id="a-finding" aria-labelledby="finding-heading">
  <div class="wrap">
    <div class="twin twin--head">
      <h2 id="finding-heading">What a finding looks like</h2>
      <p class="lede">This one was published. The white sheet holds the report’s own words, shortened. ${reportLink(SAMPLE.report)}</p>
    </div>
    <div class="sheet">
      ${PARTS.map((part) => html`<div class="sheet__part twin">
        <div class="sheet__note"><h3>${part.title}</h3><p>${part.text}</p></div>
        <div class="sheet__body">${part.body}</div>
      </div>`)}
    </div>
  </div>
</section>

<section class="section" id="process" aria-labelledby="process-heading">
  <div class="wrap twin">
    <div class="twin__text">
      <h2 id="process-heading">How an audit goes</h2>
      <p class="lede">You talk to Tradi3 from start to finish. No work is passed to anyone else.</p>
    </div>
    <ol class="phases">${STEPS.map((step) => html`<li><h3>${step.title}</h3><p>${step.text}</p></li>`)}</ol>
  </div>
</section>

<section class="section" id="stacks" aria-labelledby="stacks-heading">
  <div class="wrap">
    <div class="twin twin--head">
      <h2 id="stacks-heading">The code Tradi3 audits</h2>
      <p class="lede">Next to each kind are bugs Tradi3 found in it, in public contests.</p>
    </div>
    <div class="rows">
      ${STACKS.map(stackRow)}
    </div>
  </div>
</section>

<div class="wrap">
  ${closingBand({
    title: 'Not sure which one fits?',
    text: 'Send the repository, or describe it in a few lines. Tradi3 answers within 24 hours with a size and a fixed price.',
    actions: [{ label: 'Request an audit', href: '/contact' }],
  })}
</div>`;

export default {
  path: PATH,
  title: 'Security Audit Services & Pricing | Bounty Operator',
  description: 'Fixed-price security audits by Tradi3: small changes from $4,500, pre-contest audits from $9,500, full protocols from $18,000, and a monthly retainer.',
  nav: 'services',
  styles: ['/css/firm.css'],
  scripts: ['/js/evidence.mjs'],
  jsonld: [breadcrumbsLd([{ name: 'Services', path: PATH }]), professionalServiceLd()],
  lastmod: '2026-12-22',
  body,
};
