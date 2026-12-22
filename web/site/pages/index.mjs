// /: the home page. A closed vault that opens as you scroll, four real bugs as
// objects you can look into, then the record, how the work is done, what it
// costs, and how to ask for it.

import { button, faq, html, icon, severityChip } from '../components.mjs';
import { REPORTS, VERIFIED } from '../evidence.mjs';
import { excerpt, reportLink } from '../exhibits.mjs';
import { COMPETITIONS, monthOf } from '../findings.mjs';
import { SITE, faqPageLd, organizationLd, professionalServiceLd, websiteLd } from '../layout.mjs';
import { OFFERS, tight } from '../offers.mjs';
import { bugObject, finale, loopObject, scene, vault } from '../scenes.mjs';

const PATH = '/';

const BUGS = [
  {
    id: 'ens',
    band: 'light',
    side: 'right',
    title: html`The wallet signed <em>a different name</em> than the page showed`,
    text: 'Someone sends you a link to renew your ENS name. It shows the right name and the right price, but there’s an invisible character hidden in it. You pay, an attacker’s copy of the name gets renewed, and yours runs out.',
    fixed: 'With the fix, the wallet signs the same cleaned-up name you see on the page.',
    bug: 'Black letters spell yourname.eth on a sunlit stone. In their shadow an orange block stands between the name and the dot, where the letters show nothing.',
    fix: 'The orange block is gone. The shadow reads the same as the letters, with a green line under it.',
    tags: [
      { part: 'page', says: 'What the page shows', side: 'up' },
      { part: 'wallet', says: 'What the wallet signs', side: 'down', when: 'bug', bug: true },
      { part: 'wallet', says: 'What the wallet signs', side: 'down', when: 'fixed' },
    ],
  },
  {
    id: 'plether',
    band: 'light',
    side: 'left',
    title: html`Small deposits <em>jammed</em> the vault shut`,
    text: 'Each time the vault converts between shares and money, it needs room for 1,000 more shares. Nothing stopped deposits from using up that room. In my test, 112.78 USDG of deposits froze 271,748.73 USDG that belonged to someone else.',
    fixed: 'With the fix, the vault turns away any deposit that would use up that room, so everyone can still withdraw.',
    bug: 'Metal discs fill a glass jar up to its line. One more drops in, jams under the lid, the line turns orange, and the lid cannot come off.',
    fix: 'A shutter in the lid closes at the line. The extra disc stays outside, and the lid lifts off.',
    tags: [
      { part: 'room', says: 'Must stay free', bug: true },
      { part: 'deposits', says: 'Deposits', side: 'left' },
    ],
  },
  {
    id: 'quantus',
    band: 'dark',
    side: 'right',
    title: html`A locked account could be emptied through <em>the tip</em>`,
    text: 'A high-security account holds its transfers back so a guardian has time to stop a thief. But the tip had no limit, and tips are paid straight away. In my test, one allowed transaction with a huge tip took 99% of the balance.',
    fixed: 'With the fix, the tip is refused or held back like any other transfer.',
    bug: 'A safe with its door barred and a green light on the lock. Metal beads pour out of a small round hole in its side.',
    fix: 'A plug with its own green light closes the hole, and the beads stay inside.',
    tags: [
      { part: 'door', says: 'Transfers: locked', side: 'up' },
      { part: 'tip', says: 'The tip: no limit', when: 'bug', bug: true },
      { part: 'tip', says: 'The tip: locked', when: 'fixed' },
    ],
  },
  {
    id: 'base',
    band: 'dark',
    side: 'left',
    title: html`The prover sent <em>three</em> block roots and the contract accepts one`,
    text: 'When a wrong result about the chain gets posted, someone has to send a proof to stop it. The contract wants one block root for every 30 blocks, and the official prover sent one for every 10. Each proof had three in it, so it could never pass.',
    fixed: 'With the fix, the prover asks the contract for the interval and sends one root.',
    bug: 'A plug with three pins slides towards a plate with one hole. Two pins hit the metal and it stops.',
    fix: 'A plug with one pin slides into the hole, and a green ring lights up.',
    tags: [
      { part: 'sent', says: 'Sent: 3', side: 'up', when: 'bug', bug: true },
      { part: 'sent', says: 'Sent: 1', side: 'up', when: 'fixed' },
      { part: 'expected', says: 'Expected: 1' },
    ],
  },
];

