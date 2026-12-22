import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import {
  AUDIT_REQUEST_MAX_BYTES,
  AUDIT_REQUESTS_PER_HOUR,
  MIN_DWELL_MS,
  setAuditEmailMessageForTests,
} from '../src/audit-request.ts';
import { SECURITY_HEADERS } from '../src/http.ts';
import worker from '../src/worker.ts';
import { AUDIT_REQUEST_SCRIPTS, auditRequestForm } from '../site/fragments/audit-request.mjs';
import {
  FALLBACK_EMAIL,
  formatScopeBrief,
  mailtoHref,
  validateScopePayload,
} from '../public/intake/audit-request.mjs';
import { SITE_ORIGIN, createContext, createEnv, funnelCounts } from './worker-helpers.mjs';

const VALID_PAYLOAD = Object.freeze({
  name: 'Alice Vance',
  organization: 'Atlas Protocol',
  contactChannel: 'email',
  contact: 'alice@atlas.example',
  engagementType: 'smart-contract-audit',
  repoOrScope: 'https://github.com/atlas-protocol/core',
  codebaseSize: '4,200 nSLOC Solidity, Foundry',
  timeline: 'Within 2 to 4 weeks',
  budgetRange: '$25k to $50k',
  ndaRequested: true,
  details: 'Lending vault upgrade introducing cross-margin liquidation and oracle fallback paths.',
  website: '',
  startedAt: Date.now() - 10_000,
});

