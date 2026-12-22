// /systems: what AI does in an audit, one claim held against its own test, the
// twelve questions a finding has to answer, and what happens to the code.
//
// The questions are the headings of the public checks on /method.
// How a check or a gauntlet stage is carried out is the hosted product and is
// not described here.

import { button, html, link } from '../components.mjs';
import { EXAMPLE } from '../evidence.mjs';
import { claimCells } from '../exhibits.mjs';
import { breadcrumbsLd } from '../layout.mjs';
import { finale, worldHead } from '../scenes.mjs';
import { CHECKS, QUESTIONS } from './method/_shared.mjs';

const PATH = '/systems';

const PHASES = [
  {
    title: 'Several models read the code',
    text: 'Each one works in its own copy of the code, and I compare what they come back with.',
    more: html`The tool I built for this is open source, with 249 stars on GitHub on 22 December 2026: ${link({ label: 'Agent Hub', href: 'https://github.com/ichikuruma22-star/agent-hub', external: true })}`,
  },
  {
    title: 'I put each lead through twelve questions',
    text: 'For example, I drop it if someone has already reported it or it isn’t in the live version.',
  },
  {
    title: 'I write a test that shows the damage',
    text: 'It runs the attack on the unmodified code, next to a normal run for comparison. I use Foundry, Medusa, Z3 and Cargo.',
  },
  {
    title: 'I read the code and make the call',
    text: 'I check each proof myself and write the patch. Later I test your fix.',
  },
];

const question = (check) => html`<li><a href="/method#check-${check.n}"><span class="questions__n" aria-hidden="true">${check.n}</span><span>${QUESTIONS[check.n]}</span></a></li>`;

const HANDLING = [
  {
    title: 'In an audit',
    text: 'Our agreement says how AI models can be used on your code. If you want a mutual NDA, we sign it first.',
    link: { label: 'Request an audit', href: '/contact' },
  },
  {
    title: 'On this website',
    text: 'The hosted tools keep what you send in memory for one request. They don’t store files, prompts, keys or answers.',
    link: { label: 'How the site is secured', href: '/security' },
  },
  {
    title: 'Before you send anything',
    text: 'You can run a check in your browser that looks for private keys, seed phrases and private links in your files.',
    link: { label: 'Check your files for secrets', href: '/tools/secret-check' },
  },
  {
    title: 'Afterwards',
    text: 'A review from the tools comes as a packet with a hash of every file it read, so you can check later which version was reviewed.',
    link: { label: 'Verify a packet', href: '/tools/verify' },
  },
];

const body = html`
${worldHead({
  loop: 'sieve',
  alt: 'Grey glass beads rain on three fine sieves, one above the other. Almost all of them stay behind. One glowing green bead comes through the last sieve and lands in a stone dish.',
  title: 'How I use AI in an audit',
  lede: 'AI models are quick at suggesting where to look, and they’re wrong a lot. A Critical, High or Medium only goes in your report once a test shows it and I’ve read the code myself.',
  actions: html`${button({ label: 'Request an audit', href: '/contact', variant: 'primary', size: 'lg', iconEnd: 'arrow-up-right' })}
      ${button({ label: 'The twelve questions', href: '#checks', size: 'lg' })}`,
})}

<section class="band theme-light" data-nav-band="light" id="workflow" aria-labelledby="workflow-heading">
  <div class="wrap twin">
    <div class="twin__text twin__stay">
      <h2 id="workflow-heading" data-reveal="words">How a lead becomes a finding</h2>
      <p class="lede">A lead is anything a model flags. This is how I check it.</p>
    </div>
    <ol class="phases">${PHASES.map((phase) => html`<li data-reveal><h3>${phase.title}</h3><div class="phases__text"><p>${phase.text}</p>${phase.more && html`<p class="fine">${phase.more}</p>`}</div></li>`)}</ol>
  </div>
</section>

<section class="band theme-dark" data-nav-band="dark" id="example" aria-labelledby="example-heading">
  <div class="wrap twin">
    <div class="twin__text">
      <h2 id="example-heading" data-reveal="words">A report that claimed more than its test showed</h2>
      <p class="lede">I made up this contract and bug report to show how one of the checks works. The report says an attacker can take every deposit, but its own test only took the reward money, and depositors can still withdraw. So the bug is real, but it’s a Medium and not a Critical.</p>
      <p>${link({ label: 'Open the whole example', href: EXAMPLE.href })}</p>
    </div>
    <div>
      ${claimCells()}
      <p class="cells__key">1 bead is ${EXAMPLE.unit.toLocaleString('en-US')} tokens</p>
    </div>
  </div>
</section>

<section class="band theme-light" data-nav-band="light" id="checks" aria-labelledby="checks-heading">
  <div class="wrap">
    <div class="twin twin--head">
      <h2 id="checks-heading" data-reveal="words">The twelve questions</h2>
      <p class="lede">They come from 105 real cases on five platforms, some paid and some closed. A few only apply to contests. Open one to see why I ask it.</p>
    </div>
    <ol class="questions">${CHECKS.map(question)}</ol>
  </div>
</section>

<section class="band theme-dark" data-nav-band="dark" id="opsec" aria-labelledby="opsec-heading">
  <div class="wrap">
    <div class="twin twin--head">
      <h2 id="opsec-heading" data-reveal="words">What happens to your code</h2>
      <p class="lede">We settle this before you share anything.</p>
    </div>
    <dl class="handling">${HANDLING.map((entry) => html`<div><dt>${entry.title}</dt><dd><p>${entry.text}</p><p><a class="link" href="${entry.link.href}">${entry.link.label}</a></p></dd></div>`)}</dl>
  </div>
</section>

${finale({
  title: 'Send me your code',
  text: 'The repository or a few lines about it is enough. You’ll have a fixed price within 24 hours.',
})}`;

export default {
  path: PATH,
  title: 'How AI Fits In | Bounty Operator',
  description: 'AI models suggest where to look in an audit, and a runnable test decides. The twelve questions a finding has to answer, and what happens to your code.',
  nav: 'systems',
  styles: ['/css/firm.css', '/css/world.css'],
  scripts: ['/js/evidence.mjs', '/js/objects.mjs'],
  jsonld: [breadcrumbsLd([{ name: 'How AI fits in', path: PATH }])],
  lastmod: '2026-12-22',
  body,
};
