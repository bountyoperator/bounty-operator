// /privacy — what the hosted site stores and what it does not.
//
// Every statement here matches SPEC section 5 (Worker contracts) and the text
// edits in .local/audit/w2/audit-legal-trust.md. If the Worker changes what it
// stores, counts or sets as a cookie, this page changes in the same commit.

import { html, inline, stackTable } from '../../components.mjs';
import { breadcrumbsLd } from '../../layout.mjs';
import { DOCS_STYLES, docPage, facts, supportLink, time } from './_shared.mjs';

const PATH = '/privacy';
/** The day this page's own text last changed. */
const PRIVACY_UPDATED = '2026-12-22';

const glance = facts(
  [
    { icon: 'eye', title: 'No ad cookies. No tracking pixels.', text: 'No third-party analytics scripts either.' },
    { icon: 'file', title: 'Your files are not stored', text: 'Files, instructions, your own AI provider API keys and review results are never written to our database or logs.' },
    { icon: 'lock', title: 'Two cookies', text: 'Both exist to sign you in. Nothing else is set.' },
    { icon: 'download', title: 'Export or delete', text: 'Download your account data or delete the account from the account panel.' },
  ],
  { className: 'facts--glance' },
);

const files = html`
<p>File selection, the privacy check and prompt export run in your browser.</p>
<p>A hosted review sends the files you selected, your instructions, the model name and your API key through our Cloudflare Worker to the provider you select. The Worker adds the review method of the profile and holds everything in memory for that one request. Your files, your instructions and your key are never written to our database or our logs, and neither is the review that comes back.</p>
<p>${inline('The Worker reads the answer to a hosted profile as it passes through, to stop an answer that repeats the method in place of a review. It keeps nothing of what it reads.')}</p>
<p>The provider you select receives your files under its own terms and keeps them under its own retention policy.</p>
<p>Exporting the prompt of a core profile contacts no provider and sends nothing of yours to our server. You paste it into a model yourself.</p>`;

const account = html`
<p>An account is a random identifier. Sign-up asks for no password and no email address.</p>
<p>We store:</p>
<ul>
<li>your passkey public keys, with their identifiers, counters, transport hints, labels and creation times</li>
<li>a hash of your recovery code</li>
<li>hashes of your session tokens, each with a CSRF token, its expiry and the time you last signed in</li>
<li>hashes of your connection tokens, with the label you gave each one and its creation, expiry and last-use times</li>
<li>the billing references listed under Payments</li>
</ul>
<p>Passkey private keys and device biometrics stay on your device.</p>`;

// What the browser keeps, key by key, as web/public/theme.js and app/*.mjs
// write it. A new key in a script means a new row here.
const code = (...names) => html`${names.map((name, index) => html`${index ? ', ' : ''}<code>${name}</code>`)}`;
export const BROWSER_STORAGE = [
  { keys: ['bo-motion'], where: 'This browser', what: 'Whether you pressed Pause motion or Play motion, when that differs from what your system asks for.' },
  { keys: ['bo-theme', 'bo-bench-hidden'], where: 'This browser', what: 'Nothing now. An earlier version of the site kept your colour theme and the columns you hid in a table here; the site removes both when a page loads.' },
  { keys: ['bo:history', 'bo-history'], where: 'This browser', what: 'Review history, when you turn it on: the packet, manifest and text of each finished review, with its profile, model, verdict and time.' },
  { keys: ['bo:known'], where: 'This browser', what: 'The value 1 once you have signed in here, so the sign-in dialog offers Sign in first and the account button reads Sign in rather than Sign up. Deleting the account removes it.' },
  { keys: ['bo:board-seen'], where: 'This browser', what: 'The date of the bounty board you last looked at, so the next visit can mark what is new since. It is never sent anywhere.' },
  { keys: ['bo:workbench'], where: 'This tab', what: 'The files you loaded, your focus and context, the review type, provider and model you chose, the step you are on and the last result.' },
  { keys: ['bo:workbench:view', 'bo:workbench:stash'], where: 'This tab', what: 'Whether an example is open, how the review runs, which provider’s key field is open and the privacy warnings you accepted; and your own work while an example is shown.' },
  { keys: ['bo:handoff'], where: 'This tab', what: 'A draft or files a free tool, a template page or the guide passes to the workbench. The workbench removes it when it reads it.' },
  { keys: ['bo:openrouter:kept'], where: 'This tab', what: 'Your OpenRouter key, only when you tick “Keep the key for this tab session” as you connect OpenRouter.' },
  { keys: ['bo:openrouter:pkce'], where: 'This tab', what: 'The one-time code of an OpenRouter connection while it completes.' },
  { keys: ['bo:gauntlet:run'], where: 'This tab', what: 'The answers of the Gauntlet stages that have finished, so a run picks up where it stopped. No key and no source file.' },
  { keys: ['bo:panel:seats', 'bo:panel:run'], where: 'This tab', what: 'The providers and models of your Panel seats, and the reviews the Panel has finished. No key and no source file.' },
];

