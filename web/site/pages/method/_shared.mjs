// Shared data and helpers for the method and landing pages.
//
// This module has no default export, so the generator treats it as a helper.
// Method facts (the twelve checks, the gauntlet stages, the verdict words)
// are written at one depth: what each check asks, why reports fail it and
// the verdict it leads to; for a stage, its name, its question and the names
// of what it outputs. How a check or a stage is executed is the hosted
// product. It is not described on any page and does not belong in this file.

import {
  attrs,
  breadcrumbs,
  chip,
  closingBand,
  cx,
  html,
  icon,
  inline,
  link,
  statusChip,
  verdictChip,
} from '../../components.mjs';
import { PROVIDERS } from '../../../public/providers.mjs';

export const LASTMOD = '2026-12-22';
export const STYLES = ['/css/landing.css'];

const PROVIDER_LABELS = PROVIDERS.map((provider) => provider.label);
/** Every provider a review runs on, as a sentence names them: "A, B or C". */
export const PROVIDER_LIST = `${PROVIDER_LABELS.slice(0, -1).join(', ')} or ${PROVIDER_LABELS.at(-1)}`;

/** Opens the workbench with a review profile selected. */
export function workbenchLink(profileId) {
  return profileId ? `/workbench?profile=${profileId}#workspace` : '/workbench#workspace';
}

/**
 * Tradi3's results on Immunefi's public leaderboards, read on 8 October 2026
 * (ENS and Firelight again on 9 October 2026): Firelight 2nd of 133 (the last
 * rank on the board; two more rows are disqualified entries and are not
 * counted); Quantus 8th of 65; ENS 15th of 186. ENS credits 23 valid
 * submissions: 1 Chief and 22 duplicates
 * (17 Critical, 1 High, 4 Medium, 1 Low), plus 1 separate Insight. 17 valid
 * Critical submissions is the most on that board; the next count is 14.
 *
 * One wording everywhere. A short proof line says "17 valid Critical
 * submissions in Immunefi's ENS contest, the most of 186 researchers", or
 * the same fact in the line's own shape. The full breakdown is in README.md
 * and PRODUCT.md. Re-read a leaderboard before changing a number.
 */
export const LEADERBOARDS = {
  firelight: 'https://immunefi.com/audit-competition/audit-comp-firelight-1/leaderboard/',
  quantus: 'https://immunefi.com/audit-competition/audit-comp-quantus/leaderboard/',
  ens: 'https://immunefi.com/audit-competition/audit-competition-ens/leaderboard/',
};

/**
 * Tradi3's public Immunefi profile, read in a browser on 14 December 2026
 * (Immunefi's bot check stops a script): the badge reads "Top Ranked", the
 * all-time rank is 67th, and the profile counts 44 published paid reports.
 *
 * The rank is recomputed daily, so every sentence that gives it gives the day
 * it was read. Re-read the profile before changing `rank` or `badge`, and
 * change `readOn` with them.
 */
export const IMMUNEFI = {
  profile: 'https://immunefi.com/profile/Tradi3/',
  badge: 'Top Ranked',
  rank: '67th',
  readOn: '14 December 2026',
};

/** "67th on Immunefi's all-time leaderboard on 14 December 2026": the one wording of the rank. */
export const ALL_TIME_RANK = `${IMMUNEFI.rank} on Immunefi’s all-time leaderboard on ${IMMUNEFI.readOn}`;

/**
 * The FAQ entry for a Claude Max or Team subscriber, on /pricing and
 * /your-model-your-key. Every figure is from Anthropic's help article
 * "Monthly API credits for Max and Team plans", dated 7 October 2026 and read
 * on 9 October 2026: the credits cover the Claude API, are spent before
 * purchased credits, can be claimed after seven days on the plan, and are not
 * offered on Free, Pro or Enterprise. Read the article again before changing
 * a number.
 */