const bugPanel = (entry) => {
  const report = REPORTS[entry.id];
  return html`<article class="panel panel--${entry.side}" data-object data-showing="bug" aria-labelledby="bug-${entry.id}">
  <header class="panel__head">
    <p class="panel__meta">${severityChip(report.severity)}<span>${report.program}</span></p>
    <h3 class="panel__title" id="bug-${entry.id}" data-reveal="words">${entry.title}</h3>
  </header>
  ${bugObject({ name: entry.id, bug: entry.bug, fix: entry.fix, tags: entry.tags })}
  <div class="panel__text">
    <div class="panel__say" aria-live="polite">
      <p data-when="bug">${entry.text}</p>
      <p data-when="fixed">${entry.fixed}</p>
    </div>
    <div class="panel__more">
      <details class="panel__proof"><summary>See the test${icon('plus')}</summary>${excerpt(report)}</details>
      <p>${reportLink(report)}</p>
    </div>
  </div>
</article>`;
};

/** The best results: [place, where, when, what was found, source]. The counts are in site/findings.mjs. */
const RECORD = [
  ['firelight', '2 valid High reports'],
  ['quantus', '1 Critical and 1 High'],
  ['ens', '17 valid Critical reports, more than anyone else in the contest'],
].map(([id, found]) => {
  const contest = COMPETITIONS.find((entry) => entry.id === id);
  return { place: `${contest.place} of ${contest.of}`, where: `${contest.name} contest`, when: monthOf(contest.date), found, href: contest.links[0].href };
});
RECORD.push({ place: '67th all time', where: 'Immunefi’s leaderboard', when: VERIFIED, found: '44 paid reports', href: SITE.builder.url });

const STEPS = [
  ['I read the code, and so do several AI models', 'The models come up with a lot of leads, and most of them turn out to be wrong.'],
  ['I try to rule each one out', 'If it can’t happen in real use, or it isn’t in the version you’re shipping, it doesn’t go in your report.'],
  ['I write a test for what’s left', 'If the attack works, I write it up with a patch for you.'],
];

const FAQ_ITEMS = [
  {
    q: 'Who does the audit?',
    a: 'I do. Nobody else works on it. AI models help me look for leads, and I check each one myself.',
  },
  {
    q: 'What do I get at the end?',
    a: 'For every confirmed Critical, High and Medium you get the exact file and lines, a test you can run and a suggested patch, and I check your fixes afterwards. A full protocol audit also comes with a threat model, a second audit of your fixes and a PDF report.',
  },
  {
    q: 'How soon can you start, and what will it cost?',
    a: 'Send me a repository link or a rough line count and I’ll reply with a fixed price and a start date. Small changes start at $4,500 and full protocols at $18,000.',
  },
  {
    q: 'Is my code safe with you?',
    a: 'We can sign a mutual NDA before you share anything, and our agreement says how AI models can be used on your code. I don’t publish anything about your audit unless you agree to it in writing.',
  },
  {
    q: 'Which languages do you audit?',
    a: 'Solidity, Rust and TypeScript. That covers DeFi protocols, chain runtimes, zero-knowledge verifiers and wallet signing. I spend the most time where those parts call each other.',
  },
];

