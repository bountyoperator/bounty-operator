// /services: what an audit costs and how long it takes, what a finding looks
// like, how the work goes, and which code Tradi3 audits.
//
// The ids are linked from elsewhere: #pricing, the four offers, #stacks, the
// three kinds of code, and #bounty-readiness, which is the pre-contest offer.

import { button, html, icon, inline, raw, severityChip } from '../components.mjs';
import { SAMPLE } from '../evidence.mjs';
import { reportLink } from '../exhibits.mjs';
import { finding, findingHref } from '../findings.mjs';
import { breadcrumbsLd, professionalServiceLd } from '../layout.mjs';
import { OFFERS, tight } from '../offers.mjs';
import { finale, worldHead } from '../scenes.mjs';

const PATH = '/services';

const offerRow = (offer) => html`<article class="offer"${offer.type === 'bounty-readiness' ? raw(' id="bounty-readiness"') : ''} aria-labelledby="${offer.anchor}">
  <div class="offer__what">
    <h3 id="${offer.anchor}" data-reveal="words">${offer.name}</h3>
    <p>${offer.for}</p>
  </div>
  <div class="offer__when">
    <p class="offer__time">${offer.hours ? html`<strong>${offer.size}</strong><span>${offer.time}</span>` : html`<strong>${offer.time}</strong><span>${offer.size}</span>`}</p>
    <ul class="lines">${offer.includes.map((line) => html`<li>${line}</li>`)}</ul>
  </div>
  <div class="offer__cost">
    <p class="offer__price">${tight(offer.range)}</p>
    ${offer.note && html`<p class="fine">${offer.note}</p>`}
    <p>${button({ label: html`Get a quote<span class="visually-hidden"> for a ${offer.name.toLowerCase()}</span>`, href: offer.href, iconEnd: 'arrow-right' })}</p>
  </div>
</article>`;

/** One published finding, part by part: what the part is for, then the part itself. */
const PARTS = [
  {
    title: 'One version of the code',
    text: 'I audit one commit, so we’re both looking at the same lines.',
    body: html`<p class="sheet__head">${severityChip(SAMPLE.report.severity)}<span class="mono">commit ${SAMPLE.commit.slice(0, 10)}</span></p>
      <p class="sheet__title">${SAMPLE.title}</p>`,
  },
  {
    title: 'What is wrong',
    text: 'The cause, in a few sentences.',
    body: html`<p>${SAMPLE.wrong}</p>`,
  },
  {
    title: 'Where it is',
    text: 'The files and functions to look at.',
    body: html`<ul class="sheet__files">${SAMPLE.files.map(([path, symbol]) => html`<li><span class="mono">${path}</span><span class="mono">${symbol}</span></li>`)}</ul>`,
  },
  {
    title: 'A test you can run',
    text: 'It runs the attack, with a normal run next to it so you can see the difference.',
    body: html`<pre class="sheet__run" tabindex="0" role="region" aria-label="The test and what it printed"><code><span class="is-command">${SAMPLE.run}</span>${SAMPLE.output.map((line) => html`<span>${line}</span>`)}<span class="is-pass">${SAMPLE.result}</span></code></pre>`,
  },
  {
    title: 'How to fix it',
    text: 'In an audit you get a patch here too, and I run the test again once your fix is in.',
    body: html`<p>${inline(SAMPLE.fix)}</p>`,
  },
];

const STEPS = [
  {
    title: 'Send me the repository',
    text: 'A link, a commit range or a rough line count is enough to start. If you want a mutual NDA, we sign it before you share any code.',
  },
  {
    title: 'You get a fixed quote within 24 hours',
    text: 'It says what it costs, when I can start and what’s covered.',
  },
  {
    title: 'I audit one commit',
    text: 'I list who can call each function and which rules must always hold, then look for ways to break them.',
  },
  {
    title: 'I check your fixes',
    text: 'I read every patch and run every test again on your fixed commit before you deploy. I don’t publish anything unless you agree to it in writing.',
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
    title: 'Blockchains and ZK provers in Rust',
    text: 'Substrate pallets and transaction extensions, transaction pool rules, Solana programs, and zero-knowledge provers read together with the contract that checks them.',
    found: ['T3-007', 'T3-005'],
    href: '/contact?type=smart-contract-audit&stack=Rust',
  },
  {
    id: 'offchain-wallets',
    title: 'Wallets, web apps and APIs',
    text: 'ENS names, EIP-712 messages, Safe transactions, payment screens, TypeScript services and Cloudflare Workers. A lot of it is checking that the wallet signs what the page shows.',
    found: ['T3-011', 'T3-008'],
    href: '/contact?type=smart-contract-audit&stack=TypeScript',
  },
];

