// Tradi3's public contests and published findings. /work prints both lists, and
// /services links to single findings in them.
//
// Checked on 14 December 2026 against the public leaderboards and, on
// 22 December 2026, figure by figure against the published report or write-up
// of each finding. Read the source again before changing a number.
//
// Two figures are easy to misread:
//   T3-012  11,314.99 USDG is one round. The three-round run used a larger
//           pool and measured the loss of the existing depositor.
//   T3-015  40,242,497.51 USDG is the difference from the control run.

/** The severities, worst first, with the word each page prints. */
export const SEVERITIES = Object.freeze([
  { id: 'critical', label: 'Critical' },
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
  { id: 'insight', label: 'Insight' },
]);

export const PROFILES = Object.freeze({
  immunefi: 'https://immunefi.com/profile/Tradi3/',
  sherlock: 'https://audits.sherlock.xyz/watson/Tradi3',
  cantina: 'https://cantina.xyz/u/Tradi3',
});

/** Immunefi's own report of a contest: the file its contest page links as "Findings Report". */
export const PDFS = Object.freeze({
  ens: { label: 'ENS report, PDF', href: 'https://drive.google.com/file/d/1jP3gGeNncDjWeiL-HnY7_BVS2UDNZA7q/view' },
  quantus: { label: 'Quantus report, PDF', href: 'https://drive.google.com/file/d/1nkbbskKShIMSNZ7mJOL7cKLgKcGX3mf9/view' },
});

/** `counts` are valid reports as the platform credits them, paid duplicates included. Newest first. */
export const COMPETITIONS = Object.freeze([
  {
    id: 'plether',
    name: 'Plether',
    platform: 'Immunefi',
    date: '2026-11',
    place: '24th',
    counts: { critical: 3, high: 6, medium: 1, low: 3, insight: 2 },
    what: 'A perpetuals exchange with a shared deposit vault',
    links: [
      { label: 'Leaderboard', href: 'https://immunefi.com/audit-competition/plether/leaderboard' },
      { label: '15 reports', href: 'https://reports.immunefi.com/plether' },
    ],
  },
  {
    id: 'ens',
    name: 'ENS',
    platform: 'Immunefi',
    date: '2026-08',
    place: '15th',
    of: 186,
    counts: { critical: 17, high: 1, medium: 4, low: 1, insight: 1 },
    what: 'The ENS web apps, 137,845 lines of TypeScript',
    links: [
      { label: 'Leaderboard', href: 'https://immunefi.com/audit-competition/audit-competition-ens/leaderboard/' },
      { label: '20 of the 24 reports', href: 'https://reports.immunefi.com/ens-or-audit-competition' },
    ],
  },
  {
    id: 'firelight',
    name: 'Firelight',
    platform: 'Immunefi',
    date: '2026-08',
    place: '2nd',
    of: 133,
    counts: { high: 2 },
    what: 'Cover against DeFi losses, with claims approved by a multisig',
    links: [{ label: 'Leaderboard', href: 'https://immunefi.com/audit-competition/audit-comp-firelight-1/leaderboard/' }],
  },
  {
    id: 'quantus',
    name: 'Quantus',
    platform: 'Immunefi',
    date: '2026-08',
    place: '8th',
    of: 65,
    counts: { critical: 1, high: 1 },
    what: 'A blockchain written in Rust and its payment app',
    links: [{ label: 'Leaderboard', href: 'https://immunefi.com/audit-competition/audit-comp-quantus/leaderboard/' }],
  },
  {
    id: 'metric',
    name: 'Metric',
    platform: 'Sherlock',
    date: '2026-07',
    place: '24th',
    counts: { medium: 3 },
    what: 'A trading pool that takes its prices from oracles',
    links: [{ label: 'Sherlock profile', href: PROFILES.sherlock }],
  },
  {
    id: 'morpho-midnight',
    name: 'Morpho Midnight',
    platform: 'Cantina',
    date: '2026-06',
    counts: { low: 1 },
    what: 'A lending market where one transaction can hold several actions',
    links: [{ label: 'Contest', href: 'https://cantina.xyz/competitions/4679e0fa-85f7-4ea5-8827-ee6c70bdee6b' }],
  },
  {
    id: 'stableswap-hooks',
    name: 'StableSwap Hooks',
    platform: 'Cantina',
    date: '2026-05',
    place: '58th',
    of: 269,
    counts: { high: 1, medium: 1 },
    what: 'A stablecoin pool built on Uniswap v4',
    links: [{ label: 'Leaderboard', href: 'https://cantina.xyz/competitions/e55ee7b9-6c99-42f8-8338-39f3dd134ef3/leaderboard' }],
  },
  {
    id: 'base-azul',
    name: 'Base Azul',
    platform: 'Immunefi',
    date: '2026-04',
    place: '53rd',
    counts: { medium: 1 },
    what: 'Zero-knowledge proofs for the Base chain',
    links: [
      { label: 'Leaderboard', href: 'https://immunefi.com/audit-competition/audit-comp-base-azul/leaderboard/' },
      {
        label: 'Report',
        href: 'https://reports.immunefi.com/base/75354-bc-medium-hardcoded-10-block-zk-witness-interval-makes-30-block-challenge-proofs-unverifiable',
      },
    ],
  },
]);

