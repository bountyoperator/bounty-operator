// /terms — plans, renewal, cancellation, refunds and the rules of use.
//
// Limits come from the engine (LIMITS) and SPEC section 2. Billing text follows
// the edits in .local/audit/w2/audit-legal-trust.md. The sentence that a review
// is not an audit or certification appears here and nowhere else on the site.

import { LIMITS } from '../../../public/review-core.mjs';
import { html, inline, table } from '../../components.mjs';
import { breadcrumbsLd } from '../../layout.mjs';
import { DOCS_STYLES, docPage, facts, supportLink, time } from './_shared.mjs';
import { FREE_LINE, NOT_COUNTED, OPERATOR_CLOSED } from '../../plans.mjs';

const PATH = '/terms';
const UPDATED = '2026-12-22';

const kb = (bytes) => `${bytes / 1000} KB`;
const thousands = (value) => value.toLocaleString('en-US');

const glance = facts(
  [
    { icon: 'check', title: 'Free', text: `${FREE_LINE} No payment method.` },
    { icon: 'refresh', title: 'Operator is closed to new accounts', text: 'An existing subscription renews until you cancel it.' },
    { icon: 'clock', title: 'Cancel any time', text: 'Access runs to the end of the paid period.' },
    { icon: 'key', title: 'Your provider bills you', text: 'Model usage goes to your own key, at your provider’s price.' },
  ],
  { className: 'facts--glance' },
);

const service = html`
<p>Bounty Operator reviews the files you give it and argues against your finding before a triager does. It reads text. It runs no uploaded code and contacts no target.</p>
<p>A review is not an audit or certification, and it does not decide scope, duplicates, eligibility or rewards. What you submit is your call.</p>
<p>Private security audit engagements scoped through Bounty Operator are governed by a separate Statement of Work or Master Services Agreement agreed between the parties. These terms govern the hosted review workbench, this website and any Model API credit you still hold.</p>`;

const plans = html`<p>Free costs nothing. ${OPERATOR_CLOSED} The website and the MCP server share one allowance per account. Private audits have <a href="/pricing">their own prices</a>.</p>`;

const plansTable = table({
  label: 'Plans',
  columns: [{ label: 'What you get' }, { label: 'Free' }, { label: 'Operator, existing subscribers' }],
  dense: true,
  className: 'plans-table',
  rows: [
    [html`Reviews on your API key, on the website or with <code>run_review</code>`, '1 a day, any review type', 'Unlimited'],
    ['Reviews running at once', '1', '4'],
    ['Gauntlet and Panel review', 'Example only', 'Included'],
    [html`Copy-paste reviews, and reviews your coding agent’s own model writes with <code>prepare_review</code> or the skills (code security, Solidity, draft report)`, 'Unlimited, not counted', 'Unlimited'],
    ['Free tools, repo import, local history', 'Included', 'Included'],
  ],
});

const limits = html`
<p>Both plans accept up to ${LIMITS.files} UTF-8 text files per review, ${kb(LIMITS.fileBytes)} per file, ${kb(LIMITS.totalBytes)} and ${thousands(LIMITS.totalLines)} lines in total, with instructions up to ${thousands(LIMITS.promptChars)} characters.</p>
<p>A review is one review type run through our server on your key, from the website or with <code>run_review</code> through the MCP server. ${inline(NOT_COUNTED)} The free review resets at 00:00 UTC. A review the provider fails, refuses or cuts off at the start is not counted.</p>
<p>Our server adds the method of a hosted profile to your request and sends both to the provider you chose, under your key. No page, tool or download returns it. Do not use a review to obtain it: an answer that repeats the method is stopped and counts as a review.</p>
<p>One person per account. No bulk automation, resale or limit bypassing. Rate limits apply.</p>`;

const material = html`
<p>Give the service only material you own or are permitted to review, and permitted to share with the provider you select.</p>
<p>Take live secrets and other people’s personal data out first. The privacy check in the workbench flags what it finds before anything is sent.</p>
<p>Do not use the service to attack a target.</p>`;

