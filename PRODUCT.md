# Product

<!-- impeccable:product-schema 1 -->

Updated 22 December 2026.

## Platform

Web: a static site built from `web/site` by `scripts/build-site.mjs` and served by a Cloudflare Worker with a D1 database.

## Users

- **Teams about to ship code that holds money**: Solidity protocols, Rust and Substrate chains, zero-knowledge provers and their verifiers, and TypeScript that asks a wallet to sign. They want one person who reads the code, a fixed price and a date.
- **Engineers** who run the free skills, the CLI and the MCP server on their own pull requests.
- **Security researchers** who use the free workbench, the browser tools, the report templates and the bounty board.

## Product purpose

Bounty Operator is a security audit firm of one person, Tradi3. Tradi3 reads the code, writes the tests and answers the messages. Tools do the repeatable part: they check each claim against the lines it cites.

The promise on the site: "I audit smart contracts and prove the bugs I find."

The money comes from private audits. The free tools show how the work is done.

## What is sold

`web/site/offers.mjs` is the source. The home page, `/services`, `/pricing` and the request form print it.

| Offer | Size | Time | Price |
| --- | --- | --- | --- |
| Pull request audit | Up to 1,000 lines | 3 to 5 working days | $4,500 to $7,500 |
| Pre-contest audit | 1,000 to 3,000 lines | 5 to 8 working days | $9,500 to $16,000 |
| Full protocol audit | 1,500 to 5,000+ lines | 2 to 3 weeks | $18,000 to $36,000 |
| Monthly retainer | Up to 25 hours a month | Reply within 24 hours | $6,500 to $10,000 a month |

Every price is fixed before work starts. Every audit includes a check of the fixes.

## How a client starts

- The form on `/contact` posts to `POST /api/audit-request`. The Worker stores the request in D1 and emails it. Requests are deleted after 180 days.
- `audits@bountyoperator.com` for audits, `security@bountyoperator.com` for a vulnerability in the service, `support@bountyoperator.com` for accounts and billing.

## Closed

- **The benchmark** (Paydirt): no longer updated, so it is off the site. The last results and the harness stay under `bench/`. `/benchmark` redirects to `/open-source`.
- **The Model API** (hosted models sold by prepaid credit): no new keys, no top-ups, no requests. `/support#model-api` says how unused credit is refunded. The server keeps the credit records, the refund code and the Stripe webhook.
- **Operator** (US$10 a month): no new subscribers. A running subscription keeps every feature until it is cancelled, and the account panel on `/workbench` is where to cancel it.

## Free and staying free

The MIT skills, the Python CLI, the local and remote MCP servers, the workbench (prompt export, or one hosted review a day on the visitor's own provider key), five browser tools, the report templates and the bounty board.

## Constraints

- Strict CSP: `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self' https://api.github.com https://raw.githubusercontent.com https://openrouter.ai; font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'`. No inline style or script.
- Open core: the methods of `general`, `solidity` and `report` are public. The method of every hosted profile, the Gauntlet stages and the Panel never appear in a public page or in the source.
- The look is in `DESIGN.md`: stone by day, obsidian by night, one acid green light, orange for the bug only.

## Brand commitments

- The name is Bounty Operator. The person is Tradi3, never a legal name. The legal operator is named on `/terms` and `/privacy` only.
- The voice is plain and short: no hype, no hedges, no exclamation marks, no em dashes in running text. A claim links to its public source or is cut.
- No third-party method or skill names in the interface or in marketing. The notices the licences require are on `/licenses`.
- The mark is `b/`.

## Evidence on hand

- Immunefi profile (`https://immunefi.com/profile/Tradi3/`), read 14 December 2026: 67th on the all-time leaderboard, 56th in 2026, Top Ranked, 44 paid reports. Paid duplicates count in that total. Do not headline total earnings.
- Competitions: 2nd of 133 in Firelight, 8th of 65 in Quantus, 15th of 186 in ENS with 17 valid Critical submissions, the most of any researcher there, 24th in Plether.
- Seventeen published findings in `web/site/findings.mjs`, each linked to a public source. The tests hold every quote to the published text.
- Utazora (`https://github.com/utazora/utazora`, called Agent Hub until 29 December 2026), read 30 December 2026: 253 stars, 32 forks, MIT.
- Two saved reviews in `web/public/example.mjs`: Halyard Treasury, a Critical that holds, and Tessera Staking, a Critical that becomes a Medium. Both protocols are invented and labelled so.
- No testimonials, customer logos, user counts or revenue figures are invented or implied.

## Accessibility

WCAG 2.2 AA contrast, 44px touch targets, full keyboard use, a visible focus ring, and motion that is on by default with a pause button in the footer.