const stackRow = (stack) => {
  const links = stack.found.map((ref) => ({ label: finding(ref).title, note: `${finding(ref).program}`, href: findingHref(ref) }));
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
${worldHead({
  name: 'services',
  className: 'world--right',
  theme: 'light',
  title: 'Security audits at a fixed price',
  lede: 'You get the price before I start, and you deal with me the whole way through.',
  actions: html`${button({ label: 'Request an audit', href: '/contact', variant: 'primary', size: 'lg', iconEnd: 'arrow-up-right' })}
      ${button({ label: 'See past findings', href: '/work', size: 'lg' })}`,
})}

<section class="band theme-light" data-nav-band="light" id="pricing" aria-labelledby="pricing-heading">
  <div class="wrap">
    <div class="twin twin--head">
      <h2 id="pricing-heading" data-reveal="words">What it costs and how long it takes</h2>
      <p class="lede">The price depends on how much code there is and what it’s written in.</p>
    </div>
    ${OFFERS.map(offerRow)}
  </div>
</section>

<section class="band theme-dark" data-nav-band="dark" id="a-finding" aria-labelledby="finding-heading">
  <div class="wrap">
    <div class="twin twin--head">
      <h2 id="finding-heading" data-reveal="words">What a finding looks like</h2>
      <p class="lede">This is one of my published reports, shortened. ${reportLink(SAMPLE.report)}</p>
    </div>
    <div class="sheet">
      ${PARTS.map((part) => html`<div class="sheet__part twin">
        <div class="sheet__note"><h3>${part.title}</h3><p>${part.text}</p></div>
        <div class="sheet__body theme-light">${part.body}</div>
      </div>`)}
    </div>
  </div>
</section>

<section class="band theme-light" data-nav-band="light" id="process" aria-labelledby="process-heading">
  <div class="wrap twin">
    <div class="twin__text twin__stay">
      <h2 id="process-heading" data-reveal="words">How an audit goes</h2>
      <p class="lede">AI models help me look for leads, and I check each one myself.</p>
    </div>
    <ol class="phases">${STEPS.map((step) => html`<li data-reveal><h3>${step.title}</h3><p>${step.text}</p></li>`)}</ol>
  </div>
</section>

<section class="band theme-dark" data-nav-band="dark" id="stacks" aria-labelledby="stacks-heading">
  <div class="wrap">
    <div class="twin twin--head">
      <h2 id="stacks-heading" data-reveal="words">What I audit</h2>
      <p class="lede">Each one comes with two bugs I found in public contests.</p>
    </div>
    <div class="rows">
      ${STACKS.map(stackRow)}
    </div>
  </div>
</section>

${finale({
  title: 'Not sure which one you need?',
  text: 'Send me the repository or describe it in a few lines, and I’ll tell you which one makes sense and what it costs.',
})}`;

export default {
  path: PATH,
  title: 'Security Audit Services & Pricing | Bounty Operator',
  description: 'Fixed-price security audits by Tradi3: small changes from $4,500, pre-contest audits from $9,500, full protocols from $18,000, and a monthly retainer.',
  nav: 'services',
  styles: ['/css/firm.css', '/css/world.css'],
  scripts: ['/js/evidence.mjs'],
  jsonld: [breadcrumbsLd([{ name: 'Services', path: PATH }]), professionalServiceLd()],
  lastmod: '2026-12-22',
  body,
};
