// The not-found page. Cloudflare serves 404.html for any path without a match.

import { button, html } from '../components.mjs';

const body = html`
<div class="wrap">
  <header class="page-head page-field">
    <h1>No page at this address.</h1>
    <p class="lede">The link is out of date, or the address has a typo.</p>
    <div class="cluster page-head__actions">
      ${button({ label: 'Go to the home page', href: '/', variant: 'primary', size: 'lg' })}
      ${button({ label: 'Services and prices', href: '/services', size: 'lg' })}
    </div>
  </header>
</div>`;

export default {
  path: '/404',
  title: 'Page not found | Bounty Operator',
  description: 'There is no page at this address. Go to the home page, or see the audits Bounty Operator offers.',
  robots: 'noindex',
  sitemap: false,
  body,
};