const storageTable = stackTable({
  label: 'What your browser keeps',
  columns: [{ label: 'Name' }, { label: 'Kept in' }, { label: 'What it holds' }],
  rows: BROWSER_STORAGE.map((entry) => [code(...entry.keys), entry.where, entry.what]),
  dense: true,
});

const cookies = html`
<p>Two necessary cookies: a session cookie (up to 30 days) and a five-minute sign-in cookie.</p>
<ul>
<li>${inline('`__Host-bounty-session` keeps you signed in. It lasts up to 30 days.')}</li>
<li>${inline('`__Host-bounty-challenge` ties a passkey prompt to the request that started it. It lasts five minutes.')}</li>
</ul>
<p>${inline('Both are `HttpOnly`, `Secure` and `SameSite=Lax`.')}</p>
<p>The site’s scripts keep the following in your browser. None of it is a cookie, and our server never reads it. “This tab” is the tab’s session storage: closing the tab removes it. “This browser” is local storage, or the history database, and stays until you clear it.</p>
${storageTable}
<p>History is optional and is saved only in this browser. It never includes source files, API keys or GitHub tokens, it is never sent to our server, and one button clears it. A GitHub token you type for an import is held in the tab’s memory and is not stored.</p>`;

const usage = html`
<p>For each hosted review we store the account identifier, the status (running, completed or failed), the review profile, the channel (web or MCP) and the timestamps. These rows enforce the daily allowance and the concurrency limit. They are deleted after seven days.</p>
<p>Abuse limits use a keyed hash of your IP address that expires within a day. Expired sessions, sign-in challenges and rate-limit rows are deleted daily.</p>
<p>The Worker keeps no invocation logs. When a request fails, its own log line holds the request path and an error name, and for a failed billing call Stripe’s error type and code. No log line holds an IP address, a request body, file contents, an API key or a Stripe payload.</p>
<p>Cloudflare, which hosts the site, processes each request’s IP address to deliver it.</p>`;

