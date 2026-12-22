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
      'victim free balance before      : 100000000000',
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
      'roots: 1',
      'Official ZK service journal for the same 30-block request:',
      'roots: 3',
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
 * What a bug has to pass before a client reads it, on /systems, answered for
 * report #89347. `from` is where the published text says so, word for word.
 */
export const PROVEN = Object.freeze({
  report: REPORTS.quantus,
  before: 100_000_000_000,
  after: 1_000_000_000,
  checks: [
    {
      ask: 'Can someone really do it?',
      answer: 'Yes. A thief with the account’s key could do it in one transaction, without anyone else’s approval.',
      from: ['An attacker who compromises account keys', 'in one extrinsic', 'no guardian signature, and no privileged role'],
    },
    {
      ask: 'Is it in the version that ships?',
      answer: 'Yes. I ran the attack on the exact commit the team put up for audit.',
      from: ['at commit `3b243b870a5442a6e5f443056f67bbba87d472f5`'],
    },
    {
      ask: 'Was it built that way on purpose?',
      answer: 'No. Their own README says a thief with the key can’t steal the funds immediately.',
      from: ['cannot disable protections to steal funds immediately'],
    },
    {
      ask: 'How much could be lost?',
      answer: 'In my test, 99% of the account’s balance. A normal transfer from the same account was blocked.',
      from: ['victim free balance before : 100000000000', 'victim free balance after : 1000000000', 'control: direct transfer BLOCKED by high-security whitelist'],
    },
    {
      ask: 'How urgent is it?',
      answer: 'It’s a Critical. The money leaves at once, so the guardian has nothing to cancel.',
      from: ['**Report severity:** Critical', 'There is no delay, no pending transfer, and nothing for the guardian to cancel.'],
    },
  ],
});

/**
 * The site's own example, public/examples/critical-to-medium: a contract and a
 * draft report written to show a check. `claimed` is what the draft says was
 * stolen in its test, `taken` is what that test printed. A bead on /systems
 * is `unit` tokens.
 */
export const EXAMPLE = Object.freeze({
  id: 'critical-to-medium',
  claimed: 1_070_000,
  taken: 69_999,
  unit: 10_000,
  href: '/workbench?start=example#workspace',
});

/** The day the public leaderboards and profiles were read. */
export const VERIFIED = '14 December 2026';
