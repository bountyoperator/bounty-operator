// The four ways to hire the firm. The home page, /services and /pricing print
// these, and the request form on /contact offers them as its first question.
//
// `type` is the form's value for the offer. `hours` is the monthly cap of the
// retainer, which has no length of its own.

/** A time or a price as a page prints it: its last word never stands alone on a line. */
export const tight = (text) => text.replace(/ (?=\w+$)/, '\u00a0');

export const OFFERS = Object.freeze([
  {
    id: 'sprint',
    type: 'pr-diff-review',
    anchor: 'tier-sprint',
    name: 'Pull request audit',
    for: 'One change, reviewed before you merge it',
    size: 'Up to 1,000 lines',
    time: '3 to 5 working days',
    price: 'From $4,500',
    range: '$4,500 to $7,500',
    note: 'Rust and ZK add 25%.',
    includes: [
      'A review of one pinned commit range: a feature, a hook, an oracle change or a hotfix',
      'A runnable test and a suggested patch for every serious finding',
      'One check of your fixes before you merge',
    ],
    href: '/contact?type=pr-diff-review',
  },
  {
    id: 'pre-contest',
    type: 'bounty-readiness',
    anchor: 'pre-contest',
    name: 'Pre-contest audit',
    for: 'Before a public contest or bounty opens',
    size: '1,000 to 3,000 lines',
    time: '5 to 8 working days',
    price: 'From $9,500',
    range: '$9,500 to $16,000',
    includes: [
      'A search for the kinds of bugs contest researchers go for first',
      'A review of your scope, exclusions, severity table and known issues',
      'Runnable tests, suggested patches and one check of your fixes',
    ],
    href: '/contact?type=bounty-readiness',
  },
  {
    id: 'core',
    type: 'smart-contract-audit',
    anchor: 'tier-core',
    name: 'Full protocol audit',
    for: 'Everything in scope, in Solidity, Rust or TypeScript',
    size: '1,500 to 5,000+ lines',
    time: '2 to 3 weeks',
    price: 'From $18,000',
    range: '$18,000 to $36,000',
    note: 'Rust and ZK up to $45,000. Several repositories take 3 to 4 weeks.',
    includes: [
      'A written threat model (who could attack the protocol, and how), and tests for the rules that must always hold',
      'Tests you can run, each next to a normal run so you can see the difference, and suggested patches',
      'A full second audit of your fixes, and a PDF report',
    ],
    href: '/contact?type=smart-contract-audit',
  },
  {
    id: 'retainer',
    type: 'security-retainer',
    anchor: 'tier-retainer',
    name: 'Monthly retainer',
    for: 'For teams that release often',
    size: 'Up to 25 hours a month',
    time: 'Reply within 24 hours',
    hours: 25,
    price: 'From $6,500 / month',
    range: '$6,500 to $10,000 a month',
    note: 'Two-month minimum. I take on two or three teams at a time.',
    includes: [
      'Reviews of your releases and pull requests, within the monthly hours',
      'New tests as the code grows',
      'Design questions answered before you build',
    ],
    href: '/contact?type=security-retainer',
  },
]);