export const CLAUDE_CREDITS_FAQ = {
  id: 'claude-plan-credits',
  q: 'I am on Claude Max or Team. Do I have to buy API credit as well?',
  a: html`<p>Since October 2026 those plans include monthly credits for the Claude API: US$100 on Max 5x, US$200 on Max 20x, and up to US$500 pooled on Team. Link a Claude Console organization in the billing settings on claude.ai, create an API key in it, and reviews on that key draw on those credits first. New subscribers can claim them after seven days on the plan. Free, Pro and Enterprise plans are not eligible. The terms are in ${link({ label: 'Anthropic’s article on the credits', href: 'https://support.claude.com/en/articles/17154008-monthly-api-credits-for-max-and-team-plans', external: true })}.</p><p>If Claude blocks a review, see <a class="link" href="/guide#model-refuses">When the model refuses</a>.</p>`,
};

/** The record claim, at the depth PUBLIC-METHOD.md allows: the count, the platforms, wins and closures. One wording on every page. */
export const RECORD_CLAIM = 'Twelve checks from 105 real case files across five platforms, the paid ones and the closed ones.';

// ---------------------------------------------------------------------------
// The verdict vocabulary
// ---------------------------------------------------------------------------

export const VERDICTS = [
  { id: 'submit', meaning: 'The code and the proof back every claim that matters. File it.' },
  { id: 'rewrite-then-submit', meaning: 'The bug is real, but the draft gets its severity, impact, conditions or fix wrong.' },
  { id: 'prove-first', meaning: 'The test doesn’t show the claimed damage on the real code yet. One piece is missing.' },
  { id: 'hold-duplicate', meaning: 'A known issue, an audit, a branch or a report of your own already has the same cause or the same fix.' },
  { id: 'drop', meaning: 'The code doesn’t do what the report says, it was built to work this way, or the rules exclude it.' },
];

// ---------------------------------------------------------------------------
// The twelve checks
// ---------------------------------------------------------------------------

/**
 * asks:  the one question the check asks.
 * why:   why reports fail it. Two sentences, true of any program.
 * leads: verdict ids, or { label } where the check does not map to a verdict word.
 */
export const CHECKS = [
  {
    n: 1,
    name: 'Actor trace',
    asks: 'Who does each step of the attack, and who picks the values that matter?',
    why: 'A program pays for what an ordinary attacker can do. If an owner, an operator or the victim has to do the deciding step, the report gets closed, even if the code really is wrong.',
    leads: ['drop'],
  },
  {
    n: 2,
    name: 'Own-verdict reversal',
    asks: 'If you dropped this before or lowered its severity, what new evidence answers each reason you wrote down?',
    why: 'It’s easy to talk yourself back into a finding you already dropped. Without new evidence, it gets closed for the reason in your own notes.',
    leads: [{ label: 'Earlier verdict stands' }],
  },
  {
    n: 3,
    name: 'Design intent and counterfactual',
    asks: 'Did the project mean it to work this way, and does the bug do anything the normal path can’t?',
    why: 'If the project documented the behaviour, tested it or added it as a fix, the report is closed as intended. If the normal path ends in the same place, the test hasn’t shown a loss.',
    leads: ['drop'],
  },
  {
    n: 4,
    name: 'Literal impact and exclusion fit',
    asks: 'Do the rules exclude this kind of bug, and can you prove every part of the impact you picked?',
    why: 'Triagers read the exclusions first, then the impact word by word. One exclusion that fits ends the report, and one part you can’t prove lowers the severity.',
    leads: ['drop', 'rewrite-then-submit'],
  },
  {
    n: 5,
    name: 'Asset and version binding',
    asks: 'Is the code you cite in scope, and is it the version that’s live?',
    why: 'A bug in a branch, a copy or an old release isn’t in the code the program pays for. A test on another version says nothing about the live one.',
    leads: ['drop', 'prove-first'],
  },
  {
    n: 6,
    name: 'Prior-art sweep',
    asks: 'Is there already a known issue, audit note, branch or pull request with the same cause or the same fix?',
    why: 'Duplicates are judged on the cause and the fix. Better wording or a stronger test doesn’t help if someone wrote the cause down first.',
    leads: ['hold-duplicate'],
  },
  {
    n: 7,
    name: 'Own-report family',
    asks: 'If you leave out the file and the function, is this the same broken rule you’ve already reported to this program?',
    why: 'Two reports about one broken rule count as one finding, and the later one gets closed. New evidence belongs in the report you already filed.',
    leads: ['hold-duplicate'],
  },
  {
    n: 8,
    name: 'Executed end-state proof',
    asks: 'Does your test end by checking the damage itself, on the project’s real code, with the command and output in the report?',
    why: 'A test that shows the bug and only describes the loss doesn’t prove the loss. If the triager can’t run it or read it in the report, it counts as no proof.',
    leads: ['prove-first'],
  },
  {
    n: 9,
    name: 'Production reachability',
    asks: 'Can public calls take the live contract to every state your test sets up?',
    why: 'A test can set up any state it likes. If nobody can get the live contract there, the report is closed as not exploitable.',
    leads: ['prove-first'],
  },
  {
    n: 10,
    name: 'Severity against the written scale',
    asks: 'Which row of the program’s own table does your test reach, after the project has done everything it can to recover?',
    why: 'Severity is read straight from the program’s table. If you claim more than you measured, or the project can undo the loss, it gets lowered.',
    leads: ['rewrite-then-submit'],
  },
  {
    n: 11,
    name: 'Submission integrity',
    asks: 'Does the report on the platform match your draft, with the same proof, severity and impact?',
    why: 'The triager only sees what the platform saved. An empty proof field, or a form that disagrees with the text, closes a real finding.',
    leads: ['rewrite-then-submit'],
  },
  {
    n: 12,
    name: 'Private-duplicate clock',
    asks: 'How soon would someone else find it, given how small the fix is and how old and central the code is?',
    why: 'Other people file in private, so a clean search doesn’t tell you who’s ahead of you. Easy bugs in old, central code get found more than once, and the later reports are closed as duplicates.',
    leads: [{ label: 'Sets a filing deadline' }],
  },
];

