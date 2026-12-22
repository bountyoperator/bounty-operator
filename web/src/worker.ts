// The router. Every request enters here, and every response leaves through
// finalize(), which is the only place security and cache headers are set.

import { PROFILES } from '../public/profiles.mjs';
import { boundedBody } from '../public/review-core.mjs';

import { accountStatus, clientStatus, deleteAccount, exportAccount, portal } from './account.ts';
import {
  addPasskeyOptions,
  addPasskeyVerify,
  bearerAccount,
  createConnection,
  loginOptions,
  loginVerify,
  logout,
  logoutEverywhere,
  recover,
  registerOptions,
  registerVerify,
  removePasskey,
  requireRecentAuth,
  requireSession,
  revokeConnection,
  rotateRecovery,
} from './auth.ts';
import type { Session } from './auth.ts';
import type { TopupsDecision } from './billing.ts';
import {
  billingFailure,
  billingLogFields,
  billingReady,
  apiBillingReady,
  apiTopupsConfigClosure,
  apiTopupsDecision,
  createPortal,
  customerFor,
  stripeClient,
  handleWebhook,
  resyncEndingSubscriptions,
} from './billing.ts';
import { VERSION, seconds } from './env.ts';
import type { Call, Env } from './env.ts';
import { CLIENT_EVENTS, count, isBot } from './funnel.ts';
import { METHOD_SOURCE, missingMethods } from './hosted.ts';
import { ApiError, aliasRedirect, canonicalRedirect, compressPage, errorResponse, finalize, internalError, json, legacyWorkbenchRedirect, pageRedirect, readJson, redirectResponse } from './http.ts';
import { mcpEndpoint, serverCardEndpoint } from './mcp.ts';
import { reapStaleLeases } from './quota.mjs';
import { clientKey, edgeLimit, rateLimit } from './rate.ts';
import { REVIEWS_PER_10_MIN, REVIEW_BODY_BYTES, parseReviewRequest, runHostedReview, streamHostedReview } from './review.ts';
import { serveAsset } from './static.ts';
import { autoTopupData, createAutoTopupSetup, disableAutoTopup, processAutoTopups, requireAutoTopupAvailable, updateAutoTopup } from './api-autotopup.ts';
import { apiCreditData, createInferenceKey, reapInferenceHolds, revokeInferenceKey } from './api-credits.ts';
import { createApiTopup, reconcileApiTopup, resyncPendingTopups, topupsUnavailable } from './api-topups.ts';
import { inferenceBilling, inferenceCatalog, inferenceEndpoint, inferenceModels, shownInferenceStatus, topupBilling } from './inference.ts';
import { reconcileRunpodBilling, supplierBudgetProviders, supplierBudgetShare, supplierBudgetShareProblem, supplierShareShortfalls, sweepSupplierBudgets } from './supplier-costs.ts';
import { monitorRunpod } from './alerts.ts';
import { auditRequest } from './audit-request.ts';
import { boardRoute } from './board.ts';

const AUTH_REQUESTS_PER_HOUR = 90;
const BILLING_REQUESTS_PER_10_MIN = 6;
const RECONCILES_PER_10_MIN = 12;
const EVENTS_PER_10_MIN = 60;
const WEBHOOK_BODY_BYTES = 1000000;
const WEBHOOK_PATH = '/api/stripe/webhook';
const DAILY_CRON = '17 3 * * *';
const FREQUENT_CRON = '*/15 * * * *';

type Handler = (call: Call) => Promise<Response>;
type SessionHandler = (call: Call, session: Session) => Promise<Response>;

// ---------------------------------------------------------------------------
// Who may call a route
// ---------------------------------------------------------------------------

/** A route for the site's own pages. Another origin cannot make a browser send this request. */
function fromSite(handler: Handler): Handler {
  return async (call) => {
    if (call.request.headers.get('origin') !== call.env.SITE_ORIGIN) {
      throw new ApiError('Request origin is not allowed.', 403, 'origin');
    }
    return handler(call);
  };
}

/** A sign-in route: from the site, and limited per network address. */
function authRoute(handler: Handler): Handler {
  return fromSite(async (call) => {
    await rateLimit(call.env.DB, `auth:${await clientKey(call.env, call.request)}`, AUTH_REQUESTS_PER_HOUR, 3600);
    return handler(call);
  });
}

