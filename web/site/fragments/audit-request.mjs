// The audit request form. It posts to /api/audit-request through
// public/intake/audit-request.mjs, which also builds the copied text and the
// email fallback. /contact prints it.
//
// Only four things are required: what you need, what to look at, a name and a
// way to reply. Team, dates and budget sit in a closed part that the script
// opens when one of them is prefilled or has an error.

import { checkbox, cx, disclosure, html, icon, input, select, textarea } from '../components.mjs';
import { OFFERS } from '../offers.mjs';

export const AUDIT_REQUEST_SCRIPTS = Object.freeze(['/intake/audit-request.mjs']);

const DEFAULT_TYPE = 'smart-contract-audit';

const TYPES = Object.freeze([
  ...OFFERS.map((offer) => ({ value: offer.type, label: offer.name, price: offer.range })),
  { value: 'other', label: 'Something else', price: 'Priced after a first look' },
]);

const CHANNELS = Object.freeze([
  { value: 'email', label: 'Email' },
  { value: 'telegram', label: 'Telegram' },
  { value: 'x', label: 'X' },
  { value: 'signal', label: 'Signal' },
  { value: 'other', label: 'Something else' },
]);

const TIMELINES = Object.freeze([
  { value: '', label: 'No date yet' },
  ...['This week', 'In 2 to 4 weeks', 'In 1 to 2 months', 'Every month'].map((label) => ({ value: label, label })),
]);

const BUDGETS = Object.freeze([
  { value: '', label: 'Not sure yet' },
  ...[...OFFERS.map((offer) => offer.range), 'More than $36,000'].map((label) => ({ value: label, label })),
]);

const errorSlot = (key) => html`<p class="field-error" id="scope-${key}-error" data-field-error="${key}" role="alert" hidden></p>`;

/** One labelled control; `key` is the field's name in the request. */
function labelled({ key, label, control, optional = false }) {
  const id = `scope-${key}`;
  return html`<div class="field">
  <label class="label" for="${id}">${label}${optional && html`<span class="label__hint">Optional</span>`}</label>
  ${control({ id, name: key }, { 'aria-describedby': `${id}-error` })}
  ${errorSlot(key)}
</div>`;
}

const type = ({ value, label, price }) => html`<label class="choice"><input class="choice__mark" type="radio" name="engagementType" value="${value}"${value === DEFAULT_TYPE ? ' checked' : ''}><span class="choice__name">${label}</span><span class="choice__price">${price}</span></label>`;

/**
 * The form as a page section, with whatever stands beside it.
 *
 * Options:
 *   heading  the section's heading
 *   id       the section's anchor
 *   aside    what to print next to the form (after it on a phone)
 */
export function auditRequestForm({ heading = 'Your request', id = 'audit-request', aside } = {}) {
  const headingId = `${id}-heading`;
  return html`<section class="section" id="${id}" aria-labelledby="${headingId}">
  <div class="${cx('wrap', 'request')}">
    <form class="request__form" id="audit-scope-form" action="/api/audit-request" method="post" novalidate>
      <h2 id="${headingId}">${heading}</h2>

      <fieldset class="choices">
        <legend class="label">What do you need?</legend>
        <div class="choices__list">${TYPES.map(type)}</div>
        ${errorSlot('engagementType')}
      </fieldset>

      ${labelled({
        key: 'details',
        label: 'What should Tradi3 look at?',
        control: (ids, more) => textarea({ ...ids, rows: 5, placeholder: 'What the code does, what changed, and what worries you most', attrs: { required: true, minlength: 20, maxlength: 6000, ...more } }),
      })}

      <div class="request__pair">
        ${labelled({
          key: 'repoOrScope',
          label: 'Repository',
          optional: true,
          control: (ids, more) => input({ ...ids, placeholder: 'A link, or “private”', attrs: { maxlength: 500, autocomplete: 'off', ...more } }),
        })}
        ${labelled({
          key: 'codebaseSize',
          label: 'Size and language',
          optional: true,
          control: (ids, more) => input({ ...ids, placeholder: '2,500 lines of Solidity', attrs: { maxlength: 120, autocomplete: 'off', ...more } }),
        })}
      </div>

      <div class="request__trio">
        ${labelled({
          key: 'name',
          label: 'Name or handle',
          control: (ids, more) => input({ ...ids, attrs: { required: true, maxlength: 120, autocomplete: 'name', ...more } }),
        })}
        ${labelled({
          key: 'contactChannel',
          label: 'Reply by',
          control: (ids, more) => select({ ...ids, options: CHANNELS, value: 'email', attrs: more }),
        })}
        ${labelled({
          key: 'contact',
          label: 'Address or handle',
          control: (ids, more) => input({ ...ids, type: 'text', placeholder: 'you@protocol.xyz', attrs: { required: true, maxlength: 254, autocomplete: 'email', ...more } }),
        })}
      </div>

      ${disclosure({
        summary: 'Team, dates and budget',
        hint: 'Optional',
        className: 'request__more',
        body: html`<div class="request__trio">
        ${labelled({
          key: 'organization',
          label: 'Team or project',
          control: (ids, more) => input({ ...ids, attrs: { maxlength: 120, autocomplete: 'organization', ...more } }),
        })}
        ${labelled({
          key: 'timeline',
          label: 'When',
          control: (ids, more) => select({ ...ids, options: TIMELINES, value: '', attrs: more }),
        })}
        ${labelled({
          key: 'budgetRange',
          label: 'Budget',
          control: (ids, more) => select({ ...ids, options: BUDGETS, value: '', attrs: more }),
        })}
      </div>`,
      })}

      ${checkbox({ id: 'scope-ndaRequested', name: 'ndaRequested', label: 'Sign a mutual NDA before I share any code' })}

      <div class="scope-hp" aria-hidden="true">
        <label for="scope-website">Leave this field empty</label>
        <input id="scope-website" name="website" type="text" tabindex="-1" autocomplete="off" value="">
      </div>

      <div class="request__send">
        <div class="cluster">
          <button class="btn btn--primary btn--lg" type="submit" id="scope-submit"><span class="btn__label" data-scope-submit-label>Send request</span></button>
          <button class="btn btn--quiet btn--lg" type="button" data-scope-copy>${icon('copy')}<span class="btn__label" data-scope-copy-label>Copy as Markdown</span></button>
        </div>
        <p class="fine">Requests are deleted after 180 days. <a class="link" href="/privacy">How your data is handled</a></p>
      </div>

      <div class="notice notice--info" id="scope-status" role="status" aria-live="polite" tabindex="-1" hidden></div>
      <noscript><div class="notice notice--info"><div class="notice__content"><p class="notice__title">This form needs JavaScript</p><div class="notice__body"><p>Write to <a class="link" href="mailto:audits@bountyoperator.com">audits@bountyoperator.com</a> instead. Say what the code does, where it is and when you plan to launch.</p></div></div></div></noscript>
    </form>
    ${aside && html`<div class="request__aside">${aside}</div>`}
  </div>
</section>`;
}
