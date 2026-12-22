// The plan wording, in one place. Every page that says what the free account
// gives, or who can still use Operator, reads these lines.
//
// Free = 1 review per day (00:00 UTC reset). Operator, the monthly plan, takes
// no new subscribers.
// A "review" is one run through bountyoperator.com on the user's own API key:
// the website's run, or run_review from a coding agent over MCP (the Worker
// counts both in web/src/quota.mjs). Not counted: copy-paste reviews in a chat
// app, and the three core profiles prepared over MCP (prepare_review) or run by
// the skills, which the agent's own model answers with no account.
//
// These lines are for people who have not read the docs: they say "on your API
// key", not "hosted review" or "core profile" (web/tests/pages-hosted.test.mjs).

import { PROFILES } from '../public/profiles.mjs';

// Read from the engine, so the count cannot drift.
const REVIEW_TYPES = PROFILES.filter((profile) => profile.listed).length;

/** Free plan, one line. */
export const FREE_LINE = `1 review a day, any of the ${REVIEW_TYPES} review types, on your API key with a free account.`;

/** Who can still use Operator. */
export const OPERATOR_CLOSED = 'Operator takes no new subscribers. Existing subscriptions run until you cancel them.';

/** The chat-subscription route, as a plan bullet. */
export const CHAT_LINE = 'Unlimited copy-paste reviews in ChatGPT or Claude for code, Solidity and draft reports';

/** What never uses the review of the day. */
export const NOT_COUNTED =
  'Copy-paste reviews in a chat app do not count, and neither do code, Solidity and draft-report reviews your coding agent’s own model writes with `prepare_review` or the skills. Those need no account.';