/** A read for the signed-in user. */
function signedInRead(handler: SessionHandler): Handler {
  return async (call) => handler(call, await requireSession(call.env, call.request, { csrf: false }));
}

/** A change by the signed-in user: from the site, with the session's CSRF token. */
function signedIn(handler: SessionHandler): Handler {
  return fromSite(async (call) => handler(call, await requireSession(call.env, call.request)));
}

/** A change to the account's credentials: also needs a passkey check from the last ten minutes. */
function recentlyVerified(handler: SessionHandler): Handler {
  return signedIn(async (call, session) => {
    requireRecentAuth(session);
    return handler(call, session);
  });
}

// ---------------------------------------------------------------------------
// Handlers too small for a module of their own
// ---------------------------------------------------------------------------

async function health({ env }: Call): Promise<Response> {
  // On a public origin the address hashes need their secret key: without it
  // they fall back to a value derived from the origin, which anyone can compute.
  const ipKey = env.IP_HASH_KEY || !env.SITE_ORIGIN.startsWith('https:') ? 'ok' : 'missing';
  // The cached hosting read (at most one RunPod request a minute), shared by
  // the inference status and the top-ups decision. The status also reads D1;
  // if that fails, the batch below reports it as a 503 instead of a crash.
  const inferenceNow = await inferenceBilling(env).catch(() => null);
  const topupNow = inferenceNow ? await topupBilling(env, inferenceNow).catch(() => null) : null;
  const topups: TopupsDecision = topupNow ? apiTopupsDecision(env, topupNow) : { open: false, reason: 'check_failed' };
  const body = {
    status: ipKey === 'ok' ? 'ok' : 'degraded',
    version: VERSION,
    billing: billingReady(env) ? 'live' : 'unavailable',
    reviews: env.AI_REVIEW_ENABLED === 'true',
    inference: inferenceNow ? shownInferenceStatus(inferenceNow.status) : 'unknown',
    // Whether a manual top-up would be accepted now, and a reason code when
    // not: an unknown hosting state shows inference as available but closes
    // top-ups, and this is where that becomes visible. No secret is exposed.
    topups: topups.open ? 'open' : 'closed',
    topups_reason: topups.reason,
    // 'hosted' when the Worker was built with the production method. A build
    // from the community stub, or one that lacks a profile, says so here.
    profiles: METHOD_SOURCE === 'private' && missingMethods().length === 0 ? 'hosted' : 'community',
    db: 'ok',
    ipKey,
    deployment: env.CF_VERSION_METADATA?.id,
  };
  try {
    // Reads a column from every migration, so a deploy that is ahead of the
    // database schema reports itself instead of failing each review.
    await env.DB.batch([
      env.DB.prepare('SELECT profile, channel, lease_until FROM reviews LIMIT 1'),
      env.DB.prepare('SELECT auth_at FROM sessions LIMIT 1'),
      env.DB.prepare('SELECT email FROM accounts LIMIT 1'),
      env.DB.prepare('SELECT n FROM funnel_daily LIMIT 1'),
      env.DB.prepare('SELECT reserved_micro FROM api_wallets LIMIT 1'),
      env.DB.prepare('SELECT billing_interval, cancel_at_period_end FROM subscriptions LIMIT 1'),
      env.DB.prepare('SELECT enabled FROM api_autotopup_settings LIMIT 1'),
      env.DB.prepare('SELECT credited_micro FROM api_monthly_grants LIMIT 1'),
      env.DB.prepare('SELECT limit_micro FROM supplier_budget_windows LIMIT 1'),
      env.DB.prepare('SELECT total_micro FROM supplier_billing_buckets LIMIT 1'),
      env.DB.prepare('SELECT amount_micro FROM supplier_budget_adjustments LIMIT 1'),
      env.DB.prepare('SELECT last_sent FROM operator_alerts LIMIT 1'),
      env.DB.prepare('SELECT id, delivery_status FROM audit_requests LIMIT 1'),
    ]);
    return json(body);
  } catch {
    return json({ ...body, status: 'degraded', db: 'error' }, 503);
  }
}

