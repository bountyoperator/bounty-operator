// /pricing: the four prices on one screen. Each row leads to what is in it, on /services.

import { faq, html, icon } from '../../components.mjs';
import { SITE, breadcrumbsLd, faqPageLd, professionalServiceLd } from '../../layout.mjs';
import { OFFERS, tight } from '../../offers.mjs';
import { finale } from '../../scenes.mjs';

const PATH = '/pricing';

const FAQ_ITEMS = [
  {
    q: 'How is the price worked out?',
    a: 'From the commit, the number of lines, the languages in it and your date. Rust and ZK add 25%. You get one fixed price before any work starts.',
  },
  {
    q: 'Is a check of our fixes included?',
    a: 'Yes. I read each change and run every test again on your fixed commit before you release.',
  },
  {
    q: 'Who does the audit?',
    a: 'I do. AI tools help me search, but nobody else works on it.',
  },
  {
    q: 'Are the open-source tools still free?',
    a: 'Yes. The agent skills, the command line tool, the browser tools and prompt export are free and MIT licensed.',
  },
];

const PRICES = html`<ul class="ledger ledger--full">${OFFERS.map((offer) => html`<li data-reveal><a class="ledger__row" href="/services#${offer.anchor}">
  <span class="ledger__name">${offer.name}<span class="ledger__for">${offer.for}</span></span>
  <span class="ledger__size">${offer.size}</span>
  <span class="ledger__time">${tight(offer.time)}</span>
  <span class="ledger__price">${tight(offer.range)}${offer.note && html`<span class="ledger__note">${offer.note}</span>`}</span>
  ${icon('arrow-right')}
</a></li>`)}</ul>`;

const body = html`
<section class="shelf theme-light" data-nav-band="light" id="tiers" aria-labelledby="tiers-heading">
  <div class="wrap">
    <h1 class="display" id="tiers-heading" data-reveal="words">What an audit costs</h1>
    <p class="lede" data-reveal>You get one fixed price before I start, and it includes a check of your fixes.</p>
    ${PRICES}
  </div>
</section>

<section class="band theme-dark" data-nav-band="dark" id="faq" aria-labelledby="faq-heading">
  <div class="wrap asked">
    <h2 id="faq-heading" data-reveal="words">Questions about price</h2>
    ${faq(FAQ_ITEMS, { exclusive: 'pricing-faq' })}
  </div>
</section>

${finale({
  title: 'Send me your code',
  text: 'A repository, a commit range or a few lines about it is enough. I’ll answer within 24 hours.',
  aside: html`<a class="link" href="mailto:${SITE.audits}">${SITE.audits}</a>`,
})}`;

export default {
  path: PATH,
  title: 'Audit Pricing & Turnaround | Bounty Operator',
  description: 'Fixed audit prices by Tradi3: a review of one change from $4,500, a pre-contest audit from $9,500 and a full protocol audit from $18,000.',
  nav: 'services',
  styles: ['/css/firm.css', '/css/world.css'],
  jsonld: [breadcrumbsLd([{ name: 'Pricing', path: PATH }]), professionalServiceLd(), faqPageLd(FAQ_ITEMS)],
  lastmod: '2026-12-22',
  body,
};