const body = html`
${vault({
  hero: html`<div class="vault__copy">
          <h1 class="display" id="hero-title">I audit smart contracts and prove the bugs I find</h1>
          <p class="lede">I’m Tradi3. You deal with me the whole way through, and every serious finding comes with a test you can run yourself.</p>
          <div class="cluster">
            ${button({ label: 'Request an audit', href: '/contact', variant: 'primary', size: 'lg', iconEnd: 'arrow-up-right' })}
            ${button({ label: 'Prices from $4,500', href: '#services', size: 'lg' })}
          </div>
        </div>`,
  foot: html`<p class="vault__fact"><a href="#track-record">67th on Immunefi’s all-time leaderboard on ${VERIFIED}</a></p>
        <p class="vault__cue">Scroll to open it</p>`,
})}

<section class="band theme-light" data-nav-band="light" id="findings" aria-labelledby="findings-heading">
  <div class="wrap">
    <header class="band__head">
      <h2 class="display" id="findings-heading" data-reveal="words">Four bugs I found in public contests</h2>
      <p class="lede" data-reveal>In a public contest, a protocol opens its code and pays the people who find bugs in it. Each picture shows the bug first. Press The fix to see it fixed.</p>
    </header>
    ${BUGS.filter((entry) => entry.band === 'light').map(bugPanel)}
  </div>
</section>

<section class="band theme-dark" data-nav-band="dark" aria-label="Two more findings">
  <div class="wrap">
    ${BUGS.filter((entry) => entry.band === 'dark').map(bugPanel)}
    <p class="band__more" data-reveal>${button({ label: 'See all 17 published findings', href: '/work', size: 'lg', iconEnd: 'arrow-right' })}</p>
  </div>
</section>

<section class="band theme-light" data-nav-band="light" id="track-record" aria-labelledby="record-heading">
  <div class="wrap">
    <h2 class="display" id="record-heading" data-reveal="words">Contest results</h2>
    <ul class="ledger ledger--results">${RECORD.map((entry) => html`<li data-reveal><a class="ledger__row" href="${entry.href}" target="_blank" rel="noopener noreferrer">
      <span class="ledger__name">${entry.place}</span>
      <span class="ledger__where">${entry.where}<span class="ledger__when">${entry.when}</span></span>
      <span class="ledger__found">${entry.found}</span>
      ${icon('arrow-up-right')}
    </a></li>`)}</ul>
  </div>
</section>

<section class="work-band theme-dark" data-nav-band="dark" id="systems" aria-labelledby="systems-heading">
  ${loopObject({ name: 'sieve', className: 'work-band__film', alt: 'Grey glass beads rain on three fine sieves, one above the other. Almost all of them stay behind. One glowing green bead comes through the last sieve and lands in a stone dish.' })}
  <div class="wrap work-band__inner">
    <div class="work-band__text">
      <h2 class="display" id="systems-heading" data-reveal="words">How I use AI</h2>
      <ol class="sift">${STEPS.map(([title, text]) => html`<li data-reveal><h3>${title}</h3><p>${text}</p></li>`)}</ol>
      <div class="cluster" data-reveal>
        ${button({ label: 'More on how that works', href: '/systems', iconEnd: 'arrow-right' })}
        ${button({ label: 'Get the free tools', href: '/open-source', iconEnd: 'arrow-right' })}
      </div>
    </div>
  </div>
</section>

<section class="offers-band theme-light" data-nav-band="light" id="services" aria-labelledby="services-heading">
  <div class="offers-band__view">
    ${scene({ name: 'prices', className: 'offers-band__scene', height: 500 })}
    <div class="wrap offers-band__head">
      <h2 class="display" id="services-heading" data-reveal="words">What it costs</h2>
      <p class="lede" data-reveal>You get one fixed price before I start. It covers the tests, the suggested patches and a check of your fixes.</p>
    </div>
  </div>
  <div class="wrap">
    <ul class="ledger">${OFFERS.map((offer) => html`<li data-reveal><a class="ledger__row" href="/services#${offer.anchor}">
      <span class="ledger__name">${offer.name}</span>
      <span class="ledger__for">${offer.for}</span>
      <span class="ledger__time">${tight(offer.time)}</span>
      <span class="ledger__price">${tight(offer.price)}</span>
      ${icon('arrow-right')}
    </a></li>`)}</ul>
  </div>
</section>

<section class="band theme-light" data-nav-band="light" id="faq" aria-labelledby="faq-heading">
  <div class="wrap asked">
    <h2 id="faq-heading" data-reveal="words">Before you get in touch</h2>
    ${faq(FAQ_ITEMS)}
  </div>
</section>

${finale({
  id: 'scope-request',
  name: 'contact',
  title: 'Send me your code',
  text: 'I’ll read it and come back with a fixed price within 24 hours.',
  aside: html`<a class="link" href="mailto:${SITE.audits}">${SITE.audits}</a>`,
})}`;

export default {
  path: PATH,
  title: 'Smart Contract Audits by Tradi3 | Bounty Operator',
  description:
    'Smart contract audits by one researcher, with a runnable test for every serious finding. Fixed prices from $4,500. 67th all-time on Immunefi in December 2026.',
  styles: ['/css/firm.css', '/css/world.css'],
  scripts: ['/js/vault.mjs', '/js/objects.mjs'],
  jsonld: [websiteLd(), organizationLd(), professionalServiceLd(), faqPageLd(FAQ_ITEMS)],
  lastmod: '2026-12-22',
  body,
};
