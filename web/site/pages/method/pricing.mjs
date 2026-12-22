// /pricing: the four prices on one screen. /services says what each includes.

import { button, closingBand, faq, html, stackTable } from '../../components.mjs';
import { breadcrumbsLd, faqPageLd, professionalServiceLd } from '../../layout.mjs';
import { OFFERS } from '../../offers.mjs';

const PATH = '/pricing';

const FAQ_ITEMS = [
  {
    q: 'How is the price worked out?',
    a: 'From the commit, the number of lines, the languages in it and your date. Rust and ZK add 25%. You get one fixed price before any work starts.',
  },
  {
    q: 'Is a check of our fixes included?',
    a: 'Yes. Tradi3 runs every test again on your fixed commit and reads each change before release.',
  },
  {
    q: 'Who does the audit?',
    a: 'Tradi3, from the first message to the last check. AI tools help with the search. No part of it is handed to a junior.',
  },
  {
    q: 'Are the open-source tools still free?',
    a: 'Yes. The agent skills, the command line tool, the browser tools and prompt export are free and MIT licensed. Operator, the monthly plan for the review tool, takes no new subscribers.',
  },
];

/** "$4,500 to $7,500" -> "Up to $7,500." */
const upTo = (offer) => `Up to ${offer.range.split(' to ')[1]}.`;

const PRICES = stackTable({
  caption: 'Prices in US dollars',
  className: 'prices',
  columns: [{ label: 'Audit' }, { label: 'Size' }, { label: 'Time' }, { label: 'Price' }],
  rows: OFFERS.map((offer) => [
    html`<a class="prices__name" href="/services#${offer.anchor}">${offer.name}</a><span class="prices__note">${offer.for}</span>`,
    offer.size,
    offer.time,
    html`<span class="prices__from">${offer.price}</span><span class="prices__note">${upTo(offer)} ${offer.note}</span>`,
  ]),
});

const body = html`
<div class="wrap">
  <header class="page-head page-field">
    <h1>Audit prices</h1>
    <p class="lede">You get one fixed price before work starts. Tradi3 does the audit, and a check of your fixes is included.</p>
    <div class="cluster page-head__actions">
      ${button({ label: 'Request an audit', href: '/contact', variant: 'primary', size: 'lg' })}
      ${button({ label: 'What each one includes', href: '/services#pricing', size: 'lg' })}
    </div>
  </header>
</div>

<section class="section" id="tiers" aria-label="Prices">
  <div class="wrap">${PRICES}</div>
</section>

<section class="section" id="faq" aria-labelledby="faq-heading">
  <div class="wrap twin">
    <div class="twin__text"><h2 id="faq-heading">Questions about price</h2></div>
    ${faq(FAQ_ITEMS, { exclusive: 'pricing-faq' })}
  </div>
</section>

<div class="wrap">
  ${closingBand({
    title: 'Get your price',
    text: 'Send a repository, a commit range or a few lines about it. The answer comes within 24 hours.',
    actions: [
      { label: 'Request an audit', href: '/contact' },
      { label: 'See past findings', href: '/work' },
    ],
  })}
</div>`;

export default {
  path: PATH,
  title: 'Audit Pricing & Turnaround | Bounty Operator',
  description: 'Fixed audit prices by Tradi3: a review of one change from $4,500, a pre-contest audit from $9,500 and a full protocol audit from $18,000.',
  nav: 'services',
  styles: ['/css/firm.css'],
  jsonld: [breadcrumbsLd([{ name: 'Pricing', path: PATH }]), professionalServiceLd(), faqPageLd(FAQ_ITEMS)],
  lastmod: '2026-12-22',
  body,
};