const counters = html`
<p>Page views and named actions are counted in aggregate. We do the counting ourselves and keep one number per day for each of these:</p>
<ul>
<li>pages seen: each page reports once that it has loaded and is on screen, unless the browser says automation is driving it</li>
<li>page views per path, and each day’s total of the views a browser asked for as a page, which the request’s own headers say</li>
<li>the referring site, from a fixed list: search engines, X, GitHub, Hacker News, Reddit, the bounty platforms, the MCP and skills directories glama.ai, mcpnav.net, mcpservers.org, mcpmarket.com, skillsmp.com and skillsdirectory.com, the Disclosed newsletter, and the assistants ChatGPT, Perplexity, Claude, Copilot and Gemini. Google Search, Google Search Console and Google’s other sites each count apart. Any other site counts as “other”</li>
<li>sign-ups and sign-ins</li>
<li>completed reviews per profile, failed reviews per kind of failure, and answers withheld per profile</li>
<li>daily-limit hits, audit requests sent and subscriptions activated</li>
<li>named actions a page reports from a fixed list: an example loaded, a prompt exported, a reply pasted, a packet saved, a repository imported, the sign-in opened, a gauntlet or a panel started and finished, a free tool run, a template copied, an MCP command copied, a template draft passed to the review, a Create a free account button pressed, the bounty board searched or filtered</li>
<li>on the MCP endpoint: sessions opened, tool calls per tool, and calls turned away at the limit. A session is counted under the kind of agent that opened it, from a fixed list: Claude, Codex, Cursor, or “other”. A registry or a monitor is counted apart</li>
</ul>
<p>A page reports an action by its name and sends nothing with it, and it reports that it was seen the same way. On a free tool, a template page and the MCP page that counter is the only request your action causes: what you paste or drop there never leaves the browser.</p>
<p>Our release checks and our account audit name themselves in each request. Their page views, named actions, MCP sessions and tool calls, sign-ups and sign-ins are not counted.</p>
<p>A counter holds a date, a name and a total. It holds no account identifier, no IP address and no cookie value. Counters older than 400 days are deleted.</p>`;

const thirdParties = html`
<p>Cloudflare, which hosts the site, processes each request’s IP address and other request metadata to deliver it, under its own policies.</p>
<p>${inline('A GitHub import goes from your browser straight to `api.github.com`, with the link you chose and your read-only token if you supply one. Without a token the files themselves are read from `raw.githubusercontent.com`, GitHub’s file host, which is sent nothing but the file’s address. The token is held in tab memory. The imported files reach our server only when you run a hosted review.')}</p>
<p>${inline('Connecting OpenRouter happens between your browser and `openrouter.ai`.')}</p>
<p>${inline('When you press “Check current free models”, your browser requests the public model catalog from `openrouter.ai`. That request contains no files, API key or cookies. OpenRouter receives ordinary network metadata, including your IP address, under its own policies. The fetched list stays in this page’s memory; only the model you select is kept with the existing workbench settings.')}</p>
<p>${inline('The MCP server handles the file contents your agent passes to a tool. `list_profiles`, `prepare_review` and `build_packet` keep none of it. `run_review` is a hosted review and is recorded like one. Your agent’s own model provider receives tool results under its own terms.')}</p>
<p>Connection tokens are shown once and stored as hashes. They expire after 90 days and you can revoke one in the account panel. Recovering an account, or signing out everywhere, revokes all of them.</p>`;

const affiliateLinks = html`
<p>Novita signup links marked “affiliate link” are optional outbound links. If you follow one, Novita receives the referral and campaign parameters in that link, along with ordinary network metadata such as your IP address and browser information. Novita may use cookies or other provider-side tracking to attribute a signup or purchase under its own policies.</p>
<p>We may earn a commission if you sign up and pay for Novita through that link. Commission does not decide our defaults. You can use the direct API-key management link for an existing account without following the affiliate link.</p>
<p>These links add no tracking scripts, pixels or affiliate cookies to Bounty Operator. We do not put your files, prompts, API keys or Bounty Operator account identifier in affiliate URLs. Referral parameters are used for voluntary website navigation only, never in model inference requests. A hosted Novita review follows the <a href="#files">same file and API-key path</a> as other providers; Novita processes that content under its own terms.</p>`;

const payments = html`
<p>If you paid us, Stripe holds the email, card and billing details you gave it. Full card details never reached our application. We send Stripe your account identifier.</p>
<p>Our database keeps the Stripe customer and subscription IDs, the subscription status, the paid-until time, your receipt email, and webhook event IDs for 30 days. Stripe keeps its own financial records.</p>`;