/** The kinds of code the list on /work filters by. */
export const DOMAINS = Object.freeze([
  { id: 'defi-evm', label: 'DeFi' },
  { id: 'rust-chain', label: 'Rust' },
  { id: 'zk-l2', label: 'ZK' },
  { id: 'wallets-web', label: 'Wallets' },
]);

/** Worst first, then newest first. `impact` states what the test measured. */
export const FINDINGS = Object.freeze([
  {
    ref: 'T3-012',
    severity: 'critical',
    date: '2026-11-14',
    program: 'Plether',
    domain: 'defi-evm',
    code: 'Solidity, vault accounting',
    title: 'A rebate was left out of the share price',
    impact:
      'Shares were too cheap while a trade was open, so someone could join right before it closed and take value from the people already in. One round made 11,314.99 USDG. In a separate run, three rounds cost the existing depositor 72,731.20 USDG.',
    links: [
      {
        label: 'Report #99526',
        href: 'https://reports.immunefi.com/plether/99526-sc-critical-vpi-rebate-reserve-is-left-out-of-junior-nav-although-its-clawback-is-guaranteed-so-an-lp-entry-timed-before-the-close-takes-the-incumbents-principal',
      },
    ],
  },
  {
    ref: 'T3-013',
    severity: 'critical',
    date: '2026-11-13',
    program: 'Plether',
    domain: 'defi-evm',
    code: 'Solidity, ERC-4626 vault',
    title: 'Small deposits jammed the vault shut',
    impact:
      'Each time the vault converts between shares and money, it needs room for 1,000 more shares. Nothing stopped deposits from using up that room, and 112.78 USDG of them froze 271,748.73 USDG that belonged to someone else.',
    links: [
      {
        label: 'Report #99499',
        href: 'https://reports.immunefi.com/plether/99499-sc-critical-successful-junior-mints-overflow-virtual-share-headroom-and-permanently-freeze-funds',
      },
    ],
  },
  {
    ref: 'T3-014',
    severity: 'critical',
    date: '2026-11-02',
    program: 'Plether',
    domain: 'defi-evm',
    code: 'Solidity, vault accounting',
    title: 'A refundable charge was counted as income',
    impact:
      'Depositors who left early took a share of money that was due back to a trader, and the ones who stayed paid the refund. Eight rounds cost them 1,338.14 USDG.',
    links: [
      {
        label: 'Report #97621',
        href: 'https://reports.immunefi.com/plether/97621-sc-critical-refundable-vpi-sits-in-junior-nav-so-an-lp-exit-settled-before-the-close-leaves-the-remaining-lps-funding-the-rebate',
      },
    ],
  },
  {
    ref: 'T3-011',
    severity: 'critical',
    date: '2026-08-19',
    program: 'ENS',
    domain: 'wallets-web',
    code: 'TypeScript, name handling',
    title: 'The wallet signed a different name than the page showed',
    impact:
      'A renewal page showed the clean name and its price, but the wallet signed the raw text from the link. An invisible character in that link sent the payment to an attacker’s copy of the name.',
    links: [
      {
        label: 'Report #89456',
        href: 'https://reports.immunefi.com/ens-or-audit-competition/89456-w-a-critical-renewal-route-prices-and-displays-the-normalized-name-but-signs-the-raw-label-so',
      },
      { label: 'ENS report, pages 27 and 28', href: PDFS.ens.href },
    ],
  },
  {
    ref: 'T3-007',
    severity: 'critical',
    date: '2026-08-18',
    program: 'Quantus',
    domain: 'rust-chain',
    code: 'Rust, Substrate runtime',
    title: 'A locked account could be emptied through the tip',
    impact:
      'High-security accounts delay their transfers so a guardian can stop a thief. The check read the call and ignored the tip, which left at once: 99% of the balance in one transaction. Immunefi’s PDF of the contest lists it under another number, 88609.',
    links: [
      {
        label: 'Report #89347',
        href: 'https://reports.immunefi.com/quantus-or-audit-competition/89347-bc-critical-high-security-accounts-can-be-drained-immediately-via-an-unbounded-tip-on-a-whitel',
      },
      { label: 'Quantus report, pages 18 and 19', href: PDFS.quantus.href },
    ],
  },
  {
    ref: 'T3-017',
    severity: 'high',
    date: '2026-11-16',
    program: 'Plether',
    domain: 'defi-evm',
    code: 'Solidity, price oracle',
    title: 'An ordinary weekend blocked every exit for 33 hours',
    impact:
      'A price last refreshed on Wednesday was too old by Saturday, and the refresh itself was refused as well. Closes, liquidations and pool settlement all failed. Bad debt ended 26.1 times higher than in the control run.',
    links: [
      {
        label: 'Report #100034',
        href: 'https://reports.immunefi.com/plether/100034-sc-high-unpaid-mark-refresh-plus-a-frozen-regime-longer-than-fadmaxstaleness-hard-reverts-every-close-liquidation-lp-settlement-and-the-mark-refresh-itself-for-33-h-on-a-normal-weekend-with-no',
      },
    ],
  },
  {
    ref: 'T3-015',
    severity: 'high',
    date: '2026-11-14',
    program: 'Plether',
    domain: 'defi-evm',
    code: 'Solidity, payout order',
    title: 'A rescue payment stayed on the books after it was spent',
    impact:
      'The leftover entry was settled from later trading revenue. Senior depositors got 40,242,497.51 USDG more than in the control run, and Junior depositors were left with nothing.',
    links: [
      {
        label: 'Report #99574',
        href: 'https://reports.immunefi.com/plether/99574-sc-high-a-leftover-recapitalization-intent-is-settled-against-later-trading-revenue-and-paid-to-senior-above-its-high-water-mark',
      },
    ],
  },
  {
    ref: 'T3-016',
    severity: 'high',
    date: '2026-11-12',
    program: 'Plether',
    domain: 'defi-evm',
    code: 'Solidity, fee formula',
    title: 'A closing fee with no limit just above zero',
    impact:
      'The fee was waived only when the pool’s depth was exactly zero. From the same starting point, one trader got 2,989.00 USDG back by closing first, and nothing by closing second.',
    links: [
      {
        label: 'Report #99208',
        href: 'https://reports.immunefi.com/plether/99208-sc-high-close-vpi-is-waived-only-at-exactly-zero-net-depth-so-just-above-zero-an-ordinary-close-takes-the-trader-s-whole-collateral-and-the-order-of-closes-decides-who-loses-it',
      },
    ],
  },
  {
    ref: 'T3-008',
    severity: 'high',
    date: '2026-08-25',
    program: 'Quantus',
    domain: 'rust-chain',
    code: 'Rust node and Flutter app',
    title: 'The shop app said paid before the payment was final',
    impact:
      'It showed Payment Received as soon as a payment was queued. The payer replaced that payment with a different one, and the shop’s screen still said paid.',
    links: [
      {
        label: 'Report #90460',
        href: 'https://reports.immunefi.com/quantus-or-audit-competition/90460-w-a-high-quantus-pos-accepts-a-replaceable-pool-transaction-as-payment-before-execution',
      },
      { label: 'Quantus report, pages 87 and 88', href: PDFS.quantus.href },
    ],
  },
  {
    ref: 'T3-010',
    severity: 'high',
    date: '2026-08-14',
    program: 'Firelight',
    domain: 'wallets-web',
    code: 'Solidity, Safe multisig',
    title: 'A signed approval that also fitted a bigger loss',
    impact:
      'The approval didn’t say which version had been reviewed, so a signature given for a 100-unit loss also paid a 900-unit one.',
    links: [
      {
        label: 'Report #88618',
        href: 'https://reports.immunefi.com/firelight-sep.2026-or-audit-competition/88618-sc-high-assessment-approval-can-execute-a-replacement-loss-schedule-the-risk-consortium-never',
      },
      { label: 'Test', href: 'https://gist.github.com/krutftw/cea459673576c9cc4f99d996057e3031' },
    ],
  },
  {
    ref: 'T3-009',
    severity: 'high',
    date: '2026-08-12',
    program: 'Firelight',
    domain: 'defi-evm',
    code: 'Solidity, solvency',
    title: 'The same collateral was promised twice',
    impact:
      'New cover counted collateral that was still owed to last period’s claims. In the test the new claim got nothing, and with a safety buffer of 100 units it got a tenth.',
    links: [
      {
        label: 'Report #88281',
        href: 'https://reports.immunefi.com/firelight-sep.2026-or-audit-competition/88281-sc-high-coverorderallocator-reuses-collateral-still-backing-previous-period-claims-leaving-new',
      },
    ],
  },
  {
    ref: 'T3-006',
    severity: 'high',
    date: '2026-05-08',
    program: 'StableSwap Hooks',
    domain: 'defi-evm',
    code: 'Solidity, Uniswap v4 hook',
    title: 'ETH went out before the books were updated',
    impact:
      'A withdrawal sent the ETH first and lowered the reserves after, so a swap in between used the old numbers. It bought 9,999 ETH for 10,002.99 tokens instead of 100,473.38.',
    links: [
      { label: 'Contest', href: 'https://cantina.xyz/competitions/e55ee7b9-6c99-42f8-8338-39f3dd134ef3/leaderboard' },
      { label: 'Test', href: 'https://github.com/krutftw/audit-portfolio/blob/main/findings/RemoveLiquidityReentrancyPoC.t.sol' },
    ],
  },
  {
    ref: 'T3-002',
    severity: 'medium',
    date: '2026-07',
    program: 'Metric',
    domain: 'defi-evm',
    code: 'Solidity, price guard',
    title: 'A speed limit that reset on every swap',
    impact:
      'The pool limits how far a price moves in one block, but every swap started the count again. Ten small steps moved the price 9.37% under a 1% limit and took 10,340.88 tokens from the pool.',
    links: [{ label: 'Sherlock profile', href: PROFILES.sherlock }],
  },
  {
    ref: 'T3-003',
    severity: 'medium',
    date: '2026-07',
    program: 'Metric',
    domain: 'defi-evm',
    code: 'Solidity, price maths',
    title: 'Rounding that cut a price almost in half',
    impact:
      'The price of one token in another was cut to eight decimals, which left a single digit. In one swap a trader took 47.83% of a depositor’s funds, worth $5,955.77.',
    links: [{ label: 'Sherlock profile', href: PROFILES.sherlock }],
  },
  {
    ref: 'T3-004',
    severity: 'medium',
    date: '2026-07',
    program: 'Metric',
    domain: 'defi-evm',
    code: 'Solidity, Pyth prices',
    title: 'A very cheap token was priced 5.48% too low',
    impact:
      'Oracle prices were cut to eight decimals, too few for a token worth a ten-millionth of a dollar. A trader bought 1,058 USDC worth of it for 1,002.10, and the depositor lost 5.28%.',
    links: [{ label: 'Sherlock profile', href: PROFILES.sherlock }],
  },
  {
    ref: 'T3-005',
    severity: 'medium',
    date: '2026-04-28',
    program: 'Base Azul',
    domain: 'zk-l2',
    code: 'Rust prover and Solidity',
    title: 'The prover sent three block roots and the contract accepts one',
    impact:
      'The contract checks one block root for every 30 blocks, and the official prover sent one for every 10. No proof it built could pass, so a wrong result couldn’t be challenged with it.',
    links: [
      {
        label: 'Report #75354',
        href: 'https://reports.immunefi.com/base/75354-bc-medium-hardcoded-10-block-zk-witness-interval-makes-30-block-challenge-proofs-unverifiable',
      },
      { label: 'Test', href: 'https://gist.github.com/krutftw/4cced8aa9a16f46c3253f4c82d70596e' },
    ],
  },
  {
    ref: 'T3-001',
    severity: 'low',
    date: '2026-06',
    program: 'Morpho Midnight',
    domain: 'defi-evm',
    code: 'Solidity, callbacks',
    title: 'A minimum that was checked too early',
    impact:
      'The buyer asked for at least 100 units, and the check ran before a loss in the same transaction was applied. The buyer ended up with 30.60.',
    links: [
      { label: 'Contest', href: 'https://cantina.xyz/competitions/4679e0fa-85f7-4ea5-8827-ee6c70bdee6b' },
      { label: 'Test', href: 'https://gist.github.com/krutftw/0545d4660a73f661cca91292ad56b5ed' },
    ],
  },
]);

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2026-08-19" and "2026-08" both read "August 2026". */
export function monthOf(date) {
  const [year, month] = date.split('-');
  return `${MONTHS[Number(month) - 1]} ${year}`;
}

/** The finding with this reference, or an error at build time. */
export function finding(ref) {
  const found = FINDINGS.find((entry) => entry.ref === ref);
  if (!found) throw new Error(`No published finding ${ref}.`);
  return found;
}

/** Where a finding is on /work. */
export const findingHref = (ref) => `/work#${ref.toLowerCase()}`;
