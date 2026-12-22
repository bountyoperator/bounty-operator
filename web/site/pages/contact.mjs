// /contact: the audit request form, what helps with a quote, and the accounts
// a message from Tradi3 can come from.

import { html, link } from '../components.mjs';
import { PROFILES } from '../findings.mjs';
import { SITE, breadcrumbsLd, professionalServiceLd } from '../layout.mjs';
import { AUDIT_REQUEST_SCRIPTS, auditRequestForm } from '../fragments/audit-request.mjs';
import { scene } from '../scenes.mjs';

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

const facts = html`<section aria-labelledby="request-reply">
  <h3 id="request-reply">What you get back</h3>
  <p>I read every request and answer it myself, with a price, a start date and what’s covered.</p>
</section>
<section aria-labelledby="request-exact">
  <h3 id="request-exact">What helps me price it</h3>
  <ul class="lines">
    <li>The commit or branch you plan to ship</li>
    <li>A line count, without tests and comments</li>
    <li>The date you launch or open the contest</li>
  </ul>
</section>
<section aria-labelledby="request-private">
  <h3 id="request-private">Your code stays private</h3>
  <p>I don’t publish your code or the findings unless you agree to it in writing. If the code is private, send me a few lines about it first. We’ll agree on an NDA and on how I can use AI models before you share it.</p>
</section>
<section aria-labelledby="request-email">
  <h3 id="request-email">Prefer email?</h3>
  <p>${mail(SITE.audits)}</p>
</section>`;

const body = html`
<div class="desk theme-dark" data-nav-band="dark" data-nav-bare>
  <div class="desk__view">${scene({ name: 'contact', first: true, className: 'desk__scene' })}</div>
  <header class="wrap desk__head">
    <h1 class="display" data-reveal="words">Request an audit</h1>
    <p class="lede" data-reveal>I’m Tradi3. Send me a link to the code or describe it in a few lines, and you’ll have a fixed price within 24 hours.</p>
  </header>
  ${auditRequestForm()}
</div>
<div class="desk__facts theme-dark" data-nav-band="dark"><div class="wrap request__facts">${facts}</div></div>

<section class="band theme-light" data-nav-band="light" id="accounts" aria-labelledby="accounts-heading">
  <div class="wrap">
    <div class="twin">
      <div class="twin__text">
        <h2 id="accounts-heading" data-reveal="words">How to check it’s me</h2>
        <p class="lede">If you get a message from someone saying they’re Tradi3, check that it came from one of these before you share code or sign anything.</p>
      </div>
      <dl class="accounts">${ACCOUNTS.map(([label, value]) => html`<div><dt>${label}</dt><dd>${value}</dd></div>`)}</dl>
    </div>
  </div>
</section>`;

export default {
  path: PATH,
  title: 'Request a Security Audit | Bounty Operator',
  description: 'Send an audit request straight to Tradi3. You get a fixed price within 24 hours, and a mutual NDA before you share any code if you want one.',
  styles: ['/css/firm.css', '/css/world.css'],
  scripts: [...AUDIT_REQUEST_SCRIPTS],
  jsonld: [breadcrumbsLd([{ name: 'Contact', path: PATH }]), professionalServiceLd()],
  lastmod: '2026-12-22',
  body,
};
