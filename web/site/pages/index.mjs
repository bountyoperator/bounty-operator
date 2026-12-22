// /: the home page. One real finding on the first screen, three more under it,
// then where they were ranked, what an audit costs, and how to ask for one.

import { button, closingBand, faq, html, icon, severityChip, stackTable } from '../components.mjs';
import { ENS_RECORD, REPORTS, VERIFIED } from '../evidence.mjs';
import { excerpt, headroomCells, reportLink, rootCells, scanStage, standings, tipCells } from '../exhibits.mjs';
import { SITE, faqPageLd, organizationLd, professionalServiceLd, websiteLd } from '../layout.mjs';
import { OFFERS } from '../offers.mjs';

const PATH = '/';

const EXHIBITS = [
  {
    report: REPORTS.plether,
    key: '1 square is 1 share',
    visual: headroomCells(),
    title: '1,000 shares of room needed, 999 left',
    text: 'The junior vault adds 1,000 shares to every conversion, and nothing stopped deposits from using up that room. After that, no one could withdraw. In the test, twelve deposits worth 112.78 USDG, made over 3.5 years, froze 271,748.73 USDG that belonged to someone else.',
  },
  {
    report: REPORTS.quantus,
    key: '1 square is 1% of the balance',
    visual: tipCells(),
    title: 'The lock checked the call and forgot the tip',
    text: 'A high-security account delays its transfers, so a guardian can stop a thief. But the tip on a harmless call had no limit, and it left at once. In the test, one transaction took 99% of the balance.',
  },
  {
    report: REPORTS.base,
    key: '1 square is 1 byte of the proof’s public input',
    visual: rootCells(),
    title: 'The contract expected 32 bytes, the prover sent 96',
    text: 'The contract checks one block root every 30 blocks. The official prover was fixed at one every 10, so its proof carried two roots too many. With the official tools, no challenge could be proved.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Who does the audit?',
    a: 'Tradi3 does all of it, from the first call to the last fix. No work is passed to anyone else.',
  },
  {
    q: 'What do I get at the end?',
    a: 'Every confirmed Critical, High and Medium finding comes with the exact file and lines, a test you can run, and a suggested patch. One check of your fixes is included. A full protocol audit adds a threat model and a PDF report.',
  },
  {
    q: 'How soon can you start, and what will it cost?',
    a: 'Send a repository link or a rough line count, and you get a fixed quote and a start date within 24 hours. A small change starts at $4,500, a full protocol at $18,000.',
  },
  {
    q: 'Is my code safe with you?',
    a: 'A mutual NDA is available before you share anything, and the agreement sets out how AI models are used on your code. Nothing about your audit is published without your written consent.',
  },
  {
    q: 'Which languages do you audit?',
    a: 'Solidity, Rust and TypeScript, including DeFi protocols, chain runtimes, zero-knowledge verifiers and wallet signing. The places where two of them meet get the closest look.',
  },
];

function exhibit({ report, key, visual, title, text }) {
  return html`<article class="exhibit">
  <div class="exhibit__visual"><p class="exhibit__key">${key}</p>${visual}</div>
  <div class="exhibit__text">
    <p class="exhibit__meta">${severityChip(report.severity)}<span>${report.program}</span></p>
    <h3>${title}</h3>
    <p>${text}</p>
    ${excerpt(report)}
    <p>${reportLink(report)}</p>
  </div>
</article>`;
}