const provider = html`
<p>You bring your own API key, and your provider bills usage to you directly.</p>
<p>A hosted review sends your files and your key through our server to that provider. Our server adds the review method and stores none of the request or the answer.</p>
<p>A request that fails or times out can still be billed by the provider.</p>
<p>Prompt export of the three core profiles is free on both plans. You run the exported prompt in your own chat app or local model. Every other profile runs as a hosted review.</p>`;

const billing = html`
<p>Operator takes no new subscriptions. An existing one renews automatically at its own price until you cancel: US$10 every month, or US$10 every week on the older weekly plan. The Stripe portal shows which one you have. A weekly subscription is not moved to the monthly plan.</p>
<p>Cancel in the billing portal before renewal: open <a href="/workbench#account/billing">Billing in your account</a>. Access runs to the end of the paid period. Price changes are posted here 14 days ahead and never apply to a period already paid.</p>
<p>If you paid and got no access, or the service was down for a material part of your paid period, we fix it or refund that charge. Otherwise a started period is not refunded. A refund, chargeback or failed renewal ends paid access. Your statutory consumer rights are unaffected.</p>
<p>For a billing problem, email ${supportLink()} with the receipt reference. Leave out card numbers, API keys, recovery codes and private reports.</p>`;

const accounts = html`
<p>Accounts use passkeys. There is no password.</p>
<p>Keep your recovery code private. Anyone who has it can sign in. Using it replaces it and signs out every session and connection token.</p>
<p>We suspend accounts used for abuse.</p>`;

const apiCredit = html`<p>The Model API is closed. It takes no requests, no new keys and no payments, and no automatic top-up is charged.</p>
<p>Credit you bought does not expire. Write to ${supportLink()} for a refund to the original payment method. We refund the unused purchased amount; credit already used is not refunded merely because a model answer was unhelpful.</p>
<p>The monthly Operator plan came with US$2 in API credit per paid month. That credit can no longer be spent and has no separate cash refund; the refund terms above apply to the payment it came with. If you subscribed for that credit, write to us.</p>
<p>A refund or chargeback removes the credit that came from the payment. Your statutory consumer rights are unaffected.</p>`;

const rest = html`
<p>The <a href="/privacy">privacy policy</a> lists what we store. The <a href="/security">security page</a> shows how it is protected.</p>
<p>The three core profiles, the free tools, the command-line kit and the MCP server are open source under the MIT licence. Using them needs no subscription. The gauntlet stages and the panel cross-examination run on the hosted service. The method of a hosted profile is not published, and the open-source licence does not cover it. The licence is on the <a href="/licenses">licences page</a>.</p>
<p>We update this page when the terms change. The date at the top is the current version.</p>`;

const body = docPage({
  head: {
    crumbs: [{ label: 'Bounty Operator', href: '/' }, { label: 'Terms' }],
    title: 'Terms of service',
    lede: html`Built by Tradi3. Sold and operated by Vaytric, the name on your Stripe receipt. Support: ${supportLink()}.`,
    meta: html`Last updated ${time(UPDATED)}`,
  },
  before: glance,
  sections: [
    { id: 'service', title: 'The service', body: service },
    { id: 'plans', title: 'Plans and limits', body: html`${plans}${plansTable}${limits}` },
    { id: 'material', title: 'Your material', body: material },
    { id: 'provider', title: 'Your AI provider', body: provider },
    { id: 'billing', title: 'Subscription, cancellation and refunds', label: 'Billing and refunds', body: billing },
    { id: 'api-credit', title: 'Model API credit', body: apiCredit },
    { id: 'accounts', title: 'Accounts', body: accounts },
    { id: 'more', title: 'Privacy, source and changes', label: 'Privacy and changes', body: rest },
  ],
});

export default {
  path: PATH,
  title: 'Terms of service | Bounty Operator',
  description:
    'The free plan, existing Operator subscriptions, cancellation, refunds, unused Model API credit and the rules of use.',
  styles: DOCS_STYLES,
  jsonld: [breadcrumbsLd([{ name: 'Terms', path: PATH }])],
  lastmod: UPDATED,
  body,
};
