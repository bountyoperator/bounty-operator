// The audit request form on /contact (#audit-scope-form): checks it, posts it to
// /api/audit-request, and offers the text to copy or email when that fails.
//
// It builds every element with createElement and textContent, sets no inline
// styles and stores nothing in the browser. The checks and the text builders
// are exported for the tests.

export const FALLBACK_EMAIL = 'audits@bountyoperator.com';

export const ENGAGEMENT_LABELS = Object.freeze({
  'smart-contract-audit': 'Full protocol audit',
  'rust-chain-audit': 'Chain or Rust audit',
  'pr-diff-review': 'PR and diff sprint',
  'security-retainer': 'Monthly retainer',
  'offchain-infra-audit': 'Wallet, web or API audit',
  'bounty-readiness': 'Pre-contest audit',
  other: 'Something else',
});

export const CHANNEL_LABELS = Object.freeze({
  email: 'Email',
  telegram: 'Telegram',
  x: 'X',
  signal: 'Signal',
  other: 'Something else',
});

const CHANNEL_PLACEHOLDERS = Object.freeze({
  email: 'you@protocol.xyz',
  telegram: '@handle',
  x: '@handle',
  signal: 'Username or number',
  other: 'Where, and your handle there',
});

const ADDRESS = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;

function cleanSingleLine(value) {
  return String(value ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[\x00-\x1f\x7f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanMultiline(value) {
  return String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
    .trim();
}

/**
 * Check and tidy the request before it is sent. The limits are the server's, in
 * web/src/audit-request.ts.
 */
export function validateScopePayload(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const errors = [];

  const name = cleanSingleLine(input.name);
  if (name.length < 2) errors.push({ field: 'name', message: 'Enter a name or handle, at least 2 characters.' });
  else if (name.length > 120) errors.push({ field: 'name', message: 'Keep the name under 120 characters.' });

  const contactChannel = cleanSingleLine(input.contactChannel || 'email').toLowerCase();
  if (!Object.hasOwn(CHANNEL_LABELS, contactChannel)) {
    errors.push({ field: 'contactChannel', message: 'Choose how to reply to you.' });
  }

  const contact = cleanSingleLine(input.contact);
  if (contact.length < 3) {
    errors.push({ field: 'contact', message: 'Enter an address or handle for the reply.' });
  } else if (contact.length > 254) {
    errors.push({ field: 'contact', message: 'Keep this under 254 characters.' });
  } else if (contactChannel === 'email' && !ADDRESS.test(contact)) {
    errors.push({ field: 'contact', message: 'Enter an email address, like you@protocol.xyz.' });
  }

  const organization = cleanSingleLine(input.organization);
  if (organization.length > 120) {
    errors.push({ field: 'organization', message: 'Keep the team name under 120 characters.' });
  }

  const engagementType = cleanSingleLine(input.engagementType);
  if (!Object.hasOwn(ENGAGEMENT_LABELS, engagementType)) {
    errors.push({ field: 'engagementType', message: 'Choose what you need.' });
  }

  const repoOrScope = cleanSingleLine(input.repoOrScope);
  if (repoOrScope.length > 500) {
    errors.push({ field: 'repoOrScope', message: 'Keep this under 500 characters.' });
  } else if (/^https?:\/\//i.test(repoOrScope)) {
    try {
      const parsed = new URL(repoOrScope);
      if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || !parsed.hostname) {
        errors.push({ field: 'repoOrScope', message: 'This is not a complete link. Check it, or describe the code in words.' });
      }
    } catch {
      errors.push({ field: 'repoOrScope', message: 'This is not a complete link. Check it, or describe the code in words.' });
    }
  }

  const codebaseSize = cleanSingleLine(input.codebaseSize);
  if (codebaseSize.length > 120) {
    errors.push({ field: 'codebaseSize', message: 'Keep this under 120 characters.' });
  }

  const timeline = cleanSingleLine(input.timeline);
  if (timeline.length > 120) {
    errors.push({ field: 'timeline', message: 'Keep the date under 120 characters.' });
  }

  const budgetRange = cleanSingleLine(input.budgetRange);
  if (budgetRange.length > 80) {
    errors.push({ field: 'budgetRange', message: 'Keep the budget under 80 characters.' });
  }

  const details = cleanMultiline(input.details);
  if (details.length < 20) {
    errors.push({ field: 'details', message: 'Say what to look at, in at least 20 characters.' });
  } else if (details.length > 6000) {
    errors.push({ field: 'details', message: 'Keep this under 6,000 characters. The rest can go in an email.' });
  }

  const ndaRequested = Boolean(input.ndaRequested);

  const data = {
    name,
    contactChannel,
    contact,
    organization,
    engagementType,
    repoOrScope,
    codebaseSize,
    timeline,
    budgetRange,
    details,
    ndaRequested,
  };

  if (errors.length > 0) return { ok: false, errors, data };
  return { ok: true, errors: [], data };
}

/** The request as Markdown, to copy or to email. */
export function formatScopeBrief(raw, referenceId = '') {
  const input = raw && typeof raw === 'object' ? raw : {};
  const engagementKey = cleanSingleLine(input.engagementType);
  const engagement = Object.hasOwn(ENGAGEMENT_LABELS, engagementKey) ? ENGAGEMENT_LABELS[engagementKey] : engagementKey || 'Not given';
  const channelKey = cleanSingleLine(input.contactChannel || 'email').toLowerCase();
  const channel = Object.hasOwn(CHANNEL_LABELS, channelKey) ? CHANNEL_LABELS[channelKey] : channelKey || 'Email';

  const lines = ['# Audit request', ''];
  if (referenceId) lines.push(`- Reference: ${cleanSingleLine(referenceId)}`);
  lines.push(
    `- Needed: ${engagement}`,
    `- Repository: ${cleanSingleLine(input.repoOrScope) || 'Not given'}`,
    `- Size and language: ${cleanSingleLine(input.codebaseSize) || 'Not given'}`,
    `- From: ${cleanSingleLine(input.name) || 'Not given'}`,
    `- Team or project: ${cleanSingleLine(input.organization) || 'Not given'}`,
    `- Reply (${channel}): ${cleanSingleLine(input.contact) || 'Not given'}`,
    `- When: ${cleanSingleLine(input.timeline) || 'Not given'}`,
    `- Budget: ${cleanSingleLine(input.budgetRange) || 'Not given'}`,
    `- Mutual NDA first: ${input.ndaRequested ? 'Yes' : 'No'}`,
    '',
    '## What to look at',
    '',
    cleanMultiline(input.details) || 'Not given.',
  );
  return lines.join('\n');
}

/** An email to the firm with the request already in it. */
export function mailtoHref(raw, referenceId = '') {
  const input = raw && typeof raw === 'object' ? raw : {};
  const engagementKey = cleanSingleLine(input.engagementType);
  const engagement = Object.hasOwn(ENGAGEMENT_LABELS, engagementKey) ? ENGAGEMENT_LABELS[engagementKey] : 'Security audit';
  const target = cleanSingleLine(input.organization) || cleanSingleLine(input.name) || 'new request';
  const subjectPrefix = referenceId ? `[${cleanSingleLine(referenceId)}] ` : '';
  const subject = `${subjectPrefix}${engagement}, ${target}`.slice(0, 140);

  let body = formatScopeBrief(input, referenceId);
  if (body.length > 1800) {
    body = `${body.slice(0, 1740)}\n\n[Shortened to fit an email link. Paste the copied text for the rest.]`;
  }
  return `mailto:${FALLBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

async function copyText(doc, text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to selection copy below.
    }
  }
  if (!doc || !doc.body) return false;
  const scratch = doc.createElement('textarea');
  scratch.value = text;
  scratch.setAttribute('readonly', '');
  scratch.className = 'scope-hp';
  doc.body.append(scratch);
  scratch.select();
  let ok = false;
  try {
    ok = typeof doc.execCommand === 'function' ? doc.execCommand('copy') : false;
  } catch {
    ok = false;
  }
  scratch.remove();
  return ok;
}

function el(doc, tag, className, text) {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function readForm(form) {
  const checkedType = form.querySelector('input[name="engagementType"]:checked');
  return {
    engagementType: checkedType ? checkedType.value : '',
    name: form.elements.namedItem('name')?.value ?? '',
    organization: form.elements.namedItem('organization')?.value ?? '',
    contactChannel: form.elements.namedItem('contactChannel')?.value ?? 'email',
    contact: form.elements.namedItem('contact')?.value ?? '',
    timeline: form.elements.namedItem('timeline')?.value ?? '',
    codebaseSize: form.elements.namedItem('codebaseSize')?.value ?? '',
    repoOrScope: form.elements.namedItem('repoOrScope')?.value ?? '',
    budgetRange: form.elements.namedItem('budgetRange')?.value ?? '',
    ndaRequested: Boolean(form.elements.namedItem('ndaRequested')?.checked),
    details: form.elements.namedItem('details')?.value ?? '',
    website: form.elements.namedItem('website')?.value ?? '',
  };
}

function controlForField(form, fieldName) {
  if (fieldName === 'engagementType') {
    return form.querySelector('input[name="engagementType"]');
  }
  return form.querySelector(`#scope-${fieldName}`);
}

function clearFieldError(form, fieldName) {
  const control = controlForField(form, fieldName);
  if (control) control.removeAttribute('aria-invalid');
  const slot = form.querySelector(`[data-field-error="${fieldName}"]`);
  if (slot) {
    slot.textContent = '';
    slot.hidden = true;
  }
}

function clearAllErrors(form) {
  for (const node of form.querySelectorAll('[aria-invalid]')) {
    node.removeAttribute('aria-invalid');
  }
  for (const slot of form.querySelectorAll('[data-field-error]')) {
    slot.textContent = '';
    slot.hidden = true;
  }
}

/** Open the closed part a control sits in, so a reader can see it. */
function openAround(control) {
  control.closest('details')?.setAttribute('open', '');
}

function setFieldError(form, fieldName, message) {
  const control = controlForField(form, fieldName);
  if (control) {
    control.setAttribute('aria-invalid', 'true');
    openAround(control);
  }
  const slot = form.querySelector(`[data-field-error="${fieldName}"]`);
  if (slot) {
    slot.textContent = message;
    slot.hidden = false;
  }
  return control;
}

function renderStatus(doc, statusBox, { tone, title, paragraphs = [], actions = [], briefPreview = '' }) {
  const iconMap = { info: 'info', success: 'ok', warn: 'warn', error: 'error' };
  const toneKey = Object.hasOwn(iconMap, tone) ? tone : 'info';

  statusBox.className = `notice notice--${toneKey}`;
  statusBox.setAttribute('role', toneKey === 'error' || toneKey === 'warn' ? 'alert' : 'status');
  statusBox.textContent = '';

  const glyph = el(doc, 'span', `icon icon--${iconMap[toneKey]}`);
  glyph.setAttribute('aria-hidden', 'true');

  const content = el(doc, 'div', 'notice__content');
  if (title) content.append(el(doc, 'p', 'notice__title', title));

  const body = el(doc, 'div', 'notice__body');
  for (const text of paragraphs) {
    body.append(el(doc, 'p', '', text));
  }

  if (actions.length > 0) {
    const cluster = el(doc, 'div', 'cluster');
    for (const action of actions) cluster.append(action);
    body.append(cluster);
  }

  if (briefPreview) {
    const pre = el(doc, 'pre', 'code__pre');
    pre.setAttribute('tabindex', '0');
    pre.append(el(doc, 'code', '', briefPreview));
    body.append(pre);
  }

  content.append(body);
  statusBox.append(glyph, content);
  statusBox.hidden = false;
}

/** What ?budget= can say, and the option of the form it picks. */
export const BUDGET_ALIASES = Object.freeze({
  sprint: '$4,500 to $7,500',
  'pre-contest': '$9,500 to $16,000',
  core: '$18,000 to $36,000',
  'multi-repo': 'More than $36,000',
  retainer: '$6,500 to $10,000 a month',
});

/** What a link to /contact fills in: ?type=, ?stack= and ?budget=. */
export function readScopeQuery(search) {
  if (!search) return { type: '', budget: '', stack: '' };
  const params = new URLSearchParams(search);
  const rawType = cleanSingleLine(params.get('type') || '');
  const type = Object.hasOwn(ENGAGEMENT_LABELS, rawType) ? rawType : '';
  const rawBudget = cleanSingleLine(params.get('budget') || '');
  const budget = (Object.hasOwn(BUDGET_ALIASES, rawBudget) ? BUDGET_ALIASES[rawBudget] : rawBudget).slice(0, 80);
  const stack = cleanSingleLine(params.get('stack') || '').slice(0, 120);
  return { type, budget, stack };
}

export function initAuditRequestForm(doc = globalThis.document, search = globalThis.location?.search ?? '') {
  if (!doc) return null;
  const form = doc.getElementById('audit-scope-form');
  if (!form) return null;

  const prefill = readScopeQuery(search);
  if (prefill.type) {
    const radio = form.querySelector(`input[name="engagementType"][value="${prefill.type}"]`);
    if (radio) radio.checked = true;
  }
  if (prefill.budget) {
    const budgetSelect = doc.getElementById('scope-budgetRange');
    if (budgetSelect && [...budgetSelect.options].some((opt) => opt.value === prefill.budget)) {
      budgetSelect.value = prefill.budget;
      openAround(budgetSelect);
    }
  }
  if (prefill.stack) {
    const stackInput = doc.getElementById('scope-codebaseSize');
    if (stackInput && !stackInput.value) stackInput.value = prefill.stack;
  }

  const statusBox = doc.getElementById('scope-status');
  const submitBtn = doc.getElementById('scope-submit');
  const submitLabel = form.querySelector('[data-scope-submit-label]');
  const copyBtn = form.querySelector('[data-scope-copy]');
  const copyLabel = form.querySelector('[data-scope-copy-label]');
  const channelSelect = doc.getElementById('scope-contactChannel');
  const contactInput = doc.getElementById('scope-contact');

  let startedAt = Date.now();
  let submitting = false;
  let copyTimer = null;

  const syncChannelPlaceholder = () => {
    if (!channelSelect || !contactInput) return;
    const channel = channelSelect.value;
    contactInput.placeholder = CHANNEL_PLACEHOLDERS[channel] ?? CHANNEL_PLACEHOLDERS.other;
    contactInput.setAttribute('autocomplete', channel === 'email' ? 'email' : 'off');
  };
  syncChannelPlaceholder();

  channelSelect?.addEventListener('change', () => {
    syncChannelPlaceholder();
    clearFieldError(form, 'contactChannel');
    clearFieldError(form, 'contact');
  });

  form.addEventListener('input', (event) => {
    const target = event.target;
    if (target && typeof target.name === 'string' && target.name) {
      clearFieldError(form, target.name);
    }
  });

  form.addEventListener('change', (event) => {
    const target = event.target;
    if (target && typeof target.name === 'string' && target.name) {
      clearFieldError(form, target.name);
    }
  });

  copyBtn?.addEventListener('click', async () => {
    const brief = formatScopeBrief(readForm(form));
    const copied = await copyText(doc, brief);
    if (copyLabel) {
      copyLabel.textContent = copied ? 'Copied' : 'Copying is blocked';
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copyLabel.textContent = 'Copy as Markdown';
      }, 2400);
    }
  });

  function makeCopyButton(labelText, brief) {
    const btn = el(doc, 'button', 'btn btn--secondary btn--sm', labelText);
    btn.type = 'button';
    btn.addEventListener('click', async () => {
      const copied = await copyText(doc, brief);
      btn.textContent = copied ? 'Copied' : 'Select the text below to copy it';
    });
    return btn;
  }

  function makeMailtoLink(labelText, payload, referenceId = '') {
    const link = el(doc, 'a', 'btn btn--quiet btn--sm', labelText);
    link.href = mailtoHref(payload, referenceId);
    return link;
  }

  function showFallback(payload, title, message) {
    if (!statusBox) return;
    const brief = formatScopeBrief(payload);
    renderStatus(doc, statusBox, {
      tone: 'error',
      title,
      paragraphs: [
        message,
        `Your request is below. Copy it, or send it to ${FALLBACK_EMAIL}.`,
      ],
      actions: [
        makeMailtoLink('Send it by email', payload),
        makeCopyButton('Copy the text', brief),
      ],
      briefPreview: brief,
    });
    statusBox.focus();
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitting) return;

    clearAllErrors(form);
    const payload = readForm(form);
    const checked = validateScopePayload(payload);
    if (!checked.ok) {
      for (const issue of checked.errors) setFieldError(form, issue.field, issue.message);
      if (statusBox) {
        renderStatus(doc, statusBox, {
          tone: 'error',
          title: checked.errors.length === 1 ? 'One answer needs a change' : `${checked.errors.length} answers need a change`,
          paragraphs: [checked.errors.length === 1 ? 'It is marked in the form.' : 'They are marked in the form.'],
        });
      }
      // The first one as it stands on the page, not in the order of the checks.
      form.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    submitting = true;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.setAttribute('aria-busy', 'true');
    }
    if (submitLabel) submitLabel.textContent = 'Sending';

    try {
      const response = await fetch('/api/audit-request', {
        method: 'POST',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...checked.data,
          website: payload.website,
          startedAt,
        }),
      });

      let body = null;
      try {
        body = await response.json();
      } catch {
        body = null;
      }

      if (response.ok && body && body.ok) {
        const referenceId = typeof body.id === 'string' ? body.id : 'AR-RECEIVED';
        const brief = formatScopeBrief(checked.data, referenceId);
        const deliveryLine =
          body.delivery === 'sent'
            ? `It went straight to Tradi3. You get a reply within 24 hours. Your reference is ${referenceId}.`
            : `It is saved as ${referenceId}. If you are in a hurry, email ${FALLBACK_EMAIL} and give that reference.`;

        const resetBtn = el(doc, 'button', 'btn btn--quiet btn--sm', 'Send another request');
        resetBtn.type = 'button';
        resetBtn.addEventListener('click', () => {
          form.reset();
          syncChannelPlaceholder();
          clearAllErrors(form);
          startedAt = Date.now();
          if (statusBox) {
            statusBox.hidden = true;
            statusBox.textContent = '';
          }
          form.querySelector('input[name="engagementType"]:checked')?.focus();
        });

        if (statusBox) {
          renderStatus(doc, statusBox, {
            tone: 'success',
            title: 'Request received',
            paragraphs: [deliveryLine],
            actions: [
              makeCopyButton('Copy what you sent', brief),
              resetBtn,
            ],
          });
          statusBox.focus();
        }
        return;
      }

      if (response.status === 400 && body?.code === 'validation_error' && typeof body.field === 'string') {
        const control = setFieldError(form, body.field, body.error || 'Check this field.');
        if (statusBox) {
          renderStatus(doc, statusBox, {
            tone: 'error',
            title: 'One answer needs a change',
            paragraphs: ['It is marked in the form.'],
          });
        }
        control?.focus();
        return;
      }

      if (response.status === 400 && body?.code === 'too_fast') {
        if (statusBox) {
          renderStatus(doc, statusBox, {
            tone: 'warn',
            title: 'Send it once more',
            paragraphs: ['That was faster than most people type, so the form asks again. Nothing was lost.'],
          });
          statusBox.focus();
        }
        return;
      }

      const fallbackTitle = response.status === 429 ? 'Too many requests from your network' : 'The form could not send this';
      const fallbackMessage = response.status === 429 ? 'Email works right away.' : 'The server did not accept it. Nothing you typed is lost.';
      showFallback(checked.data, fallbackTitle, fallbackMessage);
    } catch {
      showFallback(
        checked.data,
        'The form could not reach the server',
        'Check your connection. Nothing you typed is lost.',
      );
    } finally {
      submitting = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.removeAttribute('aria-busy');
      }
      if (submitLabel) submitLabel.textContent = 'Send request';
    }
  });

  return { form };
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initAuditRequestForm(document), { once: true });
  } else {
    initAuditRequestForm(document);
  }
}