/** Check number -> its question in a few words: the list on /systems, and the headings on /method. */
export const QUESTIONS = Object.freeze({
  1: 'Can an ordinary attacker do every step?',
  2: 'Did I drop this before, and what has changed?',
  3: 'Did the project mean it to work this way?',
  4: 'Do the rules exclude this kind of bug?',
  5: 'Is it in the version that is live?',
  6: 'Is it already known?',
  7: 'Have I already reported it?',
  8: 'Does the test show the damage itself?',
  9: 'Can the live contract ever get into this state?',
  10: 'Which row of the severity table fits?',
  11: 'Did the contest platform save the whole report?',
  12: 'How soon would someone else find it?',
});

/** The one line that sits under the checks wherever they are listed. */
export const CHECKS_RUN_LINE = 'The executable version of each check runs inside the gauntlet.';

/** That line, with "the gauntlet" linked to its page. */
export function checksRunLine({ className = 'link' } = {}) {
  const [before, after] = CHECKS_RUN_LINE.split('the gauntlet');
  return html`${before}<a${attrs({ class: className })} href="/gauntlet">the gauntlet</a>${after}`;
}

// ---------------------------------------------------------------------------
// The gauntlet: eight stages, in this order
// ---------------------------------------------------------------------------

export const STAGES = [
  {
    n: 1,
    id: 'scope',
    name: 'Scope',
    decides: 'Is the code in scope and live, do the rules exclude this kind of bug, and can you prove every part of the impact you picked?',
    outputs: ['Binding table', 'Exclusion matches', 'Impact row, clause by clause'],
    checks: [4, 5],
  },
  {
    n: 2,
    id: 'provenance',
    name: 'Provenance',
    decides: 'Who does each step, did the project mean it to work this way, does the bug add anything to the normal path, and can the live contract get into that state?',
    outputs: ['Actor table', 'Intent evidence', 'Counterfactual', 'Preconditions'],
    checks: [1, 3, 9],
  },
  {
    n: 3,
    id: 'prior-art',
    name: 'Prior art',
    decides: 'Does a known issue, an audit, a team branch or one of your own reports have the same cause or the same fix?',
    outputs: ['Root-cause fingerprint', 'Matches', 'The duplicate clock'],
    checks: [6, 7, 12],
  },
  {
    n: 4,
    id: 'poc',
    name: 'Proof',
    decides: 'Does the test run the project’s real code all the way, and end by measuring the damage?',
    outputs: ['Step table: executed, mocked or narrated', 'End-state assertion', 'Measured loss'],
    checks: [8],
  },
  {
    n: 5,
    id: 'severity',
    name: 'Severity',
    decides: 'What is the highest row of the program’s table that the test fully reaches?',
    outputs: ['The tier to claim', 'The one fact that moves it'],
    checks: [10],
  },
  {
    n: 6,
    id: 'triage',
    name: 'Triager',
    decides: 'Which one sentence would a triager close this with, and does the first paragraph already answer it?',
    outputs: ['Ranked rejection reasons', 'The draft sentence that triggers each'],
    checks: [],
  },
  {
    n: 7,
    id: 'report',
    name: 'Report',
    decides: 'Do the claims follow from the code, is the proof in the report, do the form and the text agree, and does it say what wasn’t tested?',
    outputs: ['Claims table', 'The rewritten report'],
    checks: [11],
  },
  {
    n: 8,
    id: 'verdict',
    name: 'Verdict',
    decides: 'Which of the five verdicts does the report get?',
    outputs: ['One of five verdicts', 'The blocker', 'The quickest way to fix it', 'A filing deadline'],
    checks: [],
  },
];