const body = html`
<section class="firm-hero" aria-labelledby="hero-title">
  <div class="wrap firm-hero__copy">
    <h1 id="hero-title">Smart contract audits that catch what looks correct</h1>
    <div class="firm-hero__side">
      <p class="lede">Tradi3 reads your code from the first line to the last fix, and proves every finding with a test you can run.</p>
      <div class="cluster">
        ${button({ label: 'Request an audit', href: '/contact', variant: 'primary', size: 'lg' })}
        ${button({ label: 'Prices from $4,500', href: '#services', size: 'lg' })}
      </div>
    </div>
  </div>
  ${scanStage()}
</section>

<section class="section findings" id="findings" aria-labelledby="findings-heading">
  <div class="wrap">
    <div class="exhibit exhibit--lead">
      <div class="exhibit__text">
        <h2 id="findings-heading"><span>The page cleaned the name.</span> <span>The wallet didn’t.</span></h2>
        <p class="lede">A renewal link with an invisible character in it looked right: your name, your price, your expiry date. The payment renewed an attacker’s copy, and your own name was left to expire.</p>
      </div>
      <div class="exhibit__text">
        ${excerpt(REPORTS.ens)}
        <p class="fine">All code and output on this page is copied from the published reports.</p>
      </div>
    </div>
    ${EXHIBITS.map(exhibit)}
    <p class="findings__more">${button({ label: 'See all 17 published findings', href: '/work', iconEnd: 'arrow-right' })}</p>
  </div>
</section>

<section class="section section--tint" id="track-record" aria-labelledby="record-heading">
  <div class="wrap">
    <div class="twin twin--head">
      <h2 id="record-heading">Ranked in public, against everyone else who looked</h2>
      <div>
        <p class="lede"><strong>${ENS_RECORD}.</strong> <a href="${SITE.builder.url}" target="_blank" rel="noopener noreferrer">Top Ranked on Immunefi</a>: 67th on its all-time leaderboard on ${VERIFIED}, with 44 paid reports published.</p>
      </div>
    </div>
    ${standings()}
    <p class="fine places__note">One line is one ranked researcher. Immunefi counts paid duplicates in its totals, so 44 reports are not 44 different bugs.</p>
  </div>
</section>

<section class="section" id="services" aria-labelledby="services-heading">
  <div class="wrap">
    <div class="twin twin--head">
      <h2 id="services-heading">One fixed price, agreed before work starts</h2>
      <p class="lede">Every audit includes a runnable test for each serious finding, a suggested patch, and one check of your fixes.</p>
    </div>
    ${stackTable({
      label: 'Audits and prices',
      className: 'offers',
      columns: [{ label: 'Audit' }, { label: 'Size' }, { label: 'Time' }, { label: 'Price', align: 'end' }],
      rows: OFFERS.map((offer) => [
        html`<a class="offers__name" href="/services#${offer.anchor}">${offer.name}</a><span class="offers__for">${offer.for}</span>`,
        offer.size,
        offer.time,
        html`<span class="offers__price">${offer.price}</span>`,
      ]),
    })}
  </div>
</section>

<section class="section" id="systems" aria-labelledby="systems-heading">
  <div class="wrap twin">
    <div class="twin__text">
      <h2 id="systems-heading">AI finds leads. A test proves them.</h2>
      <p class="lede">Models read fast and are often wrong, so what one says is only a lead. A finding counts when a test passes and Tradi3 has read the code behind it.</p>
    </div>
    <ul class="arrows">
      <li><a href="/systems"><span>How AI is used in an audit</span>${icon('arrow-right')}</a></li>
      <li><a href="/method"><span>The twelve checks a finding has to pass</span>${icon('arrow-right')}</a></li>
      <li><a href="/open-source"><span>Our tools, free and open source</span>${icon('arrow-right')}</a></li>
    </ul>
  </div>
</section>

<section class="section" id="faq" aria-labelledby="faq-heading">
  <div class="wrap twin">
    <h2 id="faq-heading">Before you get in touch</h2>
    ${faq(FAQ_ITEMS)}
  </div>
</section>

<div class="wrap" id="scope-request">
  ${closingBand({
    title: 'Send the repository, get a fixed quote within 24 hours',
    text: html`Or write to <a href="mailto:${SITE.audits}">${SITE.audits}</a>. Tradi3 answers every request.`,
    actions: [{ label: 'Request an audit', href: '/contact' }],
  })}
</div>`;

export default {
  path: PATH,
  title: 'Smart Contract Audits by Tradi3 | Bounty Operator',
  description:
    'Smart contract audits by one researcher, with a runnable test for every finding. Fixed prices from $4,500. 67th all-time on Immunefi in December 2026.',
  styles: ['/css/firm.css'],
  scripts: ['/js/evidence.mjs'],
  jsonld: [websiteLd(), organizationLd(), professionalServiceLd(), faqPageLd(FAQ_ITEMS)],
  lastmod: '2026-12-22',
  body,
};