async function profiles(): Promise<Response> {
  // Metadata only. A hosted profile has no method in this list, or anywhere else a client can reach.
  const listed = PROFILES.filter((profile) => profile.listed).map(({ id, name, tagline, description, mode, needs, next, hosted, sections }) => ({
    id,
    name,
    tagline,
    description,
    mode,
    needs,
    next,
    hosted,
    sections,
  }));
  return json({ profiles: listed });
}

async function review(call: Call, session: Session): Promise<Response> {
  // The limit comes before the body is read: a flood costs one counter, not a 1.5 MB parse.
  await rateLimit(call.env.DB, `review:${session.account_id}`, REVIEWS_PER_10_MIN, 600);
  const body = await readJson(call.request, REVIEW_BODY_BYTES);
  const input = parseReviewRequest(body);
  if (body.stream === true) return streamHostedReview(call, session.account_id, input, 'web');
  return json(await runHostedReview(call, session.account_id, input, 'web'));
}

async function clientReview(call: Call): Promise<Response> {
  const accountId = await bearerAccount(call);
  await rateLimit(call.env.DB, `review:${accountId}`, REVIEWS_PER_10_MIN, 600);
  const body = await readJson(call.request, REVIEW_BODY_BYTES);
  const input = parseReviewRequest(body);
  // The local MCP server asks for the stream. Its response then starts at once,
  // so a slow model is not cut off where Node's fetch stops waiting for
  // response headers (300 seconds). An older package reads the JSON answer.
  if (body.stream === true) return streamHostedReview(call, accountId, input, 'mcp');
  return json(await runHostedReview(call, accountId, input, 'mcp'));
}

async function clientAccount(call: Call): Promise<Response> {
  return json(await clientStatus(call.env, await bearerAccount(call)));
}

async function event({ env, ctx, request }: Call): Promise<Response> {
  const body = await readJson(request, 200, true);
  if (typeof body.event !== 'string' || !CLIENT_EVENTS.has(body.event)) {
    throw new ApiError('Unknown event.', 400, 'bad_event');
  }
  // page_seen comes with every page load, so it has its own allowance: a visitor
  // who opens many pages, or shares an address, keeps the named actions' budget.
  const bucket = body.event === 'page_seen' ? 'seen' : 'event';
  await rateLimit(env.DB, `${bucket}:${await clientKey(env, request)}`, EVENTS_PER_10_MIN, 600);
  // A headless browser driving the page is a test of it, not a person using it.
  if (!isBot(request.headers.get('user-agent'))) count(env, ctx, body.event);
  return new Response(null, { status: 204 });
}

/** Wraps a billing call: limited per account, and every Stripe failure becomes a coded error. */
function billingRoute(limitKey: string, max: number, handler: SessionHandler): Handler {
  return signedIn(async (call, session) => {
    await rateLimit(call.env.DB, `${limitKey}:${session.account_id}`, max, 600);
    try {
      return await handler(call, session);
    } catch (error) {
      if (!(error instanceof ApiError)) {
        console.error('Billing call failed', { path: call.url.pathname, ...billingLogFields(error) });
      }
      throw billingFailure(error);
    }
  });
}

/** Operator takes no new subscribers. A page loaded before it closed still has the button. */
async function checkout(): Promise<Response> {
  throw new ApiError('Operator takes no new subscribers. The free plan works as usual.', 410, 'billing_closed');
}

const billingPortal = billingRoute('billing', BILLING_REQUESTS_PER_10_MIN, async ({ env }, session) =>
  json({ url: await createPortal(env, session.account_id) }),
);

const apiTopup = billingRoute('api-topup', BILLING_REQUESTS_PER_10_MIN, async ({ env, request }, session) => {
  // The same decision as topups_enabled and /api/health. Configuration is
  // checked first, so a closed configuration reads nothing.
  if (apiTopupsConfigClosure(env)) throw topupsUnavailable('closed');
  // Fails closed: credit is sold only while it can be spent, so a hosting
  // state that cannot be read refuses the purchase before Stripe is called.
  // It stays open while only a payment-refilled supplier budget is short.
  const billing = await topupBilling(env);
  if (!apiTopupsDecision(env, billing).open) throw topupsUnavailable(billing.status === 'available' ? 'closed' : billing.status, false, billing.reason);
  const body = await readJson(request, 1000);
  const api = stripeClient(env);
  const customer = await customerFor(env, api, session.account_id);
  return json({ url: await createApiTopup(env, api, session.account_id, customer, body.amount_usd, body.request_id) });
});