const modelApi = html`<p>The Model API is closed and takes no requests. Prompts, tool arguments and model responses were never written to our database or logs.</p>
<p>We still store hashes of API keys, their visible prefixes and labels, expiry and revocation times, spending limits and aggregate spending. For each request made while it ran we stored the model, key, time, status, token counts and charge. Request metadata is deleted after 30 days.</p>
<p>We keep the credit ledger, including paid-month grants and reversals, and the Stripe checkout and payment references, for accounting and disputes. Deleting an account removes its link from those records, but does not erase the financial records.</p>
<p>If you turned on automatic top-ups, Stripe saved your payment method. We keep its Stripe reference, your settings, the time and version of your consent, and the payment attempts and outcomes. Full card details stay with Stripe; we retain the method type and masked details so you can identify it. Write to ${supportLink()} to have the saved method removed.</p>`;

const auditRequests = html`<p>When you submit the audit scope request form (<code>POST /api/audit-request</code>), we store the fields you enter (your name or handle, reply channel and contact address, organization, engagement type, repository or scope summary, codebase size, timeline, budget range, NDA preference and scope details) together with a reference identifier, timestamp, delivery status and a keyed hash of your IP address in our database. We never store your raw IP address.</p>
<p>Audit scope requests are deleted automatically after 180 days by the daily cleanup job. When email delivery is enabled, the Worker forwards the brief to the operator inbox through Cloudflare Email Routing. If email forwarding fails, the error log records only the route path, reference identifier and error class, never requester contact details or scope text. Submitted briefs also increment a daily aggregate counter with no personal details.</p>`;

const deletion = html`
<p>Download your account data or delete your account from the account panel. Cancel an active subscription first. If you still hold Model API credit or a payment is pending, write to support: the account can be deleted once that is settled.</p>
<p>Deleting removes the account, its passkeys, sessions, connection tokens, API keys, request metadata and subscription references from our database. Prepaid financial records remain with the account link removed. It cannot be undone.</p>
<p>Questions: ${supportLink()}.</p>`;

const changes = html`<p>We update this page when what we process changes. The date at the top is the current version. The <a href="/security">security page</a> shows how the stored data is protected.</p>`;

const body = docPage({
  head: {
    crumbs: [{ label: 'Bounty Operator', href: '/' }, { label: 'Privacy' }],
    title: 'Privacy policy',
    lede: 'Built by Tradi3. Operated by Vaytric, which is responsible for the data described here. This page covers the hosted site at bountyoperator.com. The open-source command-line kit runs on your own machine.',
    meta: html`Last updated ${time(PRIVACY_UPDATED)}`,
  },
  before: glance,
  sections: [
    { id: 'files', title: 'Your files and your API key', label: 'Files and API key', body: files },
    { id: 'account', title: 'Account records', body: account },
    { id: 'cookies', title: 'Cookies and browser storage', body: cookies },
    { id: 'usage', title: 'Usage records and abuse limits', label: 'Usage and abuse limits', body: usage },
    { id: 'counters', title: 'Page and funnel counters', body: counters },
    { id: 'third-parties', title: 'Cloudflare, GitHub, OpenRouter and MCP', label: 'Other services', body: thirdParties },
    { id: 'affiliate-links', title: 'Optional affiliate links', body: affiliateLinks },
    { id: 'payments', title: 'Payments', body: payments },
    { id: 'model-api', title: 'The closed Model API', body: modelApi },
    { id: 'audit-requests', title: 'Audit scope requests', body: auditRequests },
    { id: 'deletion', title: 'Export and deletion', body: deletion },
    { id: 'changes', title: 'Changes', body: changes },
  ],
});

export default {
  path: PATH,
  title: 'Privacy policy | Bounty Operator',
  description:
    'What Bounty Operator stores and never stores, the two cookies, what your browser keeps, what Stripe sees, and how to export or delete your account.',
  styles: DOCS_STYLES,
  jsonld: [breadcrumbsLd([{ name: 'Privacy', path: PATH }])],
  lastmod: PRIVACY_UPDATED,
  body,
};