/** The head of the invented gauntlet run shown on /gauntlet and quoted on /method. */
export const GAUNTLET_EXAMPLE = {
  verdict: 'prove-first',
  headline:
    'The seizure bug is in the code. The proof reads the return value of `liquidate` on a mock oracle; the impact row names the borrower’s collateral.',
  counts: { critical: 0, high: 1, medium: 0, hardening: 1, 'checked-safe': 3 },
};

// ---------------------------------------------------------------------------
// Page furniture
// ---------------------------------------------------------------------------

/**
 * The page head, printed on the field: breadcrumbs, the H1 with an optional
 * chip under it (an Operator feature), the lede, actions and an optional aside. With an aside the hero is two columns from 64em.
 */
export function pageHero({ trail, chip, title, lede, actions, note, aside, after, stickyText = false } = {}) {
  return html`
<section class="${cx('page-head', 'page-field', 'lp-hero', 'wrap', aside && 'lp-hero--split')}">
  ${breadcrumbs(trail)}
  <div class="lp-hero__grid">
    <div class="${cx('page-head__text', 'lp-hero__text', stickyText && 'lp-hero__text--sticky')}">
      <h1>${title}</h1>
      ${chip && html`<p>${chip}</p>`}
      <p class="lede">${lede}</p>
      ${actions && html`<div class="cluster page-head__actions">${actions}</div>`}
      ${note && html`<p class="fine">${note}</p>`}
${after && html`      ${after}`}
    </div>
    ${aside && html`<div class="lp-hero__aside">${aside}</div>`}
  </div>
</section>`;
}

/** Tradi3's linked rank and results. The only proof the site shows. */
export function proofLine() {
  return html`<p class="proofline">${icon('shield')}<span>Built by Tradi3, ${link({ label: ALL_TIME_RANK, href: IMMUNEFI.profile, external: true })}: ${link({
    label: '2nd of 133 in the Firelight competition',
    href: LEADERBOARDS.firelight,
    external: true,
  })}, ${link({ label: '8th of 65 in Quantus', href: LEADERBOARDS.quantus, external: true })} and ${link({
    label: '15th of 186 in ENS, with 17 valid Critical submissions, the most on the board',
    href: LEADERBOARDS.ens,
    external: true,
  })}.</span></p>`;
}

/** A frame around invented example output, so nobody reads it as a real finding. */
export function exampleFrame({ label = 'Invented protocol', body, className } = {}) {
  return html`
<div class="${cx('example', className)}">
  <p class="example__bar">${statusChip('example')}<span class="meta">${label}</span></p>
  <div class="example__body">${body}</div>
</div>`;
}

/** A list with a tick in front of every item. Items are strings or html. */
export function tickList(items, { className } = {}) {
  return html`<ul class="${cx('ticks', className)}">${items.map((item) => html`<li>${icon('check')}<span>${typeof item === 'string' ? inline(item) : item}</span></li>`)}</ul>`;
}