const apiAutoTopupSetup = billingRoute('api-autotopup', BILLING_REQUESTS_PER_10_MIN, async ({ env, request }, session) => {
  requireRecentAuth(session);
  await requireAutoTopupAvailable(env);
  const body = await readJson(request, 1000);
  const api = stripeClient(env);
  const customer = await customerFor(env, api, session.account_id);
  return json({ url: await createAutoTopupSetup(env, api, session.account_id, customer, body) });
});

const apiAutoTopupUpdate = billingRoute('api-autotopup', BILLING_REQUESTS_PER_10_MIN, async ({ env, request }, session) => {
  requireRecentAuth(session);
  const body = await readJson(request, 1000);
  await updateAutoTopup(env, stripeClient(env), session.account_id, body);
  return json({ auto_topup: await autoTopupData(env, session.account_id) });
});

const apiAutoTopupDisable = signedIn(async ({ env }, session) => {
  await disableAutoTopup(env, session.account_id);
  return json({ auto_topup: await autoTopupData(env, session.account_id) });
});

const apiReconcile = billingRoute('api-reconcile', RECONCILES_PER_10_MIN, async ({ env, request }, session) => {
  const body = await readJson(request, 1000);
  await reconcileApiTopup(env, stripeClient(env), session.account_id, body.sessionId);
  return json(await apiCreditData(env, session.account_id));
});

