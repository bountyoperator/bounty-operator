/**
 * Billing in the browser, for accounts that already subscribe to Operator: what
 * the plan includes, the way to Stripe's customer portal, and the message for
 * each billing answer. Operator takes no new subscribers, so nothing here
 * starts a subscription.
 *
 * Imports ./api.mjs and ./ui.mjs. Nothing here opens a dialog: account.mjs
 * decides who is signed in and portal.mjs shows the Billing tab.
 *
 * Exports
 *   Plan
 *     PLAN_ROWS                        Free against Operator, row by row
 *     subscriptionPriceLine(value)     -> 'US$10 a month', from the customer's own subscription
 *     planLabel(account?)              -> 'Signed out' | 'Free' | 'Operator' | 'Past due'
 *     planChip(account?)               -> <span class="chip …">
 *     planTable()                      -> <table> of PLAN_ROWS
 *   Stripe
 *     goToBillingPortal()              -> Promise<void>   saves the workbench, then leaves for the customer portal
 *   Messages
 *     billingMessage(error)            -> { tone, title, body, action }
 *
 * Billing answers (web/src/billing.ts) and what the user is offered
 *   billing_exists        the account already has a subscription  -> Manage subscription
 *   billing_none          nothing to manage                       -> a sentence
 *   billing_unavailable   Stripe did not answer                   -> try again
 *   rate_limited          too many billing calls                  -> wait
 */

import { ApiError, currentAccount, planOf, request } from './api.mjs';
import { el, formatCountdown, icon } from './ui.mjs';

/** In the order a subscriber reads it. `free` and `operator` are the cell texts. */
export const PLAN_ROWS = Object.freeze([
  { feature: 'Reviews on your API key', free: '1 a day (resets 00:00 UTC)', operator: 'Unlimited' },
  { feature: 'Gauntlet', detail: 'Eight stages, from scope to a verdict dossier.', free: 'Example', operator: 'Included' },
  { feature: 'Panel review', detail: 'Two to four models in parallel, then a cross-examination.', free: 'Example', operator: 'Included' },
  { feature: 'Reviews at once', free: '1', operator: '4' },
  { feature: 'All 11 review types', free: 'Included', operator: 'Included' },
  { feature: 'Copy-paste reviews in your chat app, free tools, repo import', free: 'Included', operator: 'Included' },
]);

const PORTAL_PATH = '/api/billing/portal';

// ---------------------------------------------------------------------------
// Plan
// ---------------------------------------------------------------------------

const PLAN_LABELS = { anon: 'Signed out', free: 'Free', operator: 'Operator', past_due: 'Past due' };

/** The customer's actual Stripe interval; never substitute the current offer. */
export function subscriptionPriceLine(subscription) {
  if (!subscription || subscription.currency !== 'usd' || !Number.isFinite(subscription.usd) || subscription.usd <= 0 || !['week', 'month'].includes(subscription.interval)) return '';
  return `US$${subscription.usd} a ${subscription.interval}`;
}

/**
 * @param {import('./api.mjs').Account} [value]
 * @returns {string}
 */
export function planLabel(value = currentAccount()) {
  return PLAN_LABELS[planOf(value)];
}

/**
 * The plan as a chip: grey for Free, blue for Operator, red for a failed payment.
 *
 * @param {import('./api.mjs').Account} [value]
 * @returns {HTMLElement}
 */
export function planChip(value = currentAccount()) {
  const plan = planOf(value);
  if (plan === 'past_due') return el('span', { class: 'chip', dataset: { tone: 'danger', plan }, text: PLAN_LABELS.past_due });
  return el('span', { class: 'chip status', dataset: { status: plan === 'operator' ? 'operator' : 'free', plan }, text: PLAN_LABELS[plan] });
}