/** Numbered points in a grid: [{ title, text }]. */
export function points(items, { columns = 3, className } = {}) {
  return html`<ol class="${cx('points', `points--${columns}`, className)}">${items.map(
    (item) => html`<li class="points__item"><h3 class="points__title">${inline(item.title)}</h3><p class="points__text">${inline(item.text)}</p></li>`,
  )}</ol>`;
}

/** The five verdicts with what each one means. */
export function verdictList({ className } = {}) {
  return html`<dl class="${cx('verdicts', className)}">${VERDICTS.map(
    (verdict) => html`<div class="verdicts__row"><dt>${verdictChip(verdict.id)}</dt><dd>${verdict.meaning}</dd></div>`,
  )}</dl>`;
}

/**
 * The gauntlet as a pipeline: the stepper track, with links instead of buttons
 * so every stage is reachable without script.
 * states: { scope: 'done', verdict: 'current', … }; default is 'todo'.
 */
export function pipeline({ label = 'Gauntlet stages', states = {}, hrefFor = (stage) => `#stage-${stage.id}` } = {}) {
  const items = STAGES.map((stage) => {
    const state = states[stage.id] ?? 'todo';
    const linkAttrs = attrs({
      class: 'stepper__step',
      href: hrefFor(stage),
      'data-state': state,
      'aria-current': state === 'current' ? 'step' : null,
    });
    const marker = state === 'done' ? icon('check') : html`<span aria-hidden="true">${stage.n}</span>`;
    return html`<li><a${linkAttrs}><span class="stepper__marker">${marker}</span><span class="stepper__label">${stage.name}</span>${state === 'done' && html`<span class="visually-hidden">, done</span>`}</a></li>`;
  });
  return html`<nav class="stepper pipeline" aria-label="${label}"><ol>${items}</ol></nav>`;
}

/** "Checks 4, 5" with links to the check anchors on /method. */
export function checkLinks(numbers, { base = '/method' } = {}) {
  if (!numbers.length) return '';
  const links = numbers.map((number, index) => html`${index > 0 ? ', ' : ''}<a href="${base}#check-${number}">${number}</a>`);
  return html`<span class="meta stage__checks">${numbers.length > 1 ? 'Checks' : 'Check'} ${links}</span>`;
}

/**
 * The eight stages as a vertical run. `detail(stage)` adds content under a
 * stage (the example pages show what each stage decided).
 */
export function stageList({ detail, checkBase = '/method', className } = {}) {
  const items = STAGES.map(
    (stage) => html`
<li class="stage" id="stage-${stage.id}">
  <div class="stage__marker" aria-hidden="true"><span>${stage.n}</span></div>
  <div class="stage__body">
    <div class="stage__head">
      <h3 class="stage__name">${stage.name}</h3>
      <code class="stage__id">${stage.id}</code>
      ${checkLinks(stage.checks, { base: checkBase })}
    </div>
    <p class="stage__decides">${stage.decides}</p>
    <div class="stage__out">
      <span class="meta">Outputs</span>
      <ul class="stage__outputs">${stage.outputs.map((output) => html`<li>${output}</li>`)}</ul>
    </div>
    ${detail?.(stage)}
  </div>
</li>`,
  );
  return html`<ol class="${cx('stages', className)}">${items}</ol>`;
}

/**
 * The closing call to action of a page: the shared band, in a section of its own.
 * actions: [{ label, href }], the first one solid.
 */
export function ctaBand({ title, lede, actions, note } = {}) {
  return html`
<div class="section wrap">
  ${closingBand({ title, text: lede, actions, note })}
</div>`;
}

/** A plain labelled chip used where no verdict word applies. */
export function forcedChip(label) {
  return chip(label, { tone: 'neutral', dashed: true });
}

/** Internal links at the foot of a page: [{ label, href, text }]. */
export function relatedLinks(items, { title = 'Related' } = {}) {
  return html`
<nav class="related" aria-label="${title}">
  <p class="meta">${title}</p>
  <ul class="related__list">${items.map(
    (item) => html`<li><a class="related__link" href="${item.href}"><span class="related__label">${item.label}${icon('arrow-right')}</span><span class="related__text">${item.text}</span></a></li>`,
  )}</ul>
</nav>`;
}
