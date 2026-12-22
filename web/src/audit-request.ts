// Private security audit scope request intake: POST /api/audit-request.
//
// Validates scope briefs, filters automated spam with a silent honeypot and
// dwell-time check, limits submissions per hashed network address, writes a
// durable D1 record first, and sends an email notification through the
// existing ALERT_EMAIL binding when configured.

import { seconds } from './env.ts';
import type { Call, Env } from './env.ts';
import { count } from './funnel.ts';
import { ApiError, json, readJson } from './http.ts';
import { clientKey, rateLimit } from './rate.ts';

export const AUDIT_REQUEST_MAX_BYTES = 16_384;
export const AUDIT_REQUESTS_PER_HOUR = 5;
export const MIN_DWELL_MS = 2500;
export const MAX_FUTURE_SKEW_MS = 60_000;

export const ENGAGEMENT_TYPES = Object.freeze([
  'smart-contract-audit',
  'rust-chain-audit',
  'pr-diff-review',
  'security-retainer',
  'offchain-infra-audit',
  'bounty-readiness',
  'other',
] as const);

export type EngagementType = (typeof ENGAGEMENT_TYPES)[number];

export const CONTACT_CHANNELS = Object.freeze([
  'email',
  'telegram',
  'x',
  'signal',
  'other',
] as const);

export type ContactChannel = (typeof CONTACT_CHANNELS)[number];

const ENGAGEMENT_LABELS: Readonly<Record<EngagementType, string>> = Object.freeze({
  'smart-contract-audit': 'Smart Contract Audit',
  'rust-chain-audit': 'Chain / Rust Runtime Audit',
  'pr-diff-review': 'PR / Diff Review',
  'security-retainer': 'Security Retainer',
  'offchain-infra-audit': 'Off-Chain / Infrastructure Audit',
  'bounty-readiness': 'Bounty Readiness & PoC Hardening',
  other: 'Other Scope',
});

const CHANNEL_LABELS: Readonly<Record<ContactChannel, string>> = Object.freeze({
  email: 'Email',
  telegram: 'Telegram',
  x: 'X',
  signal: 'Signal',
  other: 'Other',
});

// Verified domain sender already used by alerts.ts.
const SENDER_ADDRESS = 'alerts@bountyoperator.com';
// One plain email address with no spaces, angle brackets or line breaks.
const ADDRESS = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
const REDACT_EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;

type EmailMessageCtor = new (from: string, to: string, raw: string) => EmailMessage;
let emailMessageOverride: EmailMessageCtor | null = null;

/** Test seam: supply a stand-in for cloudflare:email's EmailMessage. Pass null to clear. */
export function setAuditEmailMessageForTests(ctor: EmailMessageCtor | null): void {
  emailMessageOverride = ctor;
}

async function emailMessageCtor(): Promise<EmailMessageCtor> {
  if (emailMessageOverride) return emailMessageOverride;
  const module = await import('cloudflare:email');
  return module.EmailMessage as unknown as EmailMessageCtor;
}

interface ParsedAuditRequest {
  name: string;
  contactChannel: ContactChannel;
  contact: string;
  organization: string;
  engagementType: EngagementType;
  repoOrScope: string;
  codebaseSize: string;
  timeline: string;
  budgetRange: string;
  details: string;
  ndaRequested: boolean;
}

function validationError(field: string, message: string): ApiError {
  return new ApiError(message, 400, 'validation_error', { field });
}

