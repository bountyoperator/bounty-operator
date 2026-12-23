// account and run_review against the real Worker code: the local server's
// requests are handed straight to the Worker's fetch handler, which runs on an
// in-memory database with the model provider stubbed. Nothing leaves the process.
//
// Skipped, with the reason, where the Worker cannot be loaded: web/node_modules
// not installed, or a Node without TypeScript type stripping.

import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { PROVIDER_KEY, TOKEN, VAULT, failure, project, reviewFor, server } from './helpers.mjs';

const WEB = new URL('../../web/', import.meta.url);
let skip = false;
if (!existsSync(fileURLToPath(new URL('node_modules/stripe', WEB)))) skip = 'web/node_modules is not installed; run "npm ci" in web/';
else if (!process.features.typescript) skip = 'this Node cannot load the Worker source; use Node 22.18 or later';

const load = async () => {
  const [worker, helpers, crypto] = await Promise.all([
    import(new URL('src/worker.ts', WEB)),
    import(new URL('tests/worker-helpers.mjs', WEB)),
    import(new URL('src/crypto.ts', WEB)),
  ]);
  return { worker: worker.default, ...helpers, sha256: crypto.sha256 };
};

/** One server-sent event of a chat completion. */
const chunk = (content, finish = null) => `data: ${JSON.stringify({ model: 'provider-reported-model', choices: [{ delta: content === null ? {} : { content }, finish_reason: finish }] })}\n\n`;
const ENDING = `${chunk(null, 'stop')}data: ${JSON.stringify({ choices: [], usage: { prompt_tokens: 5, completion_tokens: 7 } })}\n\ndata: [DONE]\n\n`;
const EVENTS = { headers: { 'Content-Type': 'text/event-stream' } };

/** The provider's answer in one go: a whole review, as a stream. */
const wholeReview = () => new Response(chunk(reviewFor('input-1/src/Vault.sol')) + ENDING, EVENTS);

/**
 * A Worker with one account and one connection token, and a local server whose
 * requests go to it. `answer` stands in for the model provider.
 */
async function connected(t, files, answer = wholeReview) {
  const { worker, createEnv, createContext, addAccount, sha256, funnelCounts } = await load();
  const env = createEnv();
  addAccount(env.DB, 'account-1');
  env.DB.sqlite
    .prepare('INSERT INTO api_tokens (token_hash, id, account_id, label, created_at, expires) VALUES (?, ?, ?, ?, ?, ?)')
    .run(await sha256(TOKEN), 'token-1', 'account-1', 'Local MCP', 1, Math.floor(Date.now() / 1000) + 7200);

  // A review is read while the Worker writes it, so the work of a request settles after its response is returned.
  const contexts = [];
  const toWorker = async (url, init) => {
    const ctx = createContext();
    contexts.push(ctx);
    return worker.fetch(new Request(url, init), env, ctx);
  };
  const settled = async () => {
    for (const ctx of contexts) await ctx.settled();
  };

  // The Worker calls the provider through the global fetch.
  const providerCalls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    providerCalls.push({ url: String(url), headers: init.headers, body: JSON.parse(init.body) });
    return answer(init);
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const cwd = await project(t, files);
  const local = (environment, fetch = toWorker) => server({ cwd, fetch, env: environment });
  const reviews = () => env.DB.sqlite.prepare('SELECT status, channel FROM reviews').all().map((row) => ({ ...row }));
  return { local, providerCalls, toWorker, settled, reviews, counts: () => funnelCounts(env.DB) };
}

const HOSTED_ENV = { BOUNTY_OPERATOR_TOKEN: TOKEN, OPENROUTER_API_KEY: PROVIDER_KEY };
const ARGS = { files: [{ name: 'src/Vault.sol', content: VAULT }], provider: 'openrouter', model: 'anthropic/claude-sonnet-5.5', profile: 'solidity', mode: 'bounty' };

test('account reads the usage the Worker reports for the token', { skip }, async (t) => {
  const { local } = await connected(t, {});

  const result = await local({ BOUNTY_OPERATOR_TOKEN: TOKEN }).tool('account');
  assert.equal(result.isError, false);
  const { usage, limits } = result.structuredContent;
  assert.equal(usage.plan, 'free');
  assert.equal(usage.usedToday, 0);
  assert.equal(usage.remainingToday, 1);
  assert.equal(usage.concurrency, 1);
  assert.equal(Object.hasOwn(result.structuredContent, 'price'), false, 'there is no plan for sale');
  assert.equal(limits.files, 50);

  const unknown = failure(await local({ BOUNTY_OPERATOR_TOKEN: `bok_${'Z'.repeat(43)}` }).tool('account'));
  assert.equal(unknown.code, 'token');
  assert.match(unknown.error, /expired or was revoked/);
});

