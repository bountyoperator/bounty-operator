# Hosted model API operations

**The Model API is closed.** The website no longer offers it, `/v1` answers 410
`model_api_closed`, and nobody can create a key, top up or subscribe. The code
stays because customers may hold credit, and refunds, disputes and account
deletion depend on its records. This page describes that code. Keep these values
`"false"` in the production configuration: `INFERENCE_ENABLED`,
`API_TOPUPS_ENABLED`, `API_AUTOTOPUPS_ENABLED`.

While it is closed:

- A customer's balance and history stay readable in the account panel. Unused
  credit is refunded on request, from the Stripe dashboard. The webhook then
  removes it from the balance.
- Every 15 minutes the Worker still clears expired holds and settles payments
  that had already started. The daily task still reads RunPod's bill, so a cost
  after the closing shows up.
- No owner alert is sent.

The rest of this page is the operations guide from when it was open.

The hosted API uses the existing passkey accounts, Cloudflare Worker and D1
database. The `/v1/` endpoints accept inference keys, which cannot change an
account or buy credit. Review connection tokens and inference keys are separate.

## Configuration

The public Wrangler template leaves both `INFERENCE_ENABLED` and
`API_TOPUPS_ENABLED` false. Set the runtime secret `RUNPOD_API_KEY` through
Wrangler's secret store. Do not put it in a tracked config or browser asset.

`INFERENCE_MODELS` is a JSON array with these fields:

| Field | Meaning |
| --- | --- |
| `id`, `name` | Public model identifier and display name |
| `source`, `revision`, `license`, `quantization` | Exact weights and redistribution provenance |
| `endpoint` | HTTPS Runpod load-balancer origin; caller URLs are never accepted |
| `upstreamModel` | Model name served by vLLM |
| `context`, `maxOutput` | Input/output limits enforced by the gateway |
| `inputRate`, `outputRate` | Whole US dollars per million tokens |
| `minimumMicro` | Minimum billed request cost, in millionths of a US dollar |
| `description`, `tags` | Short customer description and search/filter tags |
| `capabilities` | Verified `text`, `tools`, `streaming`, `structured_output`, or `reasoning` support |
| `reasoningParameter` | Hybrid model control: `thinking`, `enable_thinking`, or `reasoning_effort`; defaults to direct answers |

Up to 32 validated entries share the catalog used by the account,
`GET /v1/models`, and `GET /v1/models/{id}`. Discovery does not start a worker.
The gateway rejects unsupported capabilities before reserving credit. For Nex,
it keeps the reasoning template setting and the Qwen parser setting in sync.
Customers can explicitly enable reasoning using the documented model parameter.

Use a pinned image and model revision. Disable prompt/response logging and
cross-request prefix caching in the serving engine. Validate streaming usage
counters, tool parsing and the chat template with the exact deployed quantization.
Keep the worker at zero minimum replicas until paid demand justifies continuous
capacity; measure cold-start and generation costs before choosing rates.

Cold startup has a ten-minute allowance, followed by a five-minute generation
allowance. Credit reservations expire after twenty minutes so the reaper cannot
release an active request's hold during the normal timeout window. Recommend a
twenty-minute client timeout. Failed startup with no usage is not charged.

## Payments and release

Top-ups use one-time Stripe Checkout payments for US$20, US$50 or US$100, or
optional customer-authorized automatic top-ups (off by default) with a chosen
amount (US$20, US$50 or US$100), balance threshold (US$5, US$10 or US$20) and
UTC monthly cap (US$20, US$50, US$100, US$200 or US$500). New US$10 monthly
Operator subscriptions also issue US$2 in API credit per verified paid monthly
invoice; existing weekly subscriptions keep their weekly interval without
monthly credit. Credit is posted only after server-side verification of the
account, customer, currency, amount, captured charge and settled PaymentIntent
or Invoice. Redirect query parameters never grant credit. The ledger and
reservations are atomic in D1.

