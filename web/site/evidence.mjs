// The published findings the site quotes.
//
// Every string in `test` and `output` is copied from the report it names.
// web/tests/evidence.test.mjs looks each one up in the saved text of that
// report (web/tests/fixtures/published), so a line that was never published
// cannot reach a page. `null` marks a cut between two excerpts.

export const REPORTS = Object.freeze({
  ens: {
    ref: 'T3-011',
    number: 89456,
    source: 'ens-89456.md',
    program: 'ENS',
    severity: 'critical',
    date: '2026-08-19',
    href: 'https://reports.immunefi.com/ens-or-audit-competition/89456-w-a-critical-renewal-route-prices-and-displays-the-normalized-name-but-signs-the-raw-label-so',
    test: [
      "expect(displayedName).toBe(VICTIM)         // what the page shows and prices",
      "expect(`${signedLabel}.eth`).toBe(CRAFTED) // what the wallet actually signs",
    ],
    output: ['Result: 7 tests passed.'],
  },
  plether: {
    ref: 'T3-013',
    number: 99499,
    source: 'plether-99499.md',
    program: 'Plether',
    severity: 'critical',
    date: '2026-11-13',
    href: 'https://reports.immunefi.com/plether/99499-sc-critical-successful-junior-mints-overflow-virtual-share-headroom-and-permanently-freeze-funds',
    test: [
      'assertEq(juniorVault.totalSupply(), type(uint256).max - 999);',
      null,
      'vm.expectRevert(stdError.arithmeticError);',
      'juniorVault.requestRedeem(victimShares, TERMINAL_VICTIM, TERMINAL_VICTIM);',
    ],
    output: ['[PASS] test_SuccessfulMintsPermanentlyFreezeUnrelatedJuniorFunds()'],
  },
  quantus: {
    ref: 'T3-007',
    number: 89347,
    source: 'quantus-89347.md',
    program: 'Quantus',
    severity: 'critical',
    date: '2026-08-18',
    href: 'https://reports.immunefi.com/quantus-or-audit-competition/89347-bc-critical-high-security-accounts-can-be-drained-immediately-via-an-unbounded-tip-on-a-whitel',
    test: [
      'control: direct transfer BLOCKED by high-security whitelist',
      'attack : whitelisted cancel ALLOWED by high-security whitelist',
      'attacker-chosen tip             : 97971843000',
      'victim free balance after       : 1000000000',
    ],
    output: ['test result: ok. 2 passed'],
  },
  base: {
    ref: 'T3-005',
    number: 75354,
    source: 'base-75354.md',
    program: 'Base Azul',
    severity: 'medium',
    date: '2026-04-28',
    href: 'https://reports.immunefi.com/base/75354-bc-medium-hardcoded-10-block-zk-witness-interval-makes-30-block-challenge-proofs-unverifiable',
    test: [
      'Contract journal for a 30-block challenge/nullify proof:',
      'bytes: 32',
      'Official ZK service journal for the same 30-block request:',
      'bytes: 96',
    ],
    output: ['Result: public-input mismatch reproduced.'],
  },
});

/**
 * One finding in the parts every audit finding has, for /services. Copied from
 * report #89347 word for word; `files` pairs a path with what to look at in it.
 */
export const SAMPLE = Object.freeze({
  report: REPORTS.quantus,
  title: 'High-security accounts can be drained immediately via an unbounded tip on a whitelisted call',
  commit: '3b243b870a5442a6e5f443056f67bbba87d472f5',
  wrong: 'A high-security account is supposed to be unable to move funds immediately. Transfers are delayed and a guardian can cancel them. The runtime enforces this on the call only. It never looks at the tip.',
  files: [
    ['runtime/src/lib.rs', 'TxExtension'],
    ['runtime/src/configs/mod.rs', 'is_whitelisted'],
    ['primitives/high-security/src/lib.rs', 'is_call_allowed'],
  ],
  run: 'cargo test -p quantus-runtime --test hs_tip_drain_poc -- --nocapture',
  output: [
    'control: direct transfer BLOCKED by high-security whitelist',
    'attack : whitelisted cancel ALLOWED by high-security whitelist',
  ],
  result: 'test result: ok. 2 passed',
  fix: 'Reject a non-zero tip for high-security origins in `ReversibleTransactionExtension`, or charge tips through the same delayed, cancellable path used for transfers.',
});

/**
 * The site's own example, public/examples/critical-to-medium: a contract and a
 * draft report written to show a check. `claimed` is what the draft says was
 * stolen in its test, `taken` is what that test printed. A square on /systems
 * is `unit` tokens.
 */
export const EXAMPLE = Object.freeze({
  id: 'critical-to-medium',
  claimed: 1_070_000,
  taken: 69_999,
  unit: 10_000,
  href: '/workbench?start=example#workspace',
});

/** Public contest results, checked on the day `VERIFIED` names. Newest standing first. */
export const VERIFIED = '14 December 2026';

/** One wording for the ENS result wherever a page states it. */
export const ENS_RECORD = '17 valid Critical submissions in Immunefi’s ENS competition, the most of 186 researchers';

export const STANDINGS = Object.freeze([
  {
    id: 'firelight',
    program: 'Firelight',
    date: 'August 2026',
    place: 2,
    ordinal: '2nd',
    of: 133,
    href: 'https://immunefi.com/audit-competition/audit-comp-firelight-1/leaderboard/',
  },
  {
    id: 'quantus',
    program: 'Quantus',
    date: 'August 2026',
    place: 8,
    ordinal: '8th',
    of: 65,
    href: 'https://immunefi.com/audit-competition/audit-comp-quantus/leaderboard/',
  },
  {
    id: 'ens',
    program: 'ENS',
    date: 'August 2026',
    place: 15,
    ordinal: '15th',
    of: 186,
    href: 'https://immunefi.com/audit-competition/audit-competition-ens/leaderboard/',
  },
]);