test('run_review runs through the Worker on the provider key from the environment, then the daily allowance is used', { skip }, async (t) => {
  const { local, providerCalls } = await connected(t, { 'src/Vault.sol': VAULT });
  const { tool } = local(HOSTED_ENV);
  const args = { paths: ['src/Vault.sol'], provider: 'openrouter', model: 'anthropic/claude-sonnet-5.5', profile: 'solidity', mode: 'bounty', context: { target: 'Example vault' } };

  const result = await tool('run_review', args);
  assert.equal(result.isError, false, result.content[0].text);
  const ran = result.structuredContent;

  assert.equal(ran.verdict, 'prove-first');
  assert.equal(ran.headline, 'withdraw has no access check.');
  assert.deepEqual(ran.profile, { id: 'solidity', name: 'Solidity review' });
  assert.equal(ran.mode, 'bounty');
  assert.equal(ran.model, 'provider-reported-model');
  assert.equal(ran.truncated, false);
  assert.equal(ran.refused, false);
  assert.deepEqual(ran.usage, { input: 5, output: 7 });
  assert.equal(ran.manifest[0].label, 'input-1/src/Vault.sol');
  assert.deepEqual(ran.referenceProblems, [{ location: 'input-1/src/Vault.sol:40', problem: 'line-out-of-range' }]);
  assert.equal(ran.allowance.remainingToday, 0);
  assert.equal(ran.allowance.usedToday, 1);

  // What reached the provider: the key from this process's environment, the model named, and the file with line numbers.
  assert.equal(providerCalls.length, 1);
  assert.match(providerCalls[0].url, /^https:\/\/openrouter\.ai\//);
  assert.equal(providerCalls[0].headers.Authorization, `Bearer ${PROVIDER_KEY}`);
  assert.equal(providerCalls[0].body.model, 'anthropic/claude-sonnet-5.5');
  assert.equal(providerCalls[0].body.stream, true, 'the Worker reads the review as the model writes it');
  const user = providerCalls[0].body.messages.at(-1).content;
  assert.match(user, /### input-1\/src\/Vault\.sol/);
  assert.match(user, /2\|   function withdraw\(\) external \{\}/);
  assert.match(user, /Target: Example vault/);

  // The free plan has one hosted review per UTC day.
  const second = failure(await tool('run_review', args));
  assert.equal(second.code, 'daily_used');
  assert.match(second.resetsAt, /^\d{4}-\d{2}-\d{2}T00:00:00\.000Z$/);
  assert.deepEqual(Object.keys(second).sort(), ['code', 'error', 'resetsAt'], 'no link to a plan');
  assert.equal(providerCalls.length, 1);

  const account = await tool('account');
  assert.equal(account.structuredContent.usage.remainingToday, 0);
});

/**
 * Waits until `ready()` holds, for ten real seconds at most. The Worker hashes
 * and signs on Node's thread pool, so how many turns of the event loop that
 * takes is up to the machine.
 */
async function until(ready) {
  const giveUp = performance.now() + 10000;
  while (!ready() && performance.now() < giveUp) await new Promise((resolve) => setImmediate(resolve));
}

test('a review the model writes over eight minutes comes back whole from the real Worker', { skip }, async (t) => {
  // One line of the review every 33 seconds, from the provider the caller chose.
  const lines = reviewFor('input-1/src/Vault.sol').split(/(?<=\n)/);
  const EVERY_MS = 33000;
  const { local, providerCalls, settled, reviews } = await connected(t, {}, () => {
    const encoder = new TextEncoder();
    return new Response(new ReadableStream({
      start(controller) {
        const write = (index) => {
          controller.enqueue(encoder.encode(index < lines.length ? chunk(lines[index]) : ENDING));
          if (index < lines.length) setTimeout(write, EVERY_MS, index + 1);
          else controller.close();
        };
        setTimeout(write, EVERY_MS, 0);
      },
    }), EVENTS);
  });

  t.mock.timers.enable({ apis: ['Date', 'setTimeout', 'setInterval'], now: Date.now() });
  // Time limits run on the same clock, so a client limit shorter than the review would end the call.
  t.mock.method(AbortSignal, 'timeout', (milliseconds) => {
    const controller = new AbortController();
    setTimeout(() => controller.abort(new DOMException('The operation timed out.', 'TimeoutError')), milliseconds);
    return controller.signal;
  });

  const startedAt = Date.now();
  const FINISHED_MS = EVERY_MS * lines.length;
  assert.ok(FINISHED_MS > 480000);
  const notes = [];
  let answeredAt = null;
  const reply = local(HOSTED_ENV).handle(
    { jsonrpc: '2.0', id: 'slow-1', method: 'tools/call', params: { name: 'run_review', arguments: ARGS, _meta: { progressToken: 'slow' } } },
    (notification) => notes.push({ at: Date.now() - startedAt, ...notification.params }),
  );
  void reply.then(() => { answeredAt = Date.now() - startedAt; });

  // The mocked clock stands still while the Worker checks the call, and again while it records the review.
  await until(() => providerCalls.length > 0);
  for (let elapsed = 0; elapsed < FINISHED_MS + 120000 && answeredAt === null; elapsed += 5000) {
    t.mock.timers.tick(5000);
    for (let turn = 0; turn < 10; turn += 1) await new Promise((resolve) => setImmediate(resolve));
  }
  await until(() => answeredAt !== null);
  assert.notEqual(answeredAt, null, 'the call was answered');
  const result = (await reply).result;
  assert.equal(result.isError, false, result.content[0].text);
  assert.equal(result.structuredContent.verdict, 'prove-first');
  assert.equal(result.structuredContent.truncated, false);
  assert.match(result.structuredContent.review, /^# Review\n[\s\S]*Next: write the test$/);
  assert.ok(answeredAt >= FINISHED_MS, `the review came back when it was written, at ${answeredAt / 1000} s`);
  assert.equal(providerCalls.length, 1, 'the prompt is sent once');

  // The agent's client kept hearing from the call past the five minutes Node's fetch would have waited.
  assert.ok(notes.some((note) => note.at > 300000), 'progress continued past 300 seconds');
  assert.ok(notes.every((note, index) => note.message === `Waiting for ${ARGS.model}` && (index === 0 || note.progress > notes[index - 1].progress)), 'progress rises');

  await settled();
  assert.deepEqual(reviews(), [{ status: 'completed', channel: 'mcp' }]);
});

test('a review the agent cancels mid-stream is not counted', { skip }, async (t) => {
  // The provider writes 2,500 characters, then holds the stream open.
  const { local, toWorker, settled, reviews, counts } = await connected(t, {}, (init) => new Response(new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(chunk('x'.repeat(2500))));
      init.signal?.addEventListener('abort', () => {
        try {
          controller.error(init.signal.reason);
        } catch {
          // Already closed.
        }
      }, { once: true });
    },
  }), EVENTS));

  // What the Worker has written to this client, kept as it arrives.
  let received = '';
  const decoder = new TextDecoder();
  const readWorker = async (url, init) => {
    const response = await toWorker(url, init);
    if (!response.body) return response;
    const counting = new TransformStream({
      transform(part, controller) {
        received += decoder.decode(part, { stream: true });
        controller.enqueue(part);
      },
    });
    return new Response(response.body.pipeThrough(counting), response);
  };

  const instance = local(HOSTED_ENV, readWorker);
  const reply = instance.handle({ jsonrpc: '2.0', id: 'cancel-1', method: 'tools/call', params: { name: 'run_review', arguments: ARGS } });
  const wrote = 'event: progress\ndata: {"chars":2500}';
  await until(() => received.includes(wrote));
  assert.ok(received.includes(wrote), 'the Worker reported the 2,500 characters written');
  // Over MCP the review text does not cross the wire before `done`, so a caller
  // that reads the stream itself and leaves early has been given nothing.
  assert.doesNotMatch(received, /x{100}/);
  assert.doesNotMatch(received, /event: delta/);
  await instance.handle({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 'cancel-1' } });

  // A cancelled call is never answered: the agent saw none of those characters.
  assert.equal(await reply, null);
  await settled();
  assert.deepEqual(reviews(), [{ status: 'failed', channel: 'mcp' }]);
  assert.deepEqual(counts(), { review_fail: 1, 'review_fail:client_gone': 1 });

  // The free review of the day is still there.
  const account = await instance.tool('account');
  assert.equal(account.structuredContent.usage.usedToday, 0);
  assert.equal(account.structuredContent.usage.remainingToday, 1);
});