function planCell(text, plan) {
  const included = text === 'Included';
  return el(
    'td',
    { dataset: { plan, label: plan === 'free' ? 'Free' : 'Operator' } },
    included ? [icon('check'), el('span', { class: 'visually-hidden', text: 'Included' })] : text,
  );
}

/**
 * Free against Operator as a table.
 *
 * @returns {HTMLElement}
 */
export function planTable() {
  const head = el('tr', null, el('th', { scope: 'col', text: 'What you get' }), el('th', { scope: 'col', text: 'Free' }), el('th', { scope: 'col' }, 'Operator'));
  const rows = PLAN_ROWS.map((row) =>
    el(
      'tr',
      null,
      el('th', { scope: 'row' }, el('span', { class: 'plan-table__feature', text: row.feature }), row.detail ? el('span', { class: 'plan-table__detail', text: row.detail }) : null),
      planCell(row.free, 'free'),
      planCell(row.operator, 'operator'),
    ),
  );
  return el(
    'table',
    { class: 'plan-table' },
    el('caption', { class: 'visually-hidden', text: 'Free and Operator compared' }),
    el('thead', null, head),
    el('tbody', null, rows),
  );
}

// ---------------------------------------------------------------------------
// Leaving for Stripe
// ---------------------------------------------------------------------------

function report(error) {
  if (typeof globalThis.reportError === 'function') globalThis.reportError(error);
  else console.error(error);
}

/** Stores the workbench for this tab, so the files and the form are there on the way back. */
async function persistWork() {
  // Only a page that shows the workbench holds its state. Anywhere else the
  // store is empty and saving it would overwrite what the tab has stored.
  if (typeof document === 'undefined' || !document.getElementById('workspace')) return;
  try {
    const state = await import('./state.mjs');
    state.saveWorkbench();
  } catch (error) {
    report(error);
  }
}

function stripeUrl(value) {
  let url = null;
  try {
    url = new URL(String(value));
  } catch {
    url = null;
  }
  if (!url || url.protocol !== 'https:') {
    throw new ApiError('Stripe did not return a page to open. Try again.', { code: 'bad_response' });
  }
  return url.href;
}

/**
 * Opens the Stripe customer portal: card, invoices, cancel. The caller makes
 * sure the user is signed in. Throws an ApiError the Billing tab can show; see
 * billingMessage().
 *
 * @returns {Promise<void>}
 */
export async function goToBillingPortal() {
  const answer = await request(PORTAL_PATH, { body: {} });
  const url = stripeUrl(answer?.url);
  await persistWork();
  globalThis.location.assign(url);
}

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

function waitText(error) {
  const seconds = Number(error?.data?.retryAfter);
  return Number.isFinite(seconds) && seconds > 0 ? `Try again in ${formatCountdown(seconds * 1000)}.` : 'Try again in a minute.';
}

/**
 * What to tell the user about a billing error, and the one action to offer.
 *
 * @param {ApiError} error
 * @returns {{ tone: 'info' | 'warn' | 'error', title: string, body: string, action: 'manage' | 'signin' | null }}
 */
export function billingMessage(error) {
  const text = error instanceof Error && error.message ? error.message : 'Billing did not answer. Try again in a minute.';
  switch (error?.code) {
    case 'billing_exists':
      return {
        tone: 'info',
        title: 'This account already has a subscription.',
        body: 'Card, invoices and cancellation are in Stripe.',
        action: 'manage',
      };
    case 'billing_none':
      return { tone: 'info', title: 'This account has no subscription.', body: 'Operator takes no new subscribers. The free plan works as usual.', action: null };
    case 'billing_unavailable':
      return { tone: 'warn', title: text, body: '', action: null };
    case 'rate_limited':
      return { tone: 'warn', title: 'Too many billing requests from this account.', body: waitText(error), action: null };
    case 'signin':
      return { tone: 'info', title: 'Sign in to continue.', body: '', action: 'signin' };
    default:
      return { tone: 'error', title: text, body: '', action: null };
  }
}
