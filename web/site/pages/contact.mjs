// /contact: the audit request form, what helps with a quote, and the accounts
// a message from Tradi3 can come from.

import { html, link } from '../components.mjs';
import { timeCells } from '../exhibits.mjs';
import { PROFILES } from '../findings.mjs';
import { SITE, breadcrumbsLd, professionalServiceLd } from '../layout.mjs';
import { AUDIT_REQUEST_SCRIPTS, auditRequestForm } from '../fragments/audit-request.mjs';

const PATH = '/contact';

const mail = (address) => link({ label: address, href: `mailto:${address}` });
const out = (label, href) => link({ label, href, external: true });

const ACCOUNTS = [
  ['Audits', mail(SITE.audits)],
  ['Security reports about this site', html`${mail(SITE.security)}${out('Private advisory on GitHub', `${SITE.source}/security/advisories/new`)}`],
  ['Help with the free tools', html`${mail(SITE.support)}${link({ label: 'Support page', href: '/support' })}`],
  ['X', html`${out(SITE.x, SITE.xUrl)}${out(SITE.builder.x, 'https://x.com/Tradi3_')}`],
  ['Contest profiles', html`${out('Immunefi', PROFILES.immunefi)}${out('Sherlock', PROFILES.sherlock)}${out('Cantina', PROFILES.cantina)}`],
  ['Source code', out('bountyoperator/bounty-operator', SITE.source)],
];

const aside = html`<section aria-labelledby="request-reply">
  <h3 id="request-reply">A fixed price within 24 hours</h3>
  ${timeCells({ hours: 24, size: '24 squares, one for each hour' })}
  <p>Tradi3 reads every request and answers it. You get a price, a start date and what is covered.</p>
</section>
<section aria-labelledby="request-exact">
  <h3 id="request-exact">What makes the price exact</h3>
  <ul class="lines">
    <li>The commit or branch you plan to ship</li>
    <li>A line count, without tests and comments</li>
    <li>The date you launch or open the contest</li>
  </ul>
</section>
<section aria-labelledby="request-private">
  <h3 id="request-private">Private from the start</h3>
  <p>Your code and the findings stay between you and Tradi3. Nothing is published without your written consent.</p>
</section>
<section aria-labelledby="request-email">
  <h3 id="request-email">Prefer email?</h3>
  <p>${mail(SITE.audits)}</p>
</section>`;

const body = html`
<div class="wrap">
  <header class="page-head page-field">
    <h1>Request an audit</h1>
    <p class="lede">Send a link to the code, or describe it in a few lines. You get a fixed price within 24 hours.</p>
  </header>
</div>

${auditRequestForm({ aside })}

<section class="section section--tint" id="accounts" aria-labelledby="accounts-heading">
  <div class="wrap">
    <div class="twin">
      <div class="twin__text">
        <h2 id="accounts-heading">Is it really Tradi3?</h2>
        <p class="lede">Got a message in Tradi3’s name? Check that it came from one of these before you share code or sign anything.</p>
      </div>
      <dl class="accounts">${ACCOUNTS.map(([label, value]) => html`<div><dt>${label}</dt><dd>${value}</dd></div>`)}</dl>
    </div>
  </div>
</section>`;

export default {
  path: PATH,
  title: 'Request a Security Audit | Bounty Operator',
  description: 'Send an audit request straight to Tradi3. You get a fixed price within 24 hours, and a mutual NDA before you share any code if you want one.',
  styles: ['/css/firm.css'],
  scripts: ['/js/evidence.mjs', ...AUDIT_REQUEST_SCRIPTS],
  jsonld: [breadcrumbsLd([{ name: 'Contact', path: PATH }]), professionalServiceLd()],
  lastmod: '2026-12-22',
  body,
};