test('a hosted profile runs on the Worker: the method reaches the provider and never this client', { skip }, async (t) => {
  const { local, providerCalls } = await connected(t, { 'report.md': '# Draft\nwithdraw has no access check.\n', 'src/Vault.sol': VAULT });
  const { tool } = local(HOSTED_ENV);
  const { OPERATOR_PROFILES } = await import(new URL('src/operator-profiles.generated.mjs', WEB));
  const method = OPERATOR_PROFILES.scope;
  assert.ok(method.instructions.length > 100);

  // This package cannot prepare it.
  const refused = failure(await tool('prepare_review', { paths: ['report.md', 'src/Vault.sol'], profile: 'scope' }));
  assert.equal(refused.code, 'hosted_profile');
  assert.equal(providerCalls.length, 0);

  const result = await tool('run_review', { paths: ['report.md', 'src/Vault.sol'], provider: 'openrouter', model: 'anthropic/claude-sonnet-5.5', profile: 'scope' });
  assert.equal(result.isError, false, result.content[0].text);
  assert.deepEqual(result.structuredContent.profile, { id: 'scope', name: 'Scope and impact fit' });
  assert.equal(result.structuredContent.verdict, 'prove-first');

  // The provider received the method as part of the system message.
  assert.equal(providerCalls.length, 1);
  const system = providerCalls[0].body.messages[0].content;
  assert.ok(system.includes(method.instructions));
  assert.ok(system.includes(method.extraFormat));

  // Nothing this server returned repeats it.
  const returned = JSON.stringify(result);
  assert.ok(!returned.includes(method.instructions.slice(0, 60)));
  assert.equal(result.structuredContent.instructions, undefined);
  assert.equal(result.structuredContent.messages, undefined);
});