function postAudit(body, { origin = SITE_ORIGIN, ip = '203.0.113.10', contentType = 'application/json' } = {}) {
  const headers = { 'CF-Connecting-IP': ip };
  if (origin !== null) headers.Origin = origin;
  if (contentType !== null) headers['Content-Type'] = contentType;
  return new Request(`${SITE_ORIGIN}/api/audit-request`, {
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function captureEmailEnv(overrides = {}) {
  const sent = [];
  class FakeEmailMessage {
    constructor(from, to, raw) {
      this.from = from;
      this.to = to;
      this.raw = raw;
    }
  }
  setAuditEmailMessageForTests(FakeEmailMessage);
  const env = createEnv({
    ALERT_EMAIL_TO: 'owner@bountyoperator.example',
    ALERT_EMAIL: {
      async send(message) {
        sent.push(message);
      },
    },
    ...overrides,
  });
  return { env, sent };
}

test('POST /api/audit-request enforces method, origin, content type, size limit, and security headers', async () => {
  const env = createEnv();
  const ctx = createContext();

  const getRes = await worker.fetch(new Request(`${SITE_ORIGIN}/api/audit-request`, { method: 'GET' }), env, ctx);
  assert.equal(getRes.status, 405);
  assert.equal(getRes.headers.get('Allow'), 'POST');
  assert.equal(getRes.headers.get('Cache-Control'), 'no-store');
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) assert.equal(getRes.headers.get(k), v, k);

  const crossOrigin = await worker.fetch(postAudit(VALID_PAYLOAD, { origin: 'https://evil.example' }), env, ctx);
  assert.equal(crossOrigin.status, 403);
  assert.equal((await crossOrigin.json()).code, 'origin');

  const noOrigin = await worker.fetch(postAudit(VALID_PAYLOAD, { origin: null }), env, ctx);
  assert.equal(noOrigin.status, 403);
  assert.equal((await noOrigin.json()).code, 'origin');

  const badType = await worker.fetch(postAudit(VALID_PAYLOAD, { contentType: 'text/plain' }), env, ctx);
  assert.equal(badType.status, 415);

  const huge = JSON.stringify({ ...VALID_PAYLOAD, details: 'x'.repeat(AUDIT_REQUEST_MAX_BYTES + 200) });
  const tooLarge = await worker.fetch(postAudit(huge), env, ctx);
  assert.equal(tooLarge.status, 413);
  assert.equal((await tooLarge.json()).code, 'too_large');
});

test('honeypot returns silent 201 with zero database writes, zero emails, and zero rate-limit hits', async (t) => {
  const { env, sent } = captureEmailEnv();
  t.after(() => setAuditEmailMessageForTests(null));
  const ctx = createContext();

  const response = await worker.fetch(
    postAudit({ ...VALID_PAYLOAD, website: 'https://spam.example' }),
    env,
    ctx,
  );
  await ctx.settled();

  assert.equal(response.status, 201);
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.id, 'AR-RECEIVED');
  assert.equal(body.delivery, 'stored');

  assert.equal(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM audit_requests').get().n, 0);
  assert.equal(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM rate_limits').get().n, 0);
  assert.equal(sent.length, 0);
  assert.deepEqual(funnelCounts(env.DB), {});
});

test('dwell-time gate rejects instant, future-skewed, or non-numeric startedAt values', async () => {
  const env = createEnv();
  const ctx = createContext();

  const tooFast = await worker.fetch(
    postAudit({ ...VALID_PAYLOAD, startedAt: Date.now() - (MIN_DWELL_MS - 1000) }),
    env,
    ctx,
  );
  assert.equal(tooFast.status, 400);
  assert.equal((await tooFast.json()).code, 'too_fast');

  const future = await worker.fetch(
    postAudit({ ...VALID_PAYLOAD, startedAt: Date.now() + 120_000 }),
    env,
    ctx,
  );
  assert.equal(future.status, 400);
  assert.equal((await future.json()).code, 'too_fast');

  const invalidType = await worker.fetch(
    postAudit({ ...VALID_PAYLOAD, startedAt: 'not-a-timestamp' }),
    env,
    ctx,
  );
  assert.equal(invalidType.status, 400);
  assert.equal((await invalidType.json()).code, 'too_fast');

  assert.equal(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM audit_requests').get().n, 0);
});

test('field validation returns 400 validation_error with the offending field name', async () => {
  const env = createEnv();
  const ctx = createContext();
  const cases = [
    ['name', { ...VALID_PAYLOAD, name: 'A' }],
    ['contactChannel', { ...VALID_PAYLOAD, contactChannel: 'carrier-pigeon' }],
    ['contact', { ...VALID_PAYLOAD, contactChannel: 'email', contact: 'not-an-email' }],
    ['contact', { ...VALID_PAYLOAD, contactChannel: 'telegram', contact: 'ab' }],
    ['engagementType', { ...VALID_PAYLOAD, engagementType: 'unknown-audit' }],
    ['repoOrScope', { ...VALID_PAYLOAD, repoOrScope: 'https://not a valid url' }],
    ['details', { ...VALID_PAYLOAD, details: 'Too short.' }],
    ['details', { ...VALID_PAYLOAD, details: 'x'.repeat(6001) }],
    ['ndaRequested', { ...VALID_PAYLOAD, ndaRequested: 'yes' }],
  ];

  let ipOctet = 20;
  for (const [expectedField, payload] of cases) {
    ipOctet += 1;
    const res = await worker.fetch(postAudit(payload, { ip: `203.0.113.${ipOctet}` }), env, ctx);
    assert.equal(res.status, 400, expectedField);
    const body = await res.json();
    assert.equal(body.code, 'validation_error', expectedField);
    assert.equal(body.field, expectedField);
  }
  assert.equal(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM audit_requests').get().n, 0);
});

test('valid submission persists durably in D1, sends UTF-8 base64 MIME email with Reply-To, and counts funnel event', async (t) => {
  const { env, sent } = captureEmailEnv();
  t.after(() => setAuditEmailMessageForTests(null));
  const ctx = createContext();

  const utf8Payload = {
    ...VALID_PAYLOAD,
    organization: 'Zürich Vault',
    details: 'Cross-chain bridge accounting invariant review for Zürich Vault — 日本語テスト with replay checks.',
  };

  const response = await worker.fetch(postAudit(utf8Payload, { ip: '198.51.100.42' }), env, ctx);
  await ctx.settled();

  assert.equal(response.status, 201);
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.match(body.id, /^AR-[0-9A-F]{8}$/);
  assert.equal(body.delivery, 'sent');
  assert.ok(!Number.isNaN(Date.parse(body.receivedAt)));

  const row = env.DB.sqlite.prepare('SELECT * FROM audit_requests WHERE id = ?').get(body.id);
  assert.ok(row);
  assert.equal(row.name, 'Alice Vance');
  assert.equal(row.contact, 'alice@atlas.example');
  assert.equal(row.contact_channel, 'email');
  assert.equal(row.organization, 'Zürich Vault');
  assert.equal(row.engagement_type, 'smart-contract-audit');
  assert.equal(row.nda_requested, 1);
  assert.equal(row.delivery_status, 'sent');
  assert.equal(row.delivery_error, null);
  assert.ok(row.ip_key && !row.ip_key.includes('198.51.100.42'), 'stores keyed hash, never raw IP');

  assert.equal(sent.length, 1);
  assert.equal(sent[0].from, 'alerts@bountyoperator.com');
  assert.equal(sent[0].to, 'owner@bountyoperator.example');
  const [rawHeaders, rawBody] = sent[0].raw.split('\r\n\r\n');
  assert.match(rawHeaders, /^From: Bounty Operator Audits <alerts@bountyoperator\.com>/m);
  assert.match(rawHeaders, /^To: <owner@bountyoperator\.example>/m);
  assert.match(rawHeaders, /^Reply-To: <alice@atlas\.example>/m);
  assert.match(rawHeaders, /^Content-Type: text\/plain; charset=utf-8/m);
  assert.match(rawHeaders, /^Content-Transfer-Encoding: base64/m);

  const decodedBody = Buffer.from(rawBody.replace(/\r\n/g, ''), 'base64').toString('utf8');
  assert.match(decodedBody, new RegExp(`Reference ID: ${body.id}`));
  assert.match(decodedBody, /Organization: Zürich Vault/);
  assert.match(decodedBody, /日本語テスト/);

  assert.equal(funnelCounts(env.DB).audit_request_submitted, 1);
});

test('non-email reply channel succeeds and omits Reply-To header to prevent header injection', async (t) => {
  const { env, sent } = captureEmailEnv();
  t.after(() => setAuditEmailMessageForTests(null));
  const ctx = createContext();

  const res = await worker.fetch(
    postAudit({
      ...VALID_PAYLOAD,
      contactChannel: 'telegram',
      contact: '@atlas_sec_lead',
    }),
    env,
    ctx,
  );
  await ctx.settled();

  assert.equal(res.status, 201);
  assert.equal(sent.length, 1);
  const [rawHeaders, rawBody] = sent[0].raw.split('\r\n\r\n');
  assert.doesNotMatch(rawHeaders, /^Reply-To:/m);
  const decoded = Buffer.from(rawBody.replace(/\r\n/g, ''), 'base64').toString('utf8');
  assert.match(decoded, /Preferred Reply \(Telegram\): @atlas_sec_lead/);
});

test('unbound ALERT_EMAIL records stored_only and returns 201 delivery stored', async () => {
  const env = createEnv({ ALERT_EMAIL: undefined, ALERT_EMAIL_TO: undefined });
  const ctx = createContext();

  const res = await worker.fetch(postAudit(VALID_PAYLOAD), env, ctx);
  await ctx.settled();

  assert.equal(res.status, 201);
  const body = await res.json();
  assert.equal(body.delivery, 'stored');
  const row = env.DB.sqlite.prepare('SELECT delivery_status, delivery_error FROM audit_requests WHERE id = ?').get(body.id);
  assert.equal(row.delivery_status, 'stored_only');
  assert.equal(row.delivery_error, null);
});

test('email send failure still persists in D1, marks failed, returns 201 stored, and logs zero PII', async (t) => {
  const { env } = captureEmailEnv({
    ALERT_EMAIL: {
      async send() {
        throw new Error('SMTP rejected alice@atlas.example temporarily');
      },
    },
  });
  const logged = [];
  const originalError = console.error;
  console.error = (...args) => logged.push(args);
  t.after(() => {
    console.error = originalError;
    setAuditEmailMessageForTests(null);
  });

  const ctx = createContext();
  const res = await worker.fetch(postAudit(VALID_PAYLOAD), env, ctx);
  await ctx.settled();

  assert.equal(res.status, 201);
  const body = await res.json();
  assert.equal(body.delivery, 'stored');

  const row = env.DB.sqlite.prepare('SELECT delivery_status, delivery_error FROM audit_requests WHERE id = ?').get(body.id);
  assert.equal(row.delivery_status, 'failed');
  assert.match(row.delivery_error, /\[redacted\]/);
  assert.doesNotMatch(row.delivery_error, /alice@atlas\.example/);

  const serializedLogs = JSON.stringify(logged);
  assert.doesNotMatch(serializedLogs, /Alice Vance/);
  assert.doesNotMatch(serializedLogs, /alice@atlas\.example/);
  assert.doesNotMatch(serializedLogs, /Atlas Protocol/);
  assert.doesNotMatch(serializedLogs, /Lending vault upgrade/);
});

test('rate limits per hashed IP after 5 requests per hour and returns Retry-After', async () => {
  const env = createEnv();
  const ctx = createContext();

  for (let i = 0; i < AUDIT_REQUESTS_PER_HOUR; i += 1) {
    const res = await worker.fetch(postAudit(VALID_PAYLOAD, { ip: '203.0.113.77' }), env, ctx);
    assert.equal(res.status, 201, `attempt ${i + 1}`);
  }

  const limited = await worker.fetch(postAudit(VALID_PAYLOAD, { ip: '203.0.113.77' }), env, ctx);
  assert.equal(limited.status, 429);
  const body = await limited.json();
  assert.equal(body.code, 'rate_limited');
  assert.ok(Number(limited.headers.get('Retry-After')) >= 1);

  const otherIp = await worker.fetch(postAudit(VALID_PAYLOAD, { ip: '203.0.113.78' }), env, ctx);
  assert.equal(otherIp.status, 201);
});

test('worker routes 301 firm aliases and 302 legacy workbench query URLs', async () => {
  const env = createEnv();
  const ctx = createContext();

  const aliases = [
    ['/skills', `${SITE_ORIGIN}/open-source#skills`],
    ['/audits', `${SITE_ORIGIN}/services`],
    ['/portfolio', `${SITE_ORIGIN}/work`],
  ];
  for (const [from, to] of aliases) {
    const res = await worker.fetch(new Request(`${SITE_ORIGIN}${from}`), env, ctx);
    assert.equal(res.status, 301, from);
    assert.equal(res.headers.get('Location'), to, from);
  }

  const legacyUrls = [
    ['/?profile=report', `${SITE_ORIGIN}/workbench?profile=report`],
    ['/?checkout=complete&session_id=cs_live_1', `${SITE_ORIGIN}/workbench?checkout=complete&session_id=cs_live_1`],
    ['/?api_checkout=complete&session_id=cs_live_2', `${SITE_ORIGIN}/workbench?api_checkout=complete&session_id=cs_live_2`],
    ['/?code=abc', `${SITE_ORIGIN}/workbench?code=abc`],
  ];
  for (const [from, to] of legacyUrls) {
    const res = await worker.fetch(new Request(`${SITE_ORIGIN}${from}`), env, ctx);
    assert.equal(res.status, 302, from);
    assert.equal(res.headers.get('Location'), to, from);
  }
});

test('/api/health verifies audit_requests table and daily cron purges rows older than 180 days', async () => {
  const env = createEnv();
  const ctx = createContext();

  const healthy = await worker.fetch(new Request(`${SITE_ORIGIN}/api/health`), env, ctx);
  assert.equal(healthy.status, 200);
  assert.equal((await healthy.json()).db, 'ok');

  const now = Math.floor(Date.now() / 1000);
  const oldTs = now - 181 * 86400;
  const freshTs = now - 10 * 86400;
  const insert = env.DB.sqlite.prepare(
    `INSERT INTO audit_requests (id, created_at, name, contact, contact_channel, engagement_type, details, delivery_status, ip_key)
     VALUES (?, ?, 'Tester', 't@example.com', 'email', 'other', 'Scope details long enough to pass check.', 'stored_only', 'k')`,
  );
  insert.run('AR-OLD00001', oldTs);
  insert.run('AR-NEW00001', freshTs);

  await worker.scheduled({ cron: '17 3 * * *', scheduledTime: now * 1000 }, env, ctx);
  const remaining = env.DB.sqlite.prepare('SELECT id FROM audit_requests ORDER BY id').all().map((r) => r.id);
  assert.deepEqual(remaining, ['AR-NEW00001']);

  env.DB.sqlite.exec('DROP TABLE audit_requests');
  const degraded = await worker.fetch(new Request(`${SITE_ORIGIN}/api/health`), env, ctx);
  assert.equal(degraded.status, 503);
  assert.equal((await degraded.json()).db, 'error');
});

test('audit-request fragment and client script satisfy CSP, storage, copy, and helper contracts', async () => {
  assert.deepEqual(AUDIT_REQUEST_SCRIPTS, ['/intake/audit-request.mjs']);

  const markup = String(auditRequestForm({ id: 'scope-request' }));
  for (const hook of [
    'id="scope-request"',
    'id="audit-scope-form"',
    'action="/api/audit-request"',
    'id="scope-status"',
    'data-scope-copy',
    'class="scope-hp"',
    '<noscript>',
    'audits@bountyoperator.com',
    'Pre-contest audit',
    '$4,500 to $7,500',
  ]) {
    assert.ok(markup.includes(hook), `missing ${hook}`);
  }

  assert.doesNotMatch(markup, /\bstyle\s*=/i, 'zero inline styles');
  assert.doesNotMatch(markup, /<style\b/i, 'zero style elements');
  assert.doesNotMatch(markup, /<script\b/i, 'zero inline scripts');
  assert.doesNotMatch(markup, /\son[a-z]+\s*=/i, 'zero inline event handlers');
  assert.doesNotMatch(markup, /hello@tradi3\.com/i, 'uses unified live audits@bountyoperator.com inbox');
  assert.doesNotMatch(markup, /—/, 'zero em dashes in visible prose');
  assert.doesNotMatch(markup, /!/, 'zero exclamation points in visible prose');

  const clientSource = await readFile(new URL('../public/intake/audit-request.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(clientSource, /\binnerHTML\b|\bouterHTML\b|\binsertAdjacentHTML\b|\bDOMParser\b/, 'zero HTML string parsing');
  assert.doesNotMatch(clientSource, /\blocalStorage\b|\bsessionStorage\b/, 'zero browser storage');
  assert.doesNotMatch(clientSource, /\.style\./, 'zero inline style mutations');
  assert.equal(FALLBACK_EMAIL, 'audits@bountyoperator.com');

  const valid = validateScopePayload(VALID_PAYLOAD);
  assert.equal(valid.ok, true);
  const invalid = validateScopePayload({ name: 'A', contactChannel: 'email', contact: 'bad', engagementType: 'bad', details: 'short' });
  assert.equal(invalid.ok, false);
  assert.ok(invalid.errors.some((e) => e.field === 'name'));
  assert.ok(invalid.errors.some((e) => e.field === 'contact'));
  assert.ok(invalid.errors.some((e) => e.field === 'engagementType'));
  assert.ok(invalid.errors.some((e) => e.field === 'details'));

  const brief = formatScopeBrief(VALID_PAYLOAD, 'AR-1234ABCD');
  assert.match(brief, /Reference: AR-1234ABCD/);
  assert.match(brief, /Atlas Protocol/);

  const href = mailtoHref(VALID_PAYLOAD, 'AR-1234ABCD');
  assert.ok(href.startsWith(`mailto:${FALLBACK_EMAIL}?subject=`));
  assert.ok(href.includes('AR-1234ABCD'));
});