function cleanSingleLine(value: unknown, field: string, { required = false, min = 0, max }: { required?: boolean; min?: number; max: number }): string {
  if (value === undefined || value === null || value === '') {
    if (required) throw validationError(field, 'This field is required.');
    return '';
  }
  if (typeof value !== 'string') throw validationError(field, 'Enter plain text for this field.');
  const cleaned = value
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[\x00-\x1f\x7f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (required && cleaned.length === 0) throw validationError(field, 'This field is required.');
  if (cleaned.length > 0 && cleaned.length < min) {
    throw validationError(field, `Enter at least ${min} characters.`);
  }
  if (cleaned.length > max) {
    throw validationError(field, `Keep this field within ${max} characters.`);
  }
  return cleaned;
}

function cleanMultiline(value: unknown, field: string, { min, max }: { min: number; max: number }): string {
  if (value === undefined || value === null || value === '') {
    throw validationError(field, 'Describe the scope, architecture, or threat focus.');
  }
  if (typeof value !== 'string') throw validationError(field, 'Enter plain text for this field.');
  const cleaned = value
    .replace(/\r\n?/g, '\n')
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
    .trim();
  if (cleaned.length < min) {
    throw validationError(field, `Enter at least ${min} characters describing the scope.`);
  }
  if (cleaned.length > max) {
    throw validationError(field, `Keep the scope details within ${max} characters.`);
  }
  return cleaned;
}

function isContactChannel(value: string): value is ContactChannel {
  return (CONTACT_CHANNELS as readonly string[]).includes(value);
}

function isEngagementType(value: string): value is EngagementType {
  return (ENGAGEMENT_TYPES as readonly string[]).includes(value);
}

function parseBody(body: Record<string, unknown>): ParsedAuditRequest {
  const name = cleanSingleLine(body.name, 'name', { required: true, min: 2, max: 120 });

  const rawChannel = body.contactChannel === undefined || body.contactChannel === null || body.contactChannel === ''
    ? 'email'
    : cleanSingleLine(body.contactChannel, 'contactChannel', { required: true, min: 1, max: 20 }).toLowerCase();
  if (!isContactChannel(rawChannel)) {
    throw validationError('contactChannel', 'Choose a supported reply channel.');
  }

  const contact = cleanSingleLine(body.contact, 'contact', { required: true, min: 3, max: 254 });
  if (rawChannel === 'email' && !ADDRESS.test(contact)) {
    throw validationError('contact', 'Enter a valid email address.');
  }

  const organization = cleanSingleLine(body.organization, 'organization', { max: 120 });

  const rawEngagement = cleanSingleLine(body.engagementType, 'engagementType', { required: true, min: 1, max: 40 });
  if (!isEngagementType(rawEngagement)) {
    throw validationError('engagementType', 'Choose a supported engagement type.');
  }

  const repoOrScope = cleanSingleLine(body.repoOrScope, 'repoOrScope', { max: 500 });
  if (/^https?:\/\//i.test(repoOrScope)) {
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(repoOrScope);
    } catch {
      throw validationError('repoOrScope', 'Enter a valid repository URL or plain scope summary.');
    }
    if ((parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') || !parsedUrl.hostname) {
      throw validationError('repoOrScope', 'Enter a valid repository URL or plain scope summary.');
    }
  }

  const codebaseSize = cleanSingleLine(body.codebaseSize, 'codebaseSize', { max: 120 });
  const timeline = cleanSingleLine(body.timeline, 'timeline', { max: 120 });
  const budgetRange = cleanSingleLine(body.budgetRange, 'budgetRange', { max: 80 });
  const details = cleanMultiline(body.details, 'details', { min: 20, max: 6000 });

  if (body.ndaRequested !== undefined && typeof body.ndaRequested !== 'boolean') {
    throw validationError('ndaRequested', 'Invalid NDA preference.');
  }

  return {
    name,
    contactChannel: rawChannel,
    contact,
    organization,
    engagementType: rawEngagement,
    repoOrScope,
    codebaseSize,
    timeline,
    budgetRange,
    details,
    ndaRequested: body.ndaRequested === true,
  };
}

function sanitizeHeader(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').replace(/[^\x20-\x7e]/g, '?').trim();
}

function utf8ToBase64Lines(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  const encoded = btoa(binary);
  const lines: string[] = [];
  for (let i = 0; i < encoded.length; i += 76) {
    lines.push(encoded.slice(i, i + 76));
  }
  return lines.join('\r\n');
}

function buildNotificationMime(id: string, to: string, data: ParsedAuditRequest, now: number): string {
  const label = ENGAGEMENT_LABELS[data.engagementType];
  const subjectTarget = data.organization || data.name;
  const subject = sanitizeHeader(`[Audit Request ${id}] ${label} - ${subjectTarget}`).slice(0, 160);

  const headers = [
    `From: Bounty Operator Audits <${SENDER_ADDRESS}>`,
    `To: <${to}>`,
    ...(data.contactChannel === 'email' && ADDRESS.test(data.contact) ? [`Reply-To: <${data.contact}>`] : []),
    `Subject: ${subject}`,
    `Message-ID: <${crypto.randomUUID()}@bountyoperator.com>`,
    `Date: ${new Date(now * 1000).toUTCString()}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
  ];

  const lines = [
    'Bounty Operator Audit Scope Request',
    '===================================',
    `Reference ID: ${id}`,
    `Received UTC: ${new Date(now * 1000).toISOString()}`,
    `Engagement: ${label} (${data.engagementType})`,
    `Name / Handle: ${data.name}`,
    `Organization: ${data.organization || 'Not provided'}`,
    `Preferred Reply (${CHANNEL_LABELS[data.contactChannel]}): ${data.contact}`,
    `NDA Requested: ${data.ndaRequested ? 'Yes' : 'No'}`,
    `Timeline: ${data.timeline || 'Not specified'}`,
    `Codebase Size & Stack: ${data.codebaseSize || 'Not specified'}`,
    `Budget Range: ${data.budgetRange || 'Not specified'}`,
    `Repository / Scope: ${data.repoOrScope || 'Not provided'}`,
    '',
    'Threat Focus & Context:',
    data.details,
    '',
  ];

  const encodedBody = utf8ToBase64Lines(lines.join('\r\n'));
  return `${headers.map(sanitizeHeader).join('\r\n')}\r\n\r\n${encodedBody}\r\n`;
}

function safeDeliveryError(error: unknown): string {
  const raw = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  return raw.replace(REDACT_EMAIL, '[redacted]').replace(/[\r\n]+/g, ' ').slice(0, 200);
}

/**
 * POST /api/audit-request handler.
 * Caller is already guarded by edgeLimit (worker.ts) and fromSite (exact Origin).
 */
export async function auditRequest({ env, ctx, request }: Call): Promise<Response> {
  const body = await readJson(request, AUDIT_REQUEST_MAX_BYTES);

  // Silent honeypot trap: return a plausible 201 with zero DB writes and zero email.
  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    return json({ ok: true, id: 'AR-RECEIVED', receivedAt: new Date().toISOString(), delivery: 'stored' }, 201);
  }

  // Dwell-time gate against instant automated submissions.
  if (body.startedAt !== undefined && body.startedAt !== null) {
    const nowMs = Date.now();
    if (
      typeof body.startedAt !== 'number' ||
      !Number.isFinite(body.startedAt) ||
      nowMs - body.startedAt < MIN_DWELL_MS ||
      body.startedAt > nowMs + MAX_FUTURE_SKEW_MS
    ) {
      throw new ApiError('Take a moment to review the scope details, then submit again.', 400, 'too_fast');
    }
  }

  const ipKey = await clientKey(env, request);
  await rateLimit(env.DB, `audit_req:${ipKey}`, AUDIT_REQUESTS_PER_HOUR, 3600);

  const parsed = parseBody(body);
  const now = seconds();
  const receivedAt = new Date(now * 1000).toISOString();
  const id = `AR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

  // Durable D1 write first so no real scope brief is lost if email transport fails.
  await env.DB.prepare(
    `INSERT INTO audit_requests (
      id, created_at, name, contact, contact_channel, organization,
      engagement_type, repo_or_scope, codebase_size, timeline, budget_range,
      details, nda_requested, delivery_status, delivery_error, ip_key
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'stored_only', NULL, ?)`,
  )
    .bind(
      id,
      now,
      parsed.name,
      parsed.contact,
      parsed.contactChannel,
      parsed.organization,
      parsed.engagementType,
      parsed.repoOrScope,
      parsed.codebaseSize,
      parsed.timeline,
      parsed.budgetRange,
      parsed.details,
      parsed.ndaRequested ? 1 : 0,
      ipKey,
    )
    .run();

  let delivery: 'sent' | 'stored' = 'stored';
  const to = env.ALERT_EMAIL_TO?.trim() ?? '';
  if (env.ALERT_EMAIL && ADDRESS.test(to)) {
    try {
      const EmailMessageClass = await emailMessageCtor();
      const mime = buildNotificationMime(id, to, parsed, now);
      await env.ALERT_EMAIL.send(new EmailMessageClass(SENDER_ADDRESS, to, mime));
      await env.DB.prepare("UPDATE audit_requests SET delivery_status = 'sent', delivery_error = NULL WHERE id = ?").bind(id).run();
      delivery = 'sent';
    } catch (error) {
      const failure = safeDeliveryError(error);
      await env.DB.prepare("UPDATE audit_requests SET delivery_status = 'failed', delivery_error = ? WHERE id = ?").bind(failure, id).run();
      // Never log requester PII, contact fields, or scope details.
      console.error('Audit request email failed', { path: '/api/audit-request', id, name: error instanceof Error ? error.name : 'unknown' });
    }
  }

  count(env, ctx, 'audit_request_submitted');
  return json({ ok: true, id, receivedAt, delivery }, 201);
}