Preserve existing subscription events and enable these events on the shared
Stripe webhook endpoint:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.async_payment_failed`
- `checkout.session.expired`
- `payment_intent.succeeded`, `payment_intent.payment_failed`, `payment_intent.canceled`, `payment_intent.requires_action`
- `setup_intent.succeeded`, `setup_intent.setup_failed`, `setup_intent.canceled`
- `payment_method.detached`
- `invoice.paid`, `invoice.updated`
- `charge.refunded`
- `charge.dispute.created`, `charge.dispute.updated`, `charge.dispute.closed`

Automatic top-ups also require `API_AUTOTOPUPS_ENABLED=true`; an absent or false
value keeps new automatic setups, changes and payments closed. Set it only after
the required Stripe permissions and webhook events are verified. Disabling stays
available, and payments already initiated continue to reconcile.

Payments fail closed on the RunPod funding state. When every usable model is
hosted on RunPod, a purchase needs the hosting API to confirm the account is
funded: `underBalance: false` and, where the answer carries it, a
`clientBalance` of at least US$0.50, the allowance of one request on the larger
GPU. RunPod's flag alone is not enough: it stayed `false` on an account at
-US$0.05 in November 2026. A worker answering `/health` with 200 does not
count, because a draining worker can answer on an account that has run out; a
worker's 402 closes payments at once. No configured `RUNPOD_API_KEY`, a non-200
answer, a redirect, a network error, a five-second timeout, GraphQL errors,
`myself: null`, a missing flag or a malformed body leaves the state unknown; a
deadline reached while the body is read counts as the timeout it is. Manual
top-ups, automatic setup and automatic changes then answer HTTP 503
`topups_unavailable` with Retry-After 60 before any Stripe request. These
decisions use an answer cached for one minute.
The scheduled task never does: each run reads the hosting API before its first
reservation or send, reuses that answer for ten seconds, and reads an unknown
answer once more after one second. If the run's answer is not funded, it
reserves nothing, and unsent reservations expire (status `expired`: nothing
reached Stripe) so the next run decides again from the current balance. The
send boundary also re-checks what a reservation made now would require: a
reservation left by a stopped Worker is sent only while available credit is
still below the consented threshold, no request of that account is running,
and no dispute is open on one of its top-ups or monthly grants. A reservation
closed by a disable, a settings change or that re-check expires the same way;
`failed` is kept for payments that reached Stripe. Payments already sent to
Stripe always reconcile. The catalog and model requests still show an unknown
state as available, and the worker probe decides each request. A setup that
completes during an outage turns the setting on, because that records consent
and moves no money; its first charge waits until hosting is confirmed funded.
An available direct provider keeps purchases open whatever the RunPod state.

Failing closed must not hide a sales outage. Each hosting read that leaves the
state unknown logs `Hosting status unknown` with a reason code:
`http_<status>`, `redirect`, `network_error`, `timeout`,
`graphql_errors` (with the error count and the first error's code),
`no_account`, `no_flag` or `malformed_body`. A missing `RUNPOD_API_KEY`
(`no_credential`) reads nothing and logs nothing; it shows as
`hosting_unknown:no_credential` in `/api/health` and in `verify:live`. The line says what the read
found, not that payments closed, because a usable direct provider keeps them
open whatever RunPod's state is. A refused purchase logs
`Top-up refused; hosting status unknown`, an unsent automatic reservation logs
`Automatic top-up not sent; purchases closed` with the run's state, reason and
whether the row expired, and a scheduled run whose billing status could not be
worked out at all logs `Automatic top-up check failed` with the error's name.
No log holds the key, a response body or an upstream message.
`GET /api/health` reports `topups` (`open` or `closed`) and `topups_reason`:
`disabled` (`API_TOPUPS_ENABLED` is not true), `billing_not_ready`,
`inference_unavailable`, `hosting_paused`, `hosting_unknown:<reason>` (every
code above, `hosting_unknown:no_credential` included) or `check_failed` when
the billing status could not be worked out, which also makes `inference` read
`unknown` instead of `available`, `paused` or `unavailable`. The purchase
route, the catalog's `topups_enabled`, the account panel and health take this
one decision; the account panel is also given the closure without the hosting
detail, so its text names our own configuration rather than the model service.
`npm run verify:live` fails when inference is available and top-ups are closed
for any reason but `disabled`, or when the catalog disagrees with health.

Model availability requires a configured provider credential, verified unexpired
`SUPPLIER_COST_RULES` for that model and a funded current supplier budget window.
No pricing rule or no remaining supplier allowance means unavailable, even when
a customer has credit. The website catalog retains unavailable models with their
individual status; `/v1/models` lists only available models. These budgets limit
admitted work, not an upstream provider's actual bill, and nothing here refills a
provider account.

Supplier budgets grow from confirmed customer credit. When a paid top-up (manual
or automatic) or a monthly Operator credit grant reaches a wallet, the same D1
transaction adds `SUPPLIER_BUDGET_SHARE` of it (a decimal from 0 to 1; unset
means `0.9`) to the current budget window of every provider with a sellable
model: one enabled in `INFERENCE_MODELS` with an unexpired cost rule. Each such
provider receives the full share. With no window covering the present, the
credit opens an enabled 30-day window, ended early where a later window starts.
To add operator funding, raise `limit_micro` on the current window, or insert a
window that starts when the current one ends; an enabled window that overlaps
it is refused. Operator funding is spent first and ends with its window. The
very first window still needs operator funding or a monthly grant.

To pause a provider, set `enabled = 0` on the window that covers the present.
It still receives the share, no automatic window opens beside it, and no
request is admitted. Inserting a separate disabled window beside an enabled one
pauses nothing: the enabled window keeps taking the share and admitting
requests. The pause lasts until the disabled window ends; sales then resume
with the allowance it held. To stop a provider for longer, disable its models
or set the share to `0`, which stops automatic funding and the carry-over
described below. The share has to keep up with spending. A RunPod
request uses its whole hold whatever the customer pays, so the share of each
model's minimum price must cover its hold; for token-priced models the share of
each customer rate must cover the supplier's rate. The 15-minute scheduled run
logs the share in force and any model that falls short, and warns once when the
setting is unreadable (it then counts as `0`) or outside 0 to 1. While the only
reason no model is available is an exhausted budget that a payment would
refill, manual top-ups stay open; every other reason closes them.

A refund or dispute removes the share its payment added, at the share used
then, whatever the setting is now and whether or not the provider still sells.
It takes customer-funded allowance wherever it still sits, ended windows first,
but never more than the payment still funds, never operator funding, and never
below a window's reserved plus consumed allowance. A won dispute gives back
only what its dispute took. Each change is recorded once per ledger entry and
provider in `supplier_budget_adjustments`, so a replayed Stripe event or resync
changes nothing. Payments made before this table existed have no rows, and
their refunds take nothing.

When a window ends, its unspent customer-funded allowance (reserved holds count
as spent) moves into the current window, opening one if needed. The move
happens on the next credit, on the 15-minute scheduled run, or when a request
finds no funded window. Apply migration `0007_supplier_budget_from_credit.sql`
before deploying a Worker that writes this table: without it every credit fails
and waits for Stripe's retry, and `/api/health` reports `db: error`.
`npm run deploy` lists the production database's migrations first and stops
while any is pending.

Back up D1 and apply migrations before enabling inference. Keep customer
top-ups closed during model acceptance. Before opening top-ups on a RunPod-only
catalog, confirm that the production `RUNPOD_API_KEY` answers
`{ myself { underBalance clientBalance } }` with HTTP 200, a boolean flag and no `errors`;
otherwise every purchase stays closed. Run the affected tests, type check,
private-profile checks, and `npm run deploy:check` from `web/`. Deploy using
`npm run deploy`; then run `npm run verify:live -- --base-url YOUR_ORIGIN`,
which also fails if top-ups closed after the deploy. If its check
`top-ups: /api/inference/catalog agrees with /api/health` fails with
`hosting_unknown:<reason>`, the deployed Worker cannot read the hosting state:
roll back to 0.9.15, where manual top-ups are live and RunPod is the only
model, and fix the reason before deploying again.
Read back the public catalog and a real request through the deployed gateway.

The payment acceptance test must cover settled payment, replay, wrong account,
refund, disputes, and out-of-order events. Real Stripe test-mode integration is
allowed only with `BILLING_MODE=test`, a localhost origin and a test secret.
Production requires live events and a live key. Test a live checkout's creation
and contents without paying yourself; Stripe test-mode payment is not evidence
of a real live settlement.

## Ongoing operation

- `/api/inference/catalog` exposes service and per-model availability (`available`, `paused` or `unavailable`) and current rates. A RunPod funding pause blocks its models; an available direct provider can keep the service open. When no model is available, new automatic purchases close, and so do manual ones unless the only reason is an exhausted supplier budget that the payment refills. Paused requests return HTTP 503 (`inference_paused`) without charging or counting toward the caller's failure limit. The catalog contains no runtime secret or upstream endpoint.
- `/v1/usage` reports wallet and key limits; the account's Model API section
  shows requests and credit entries without storing content.
- The 15-minute scheduled task reaps expired request holds and reconciles
  pending top-ups. An ambiguous Checkout creation is resolved against Stripe
  before its local record can be closed. It also runs the owner alerts below.
- The existing daily task reads the last 72 complete UTC hours of RunPod
  serverless billing for the configured RunPod endpoint IDs, even while inference
  is disabled. It never calls worker health, generation or funding endpoints.
  Successful reads reconcile supplier cost records; a failed read reports
  `unknown` and preserves earlier records. Other providers are not treated as
  RunPod costs, and missing cost evidence is not reported as zero spend.
- Stripe refunds and disputes remove the corresponding credit. A negative
  balance prevents new spending. Account deletion waits for settled balances,
  released holds, completed checkouts and closed disputes.
- Request metadata is purged after 30 days. Keep payment/ledger records for
  accounting and disputes; account deletion detaches retained financial rows.
- Use explicit, uniquely referenced `operator_adjustment` ledger entries for
  an operator-funded acceptance test. Never represent a test grant as a payment.
  Revoke the test key and reverse unused test credit after verification.
- Closing `API_TOPUPS_ENABLED` stops new purchases. Closing
  `INFERENCE_ENABLED` stops new generations. Preserve wallets and payment
  reconciliation during an outage and communicate with affected customers.

Passing runtime compatibility checks does not establish security quality.
Evaluate new models against held-out authorized tasks, verify commercial terms,
measure actual throughput and costs, and publish only capabilities that passed.

## Owner alerts

Every 15 minutes the Worker reads the RunPod account once
(`{ myself { clientBalance underBalance } }`, read-only, with `RUNPOD_API_KEY`)
and checks whether the Model API can sell. It emails the owner when sales stop
or are about to stop. Each kind of alert is sent at most once per 24 hours,
and a standing problem is repeated once a day. Every email ends with the
current RunPod balance.

| Email | Sent when |
| --- | --- |
| RunPod balance is low | The balance is below `RUNPOD_ALERT_USD` (blank or unreadable means US$10) |
| RunPod is out of funds | RunPod reports the account under its minimum balance; the subject says when this pauses sales |
| Model sales have stopped | Inference is on but no model can sell. The email lists each model's reason: supplier budget used up, no current budget window (ended, disabled or never opened), cost rule expired or missing, the ten-minute usage hold, or no usable model at all |
| Model sales have stopped, RunPod is out of funds | A RunPod pause stops sales and the day's out-of-funds email has already gone out, so it could not say so. Only one of the two emails is sent for a stop |
| Model sales are back | Sales return after a stop or a RunPod pause. The email names the time a new email about the same stop would wait for |
| Cost rule expires soon / has expired | A configured model's `SUPPLIER_COST_RULES` entry ends within 7 days (one email per rule) |
| Supplier budget ends soon | The current budget window ends within 7 days and no funded window starts when it ends |
| Supplier budget nearly used up | Less than a fifth of the current window's `limit_micro` is left |
| RunPod account cannot be read | An hour of failed reads (a revoked key, an outage or a changed API). With only RunPod-hosted models on sale, the email says sales and top-ups are closed while the read keeps failing |

An unreadable RunPod answer (an error status, a timeout, GraphQL errors, or a
missing or non-boolean `underBalance`) changes nothing. It never sends a paused
or a recovery email. With `INFERENCE_ENABLED` not `true`, no alert runs.
Bookkeeping lives in the `operator_alerts` table. A send
that fails is logged with Cloudflare's message, and the next run tries again.

To turn the alerts on in production:

1. Apply the migration first: `npx wrangler d1 migrations apply bounty-operator-accounts --remote --config wrangler.production.jsonc`.
   `/api/health` reads `operator_alerts`, so a Worker deployed before the
   migration reports 503 `degraded`.
2. In Cloudflare Email Routing, verify the owner's own inbox as a destination
   address. A routing rule such as `support@` is not a destination, and Cloudflare
   refuses mail to it.
3. In `wrangler.production.jsonc`, add the binding
   `"send_email": [{ "name": "ALERT_EMAIL", "destination_address": "<that inbox>" }]`
   and set `vars.ALERT_EMAIL_TO` to the same address. There is no default recipient.
   With the binding but a blank `ALERT_EMAIL_TO`, the watch logs
   `not_configured` and sends nothing. `npm run deploy` refuses a file where only
   one of the two is set, where `ALERT_EMAIL_TO` is not one plain address, or
   where the two addresses are not the same byte for byte: Cloudflare compares
   the recipient with `destination_address` exactly, case included.
4. Keep `vars.RUNPOD_ALERT_USD` (`"10"` unless another threshold is wanted). The
   production `vars` must have the same keys as the template's.
5. Deploy, then read the next `Scheduled cleanup` log line. Its `alerts` field
   shows `runpod`, `balance`, `sales`, and which alerts were `sent` or `held`.