async function stripeWebhook({ env, ctx, request }: Call): Promise<Response> {
  let body: string;
  try {
    body = await boundedBody(request, WEBHOOK_BODY_BYTES);
  } catch {
    throw new ApiError('Request exceeds the size limit.', 413, 'too_large');
  }
  try {
    return await handleWebhook(env, ctx, request, body);
  } catch (error) {
    // A failed sync answers 5xx, so Stripe delivers the event again.
    console.error('Stripe webhook failed', billingLogFields(error));
    throw billingFailure(error);
  }
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

const ROUTES: Readonly<Record<string, Readonly<Record<string, Handler>>>> = {
  '/api/health': { GET: health },
  '/api/profiles': { GET: profiles },
  '/api/board/snapshot': { GET: boardRoute('snapshot') },
  '/api/board/programs': { GET: boardRoute('programs') },
  '/api/inference/catalog': { GET: async ({ env }) => {
    // The catalog shows an unknown hosting state as available; top-ups open only on a known one.
    const billing = await inferenceBilling(env);
    const status = shownInferenceStatus(billing.status);
    const topups = apiTopupsDecision(env, await topupBilling(env, billing));
    return json({ enabled: status === 'available', status, topups_enabled: topups.open, models: await inferenceCatalog(env) });
  } },
  '/api/account': { GET: accountStatus },
  '/api/portal': { GET: signedInRead(portal) },
  '/api/account/export': { GET: signedInRead(exportAccount) },
  '/api/account/delete': { POST: recentlyVerified(deleteAccount) },

  '/api/auth/register/options': { POST: authRoute(registerOptions) },
  '/api/auth/register/verify': { POST: authRoute(registerVerify) },
  '/api/auth/login/options': { POST: authRoute(loginOptions) },
  '/api/auth/login/verify': { POST: authRoute(loginVerify) },
  '/api/auth/recover': { POST: authRoute(recover) },
  '/api/auth/add/options': { POST: recentlyVerified(addPasskeyOptions) },
  '/api/auth/add/verify': { POST: signedIn(addPasskeyVerify) },
  '/api/auth/logout': { POST: signedIn(logout) },
  '/api/auth/logout-all': { POST: signedIn(logoutEverywhere) },
  '/api/auth/rotate-recovery': { POST: recentlyVerified(rotateRecovery) },
  '/api/passkeys/remove': { POST: recentlyVerified(removePasskey) },
  '/api/connections/create': { POST: recentlyVerified(createConnection) },
  '/api/connections/revoke': { POST: signedIn(revokeConnection) },
  '/api/inference/keys/create': { POST: recentlyVerified(createInferenceKey) },
  '/api/inference/keys/revoke': { POST: signedIn(revokeInferenceKey) },
  '/api/inference/topup': { POST: apiTopup },
  '/api/inference/autotopup/setup': { POST: apiAutoTopupSetup },
  '/api/inference/autotopup/update': { POST: apiAutoTopupUpdate },
  '/api/inference/autotopup/disable': { POST: apiAutoTopupDisable },
  '/api/inference/reconcile': { POST: apiReconcile },

  '/api/review': { POST: signedIn(review) },
  '/api/client/review': { POST: clientReview },
  '/api/client/account': { GET: clientAccount },
  '/api/mcp': { POST: mcpEndpoint },
  '/api/mcp/server-card': { GET: async (call: Call) => serverCardEndpoint(call) },
  '/api/event': { POST: fromSite(event) },
  '/api/audit-request': { POST: fromSite(auditRequest) },

  '/api/billing/checkout': { POST: fromSite(checkout) },
  '/api/billing/portal': { POST: billingPortal },
  [WEBHOOK_PATH]: { POST: stripeWebhook },
};

async function route(call: Call): Promise<Response> {
  const { env, request, url } = call;
  const methods = Object.hasOwn(ROUTES, url.pathname) ? ROUTES[url.pathname] : null;
  if (!methods) throw new ApiError('Endpoint not found.', 404, 'not_found');

  // HEAD is answered as GET; the runtime drops the body.
  const method = request.method === 'HEAD' ? 'GET' : request.method;
  const handler = Object.hasOwn(methods, method) ? methods[method] : null;
  if (!handler) {
    throw new ApiError('Method not allowed.', 405, 'method_not_allowed', { allow: Object.keys(methods).join(', ') });
  }

  // Stripe signs its webhooks and sends them from many addresses, so an
  // address limit there would only drop real events.
  if (request.method === 'POST' && url.pathname !== WEBHOOK_PATH) {
    await edgeLimit(env, await clientKey(env, request));
  }
  return handler(call);
}

async function handleApi(call: Call): Promise<Response> {
  try {
    return await route(call);
  } catch (error) {
    if (error instanceof ApiError) return errorResponse(error);
    // Only the path and the error class are logged: never a body, a key, file
    // contents, a Stripe payload or an upstream message.
    console.error('Request failed', { path: call.url.pathname, name: error instanceof Error ? error.name : 'unknown' });
    return errorResponse(internalError());
  }
}

// ---------------------------------------------------------------------------
// Scheduled cleanup
// ---------------------------------------------------------------------------

async function reconcileSupplierBilling(env: Env, now: number): Promise<Record<string, unknown>> {
  const resourceIds = [...new Set(inferenceModels(env).flatMap(({ endpoint }) => {
    const match = /^https:\/\/([a-z0-9]+)\.api\.runpod\.ai$/.exec(endpoint);
    return match ? [match[1]] : [];
  }))];
  if (!env.RUNPOD_API_KEY || !resourceIds.length) return { status: 'not_configured' };
  const end = Math.floor(now / 3600) * 3600;
  try {
    // Re-read complete hours for corrections, including while new inference is disabled.
    return { status: 'synced', ...await reconcileRunpodBilling(env, { start: end - 72 * 3600, end, resourceIds }) };
  } catch (error) {
    console.error('Supplier billing reconciliation failed', { name: error instanceof Error ? error.name : 'unknown' });
    return { status: 'unknown' };
  }
}

async function purgeExpired(env: Env, now: number): Promise<Record<string, number>> {
  const day = 86400;
  const oldestFunnelDay = new Date((now - 400 * day) * 1000).toISOString().slice(0, 10);
  const results = await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(now),
    env.DB.prepare('DELETE FROM challenges WHERE expires < ?').bind(now),
    env.DB.prepare('DELETE FROM rate_limits WHERE expires < ?').bind(now),
    env.DB.prepare('DELETE FROM api_tokens WHERE expires < ?').bind(now),
    env.DB.prepare('DELETE FROM reviews WHERE created_at < ?').bind(now - 7 * day),
    env.DB.prepare('DELETE FROM stripe_events WHERE created_at < ?').bind(now - 30 * day),
    env.DB.prepare('DELETE FROM funnel_daily WHERE day < ?').bind(oldestFunnelDay),
    env.DB.prepare("DELETE FROM inference_requests WHERE status != 'running' AND created_at < ?").bind(now - 30 * day),
    env.DB.prepare('DELETE FROM audit_requests WHERE created_at < ?').bind(now - 180 * day),
  ]);
  const names = ['sessions', 'challenges', 'rateLimits', 'apiTokens', 'reviews', 'stripeEvents', 'funnelDays', 'apiRequests', 'auditRequests'];
  return Object.fromEntries(names.map((name, index) => [name, results[index].meta.changes]));
}

