// /systems: what AI does in an audit, one claim held against its own test, the
// twelve questions a finding has to answer, and what happens to the code.
//
// The questions are short forms of the public checks in method/_shared.mjs.
// How a check or a gauntlet stage is carried out is the hosted product and is
// not described here.

import { button, closingBand, html, link } from '../components.mjs';
import { EXAMPLE } from '../evidence.mjs';
import { claimCells } from '../exhibits.mjs';
import { breadcrumbsLd } from '../layout.mjs';
import { CHECKS, RECORD_CLAIM } from './method/_shared.mjs';

const PATH = '/systems';

const PHASES = [
  {
    title: 'Several models read the code',
    text: 'Each works in its own copy, and their answers are compared before anyone believes one of them.',
    more: html`Our open-source tool for this had 249 stars on GitHub on 22 December 2026: ${link({ label: 'Agent Hub', href: 'https://github.com/ichikuruma22-star/agent-hub', external: true })}`,
  },
  {
    title: 'Every lead has to answer twelve questions',
    text: 'Is it new? Is it in the live version? Can an ordinary attacker do every step? Weak leads end here.',
  },
  {
    title: 'A test shows the damage',
    text: 'The attack runs on the unmodified code, next to a control run that behaves as it should. The tools are Foundry, Medusa, Z3 and Cargo.',
  },
  {
    title: 'Tradi3 reads the code and decides',
    text: 'Nothing goes into your report on a model’s word. Tradi3 checks each proof, writes the patch and tests your fix.',
  },
];

/** Check number -> the same question in a few words. /method has the full one. */
const QUESTIONS = {
  1: 'Can an ordinary attacker do every step?',
  2: 'If it was dropped before, what is new?',
  3: 'Did the project mean it to work this way?',
  4: 'Do the rules exclude this kind of bug?',
  5: 'Is it in the version that is live?',
  6: 'Is it already known?',
  7: 'Is it one we already reported?',
  8: 'Does the test show the damage itself?',
  9: 'Can real use lead to this state?',
  10: 'Which row of the severity table fits?',
  11: 'Did the platform store what we wrote?',
  12: 'How soon would someone else find it?',
};

const question = (check) => {
  const text = QUESTIONS[check.n];
  if (!text) throw new Error(`Check ${check.n}, ${check.name}, has no short question.`);
  return html`<li><a href="/method#check-${check.n}"><span class="questions__n" aria-hidden="true">${check.n}</span><span>${text}</span></a></li>`;
};

const HANDLING = [
  {
    title: 'In an audit',
    text: 'The agreement sets out how AI models are used on your code. A mutual NDA can come before any of it.',
    link: { label: 'Request an audit', href: '/contact' },
  },
  {
    title: 'On this website',
    text: 'The hosted tools hold what you send in memory for one request. Files, prompts, keys and answers are not stored.',
    link: { label: 'How the site is secured', href: '/security' },
  },
  {
    title: 'Before you send anything',
    text: 'A check that runs in your browser looks for private keys, seed phrases and private links in your files.',
    link: { label: 'Check your files for secrets', href: '/tools/secret-check' },
  },
  {
    title: 'Afterwards',
    text: 'Every review packet lists a hash of each file, so you can see which version was read.',
    link: { label: 'Verify a packet', href: '/tools/verify' },
  },
];

const body = html`
<div class="wrap">
  <header class="page-head page-field">
    <h1>AI suggests where to look. A test decides.</h1>
    <p class="lede">Models read fast and are often wrong. A finding counts when a test passes and Tradi3 has read the code behind it.</p>
    <div class="cluster page-head__actions">
      ${button({ label: 'Request an audit', href: '/contact', variant: 'primary', size: 'lg' })}
      ${button({ label: 'The twelve questions', href: '#checks', size: 'lg' })}
    </div>
  </header>
</div>

<section class="section" id="workflow" aria-labelledby="workflow-heading">
  <div class="wrap twin">
    <div class="twin__text">
      <h2 id="workflow-heading">From a hunch to a finding</h2>
      <p class="lede">What a model says is a lead. It takes three more steps to become a finding.</p>
    </div>
    <ol class="phases">${PHASES.map((phase) => html`<li><h3>${phase.title}</h3><div class="phases__text"><p>${phase.text}</p>${phase.more && html`<p class="fine">${phase.more}</p>`}</div></li>`)}</ol>
  </div>
</section>

<section class="section section--tint" id="example" aria-labelledby="example-heading">
  <div class="wrap twin">
    <div class="twin__text">
      <h2 id="example-heading">The draft said Critical. The code said Medium.</h2>
      <p class="lede">We wrote this example, contract and all. The draft says an attacker can take every deposit. In its own test the attacker gets the reward budget. The code stops payouts there, and depositors can still withdraw. The bug is real, and it is a Medium.</p>
      <p>${link({ label: 'Open the whole example', href: EXAMPLE.href })}</p>
    </div>
    <div>
      <p class="exhibit__key">1 square is ${EXAMPLE.unit.toLocaleString('en-US')} tokens</p>
      ${claimCells()}
    </div>
  </div>
</section>

<section class="section" id="checks" aria-labelledby="checks-heading">
  <div class="wrap">
    <div class="twin twin--head">
      <h2 id="checks-heading">Twelve questions for every lead</h2>
      <p class="lede">${RECORD_CLAIM.replace(/^Twelve checks from/, 'They come from')} Each one links to the reason behind it.</p>
    </div>
    <ol class="questions">${CHECKS.map(question)}</ol>
  </div>
</section>

<section class="section" id="opsec" aria-labelledby="opsec-heading">
  <div class="wrap">
    <div class="twin twin--head">
      <h2 id="opsec-heading">What happens to your code</h2>
      <p class="lede">This is settled before you share anything.</p>
    </div>
    <dl class="handling">${HANDLING.map((entry) => html`<div><dt>${entry.title}</dt><dd><p>${entry.text}</p><p><a class="link" href="${entry.link.href}">${entry.link.label}</a></p></dd></div>`)}</dl>
  </div>
</section>

<div class="wrap">
  ${closingBand({
    title: 'Have your next release read this way',
    text: 'Send the repository or a few lines about it. You get a fixed price within 24 hours.',
    actions: [
      { label: 'Request an audit', href: '/contact' },
      { label: 'See past findings', href: '/work' },
    ],
  })}
</div>`;

export default {
  path: PATH,
  title: 'How AI Fits In | Bounty Operator',
  description: 'AI models suggest where to look in an audit, and a runnable test decides. The twelve questions a finding has to answer, and what happens to your code.',
  nav: 'systems',
  styles: ['/css/firm.css'],
  scripts: ['/js/evidence.mjs'],
  jsonld: [breadcrumbsLd([{ name: 'Systems', path: PATH }])],
  lastmod: '2026-12-22',
  body,
};