// The SUPPLIER_BUDGET_SHARE value already warned about in this isolate.
let shareWarned: string | undefined;

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const call: Call = { request, env, ctx, url };

    const location = canonicalRedirect(request.method, url, env.SITE_ORIGIN) ?? aliasRedirect(request.method, url) ?? pageRedirect(request.method, url);
    if (location) return finalize(redirectResponse(location), 'redirect', url.pathname);

    const legacy = legacyWorkbenchRedirect(request.method, url);
    if (legacy) return finalize(redirectResponse(legacy, 302), 'redirect', url.pathname);

    if (url.pathname.startsWith('/api/')) return finalize(await handleApi(call), 'api', url.pathname);
    if (url.pathname.startsWith('/v1/')) return finalize(await inferenceEndpoint(call), 'api', url.pathname);
    return compressPage(finalize(await serveAsset(call), 'static', url.pathname, url.search), request);
  },

  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    const now = seconds();
    // Every run frees reviews whose Worker was stopped mid-call and reads again from
    // Stripe the subscriptions whose paid period is ending. The daily run also purges expired rows.
    const reapedLeases = await reapStaleLeases(env.DB, now);
    const reapedInference = await reapInferenceHolds(env, now);
    // After the reaper has released expired holds: customer-funded allowance
    // left in an ended budget window moves into a current one.
    const models = inferenceModels(env);
    const supplierBudgetsSwept = await sweepSupplierBudgets(env, supplierBudgetProviders(env, models, now), now).catch((error: unknown) => {
      console.error('Supplier budget sweep failed', { name: error instanceof Error ? error.name : 'unknown' });
      return 0;
    });
    // The share in force, and the models whose sales fund less allowance than
    // they use at that share: their budget drains while customers hold credit.
    const supplierBudgetSharePpm = supplierBudgetShare(env);
    const shareProblem = supplierBudgetShareProblem(env);
    if (shareProblem && shareWarned !== env.SUPPLIER_BUDGET_SHARE) {
      shareWarned = env.SUPPLIER_BUDGET_SHARE;
      console.warn('SUPPLIER_BUDGET_SHARE is not a decimal from 0 to 1', { problem: shareProblem, sharePpm: supplierBudgetSharePpm });
    }
    const supplierShareShortfall = supplierShareShortfalls(env, models, now);
    const topupsResynced = apiBillingReady(env)
      ? (await resyncPendingTopups(env, stripeClient(env)).catch(() => 0)) + (await processAutoTopups(env, stripeClient(env), now).catch(() => 0))
      : 0;
    const resynced = await resyncEndingSubscriptions(env, ctx, now).catch((error: unknown) => {
      console.error('Subscription resync failed', billingLogFields(error));
      return 0;
    });
    const purged = controller.cron === DAILY_CRON ? await purgeExpired(env, now) : {};
    const supplierBilling = controller.cron === DAILY_CRON ? await reconcileSupplierBilling(env, now) : null;
    // Watch RunPod funding and whether the Model API can sell, and email the owner when either needs attention.
    // With the Model API switched off there is nothing to keep funded, so nobody is emailed about it.
    const alerts = controller.cron === FREQUENT_CRON && env.INFERENCE_ENABLED === 'true'
      ? await monitorRunpod(env, now).catch((error: unknown) => {
          // The message names a table or a binding, never a secret, and is what makes the failure fixable.
          const message = (error instanceof Error ? error.message : String(error)).slice(0, 200);
          console.error('Owner alert watch failed', { name: error instanceof Error ? error.name : 'unknown', message });
          return { status: 'error', error: message };
        })
      : null;
    console.log('Scheduled cleanup', { cron: controller.cron, reapedLeases, reapedInference, supplierBudgetsSwept, supplierBudgetSharePpm,
      ...(supplierShareShortfall.length ? { supplierShareShortfall } : {}), topupsResynced, resynced, ...purged, ...(supplierBilling ? { supplierBilling } : {}), ...(alerts ? { alerts } : {}) });
  },
} satisfies ExportedHandler<Env>;
