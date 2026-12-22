// /mcp — Bounty Operator MCP server: install, tools, prompts, tokens.
//
// Server facts follow web/src/mcp.ts (POST /api/mcp, five tools, which of them
// need a bok_ token, X-Provider-Key) and mcp/src (the local server: the same
// five plus run_gauntlet_plan, files by path). The three core profiles
// (general, solidity, report) are prepared for the agent's own model. Every
// other profile is hosted: prepare_review refuses it with `hosted_profile` and
// run_review runs it, which covers seven of the eight gauntlet stages. The
// method of a hosted profile is on the server only and no tool returns it, so
// this page says what each tool answers for one and nothing about the method.
// Client commands were checked on 2 October 2026 against:
//   Claude Code  https://code.claude.com/docs/en/mcp
//   Codex        https://developers.openai.com/codex/mcp and /codex/cli/reference
//   Cursor       https://cursor.com/docs/context/mcp and /docs/mcp/install-links
//   OpenCode v1  https://opencode.ai/docs/mcp-servers/
//   OpenCode v2  https://opencode.ai/v2/docs/mcp-servers/ (checked 20 October 2026)
//
// The three prompt names below are the contract this page documents. The MCP
// endpoint and the local server must register prompts under the same names.

import { EXAMPLES } from '../../../public/example.mjs';
import { checkRefs, extractRefs, parseReview } from '../../../public/parse.mjs';
import { GAUNTLET, PROFILES, reviewProfile } from '../../../public/profiles.mjs';
import { PROVIDERS } from '../../../public/providers.mjs';
import { LIMITS, checkInputs, manifestFor } from '../../../public/review-core.mjs';
import { button, chip, closingBand, codeBlock, disclosure, faq, html, inline, table, tabs } from '../../components.mjs';
import { breadcrumbsLd, faqPageLd } from '../../layout.mjs';
import { DOCS_STYLES, docPage, facts } from './_shared.mjs';
import { NOT_COUNTED } from '../../plans.mjs';

const PATH = '/mcp';
const SERVER = 'bounty-operator';
const ENDPOINT = 'https://bountyoperator.com/api/mcp';
const TARBALL = 'https://bountyoperator.com/dl/bounty-operator-mcp.tgz';
const CHECKSUMS = '/dl/SHA256SUMS.txt';
const TOKEN_VAR = 'BOUNTY_OPERATOR_TOKEN';
const MODEL_VAR = 'BOUNTY_OPERATOR_MODEL';
const ROOT_VAR = 'BOUNTY_OPERATOR_ROOT';
const KEY_VAR = 'OPENROUTER_API_KEY';
// A hosted review on the remote endpoint runs for up to 15 minutes. Claude
// Code's per-server `timeout` (milliseconds) ends a call at that time even
// while progress arrives, and Codex stops a call after `tool_timeout_sec`, so
// both are set above the longest review.
const CLAUDE_TIMEOUT_MS = 1200000;
const CODEX_TIMEOUT_S = 1200;

const json = (value) => JSON.stringify(value, null, 2);

/** Said once on this page: the clients that cannot wait for a long hosted review. */
export const CLIENT_LIMIT =
  'claude.ai and Claude Desktop stop any tool call after 240 seconds, and a hosted review runs for up to 15 minutes. Run hosted reviews from Claude Code, Codex or the website. `prepare_review` and `build_packet` for the three core profiles work in every client.';
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// Read from the engine, so the page cannot drift from what the servers do.
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const LISTED = PROFILES.filter((profile) => profile.listed);
const CORE = LISTED.filter((profile) => !profile.hosted);
const CORE_NAMES = CORE.map((profile) => profile.name);
const CORE_SENTENCE = `${CORE_NAMES.slice(0, -1).join(', ')} and ${CORE_NAMES.at(-1)}`;
const HOSTED_STAGES = GAUNTLET.filter((id) => reviewProfile(id).hosted).length;
const CORE_STAGES = GAUNTLET.filter((id) => !reviewProfile(id).hosted);
if (CORE.length !== 3) throw new Error(`/mcp is written for three core profiles; the engine has ${CORE.length}.`);
if (CORE_STAGES.join() !== 'report') throw new Error(`/mcp says the report stage is the one core stage of the gauntlet; the engine has ${CORE_STAGES.join(', ') || 'none'}.`);

/** A shell command: one line, wrapped on screen, copied as one line. */
const shell = (code, label) => codeBlock({ code, name: 'Terminal', numbers: false, wrap: true, copy: true, label });
/** A config file: lines kept as written. `label` names the block when two share a file name. */
const file = (code, name, label) => codeBlock({ code, name, numbers: false, copy: true, label });

// ---------------------------------------------------------------------------
// Install commands per client
// ---------------------------------------------------------------------------

const cursorRemote = { url: ENDPOINT };
const cursorLocal = { type: 'stdio', command: 'npx', args: ['-y', TARBALL] };
const cursorInstallLink = `cursor://anysphere.cursor-deeplink/mcp/install?name=${SERVER}&config=${encodeURIComponent(
  Buffer.from(JSON.stringify(cursorRemote)).toString('base64'),
)}`;
const openCodeRemote = { type: 'remote', url: ENDPOINT, oauth: false };
const openCodeLocal = { type: 'local', command: ['npx', '-y', TARBALL] };
const openCodeConfig = (server, version) => json({
  mcp: version === 2 ? { servers: { [SERVER]: server } } : { [SERVER]: server },
});
const openCodeHeaders = { Authorization: `Bearer {env:${TOKEN_VAR}}`, 'X-Provider-Key': `{env:${KEY_VAR}}` };

const CLIENTS = [
  {
    id: 'claude-code',
    label: 'Claude Code',
    remote: shell(`claude mcp add --transport http ${SERVER} ${ENDPOINT}`, 'Claude Code: add the remote endpoint'),
    local: html`${shell(`claude mcp add --transport stdio ${SERVER} -- npx -y ${TARBALL}`, 'Claude Code: add the local server')}
<p class="fine">${inline('On Windows outside WSL, start it through `cmd`: end the command with `-- cmd /c npx -y` and the same address.')}</p>`,
    token: html`
<p>${inline('Remote endpoint, in `.mcp.json` at the root of your project. The two headers carry your account token and your provider key, and Claude Code fills in each `${NAME}` from your environment:')}</p>
${file(
  json({
    mcpServers: {
      [SERVER]: {
        type: 'http',
        url: ENDPOINT,
        headers: { Authorization: `Bearer \${${TOKEN_VAR}}`, 'X-Provider-Key': `\${${KEY_VAR}}` },
        timeout: CLAUDE_TIMEOUT_MS,
      },
    },
  }),
  '.mcp.json',
  'Claude Code: remote endpoint with a token',
)}
<p>Local server. The same two values go in as environment variables:</p>
${file(
  json({
    mcpServers: {
      [SERVER]: { command: 'npx', args: ['-y', TARBALL], env: { [TOKEN_VAR]: `\${${TOKEN_VAR}}`, [KEY_VAR]: `\${${KEY_VAR}}` }, timeout: CLAUDE_TIMEOUT_MS },
    },
  }),
  '.mcp.json',
  'Claude Code: local server with a token',
)}
<p class="fine">${inline(`\`timeout\` is in milliseconds, and the call ends then even while progress arrives: \`${CLAUDE_TIMEOUT_MS}\` is 20 minutes, above the longest hosted review. \`claude mcp add\` has no timeout option, so use the file. If the server is already added, run \`claude mcp remove ${SERVER}\` first. On Windows outside WSL, start the local server through \`cmd\`: \`"command": "cmd"\` with \`"/c", "npx"\` at the front of \`args\`.`)}</p>`,
  },
  {
    id: 'codex',
    label: 'Codex',
    remote: shell(`codex mcp add ${SERVER} --url ${ENDPOINT}`, 'Codex: add the remote endpoint'),
    local: shell(`codex mcp add ${SERVER} -- npx -y ${TARBALL}`, 'Codex: add the local server'),
    token: html`
<p>${inline('Remote endpoint, in `~/.codex/config.toml`. Codex reads both values from your environment:')}</p>
${file(
  `[mcp_servers.${SERVER}]
url = "${ENDPOINT}"
bearer_token_env_var = "${TOKEN_VAR}"
env_http_headers = { "X-Provider-Key" = "${KEY_VAR}" }
tool_timeout_sec = ${CODEX_TIMEOUT_S}`,
  '~/.codex/config.toml',
  'Codex: remote endpoint with a token',
)}
<p>Local server:</p>
${file(
  `[mcp_servers.${SERVER}]
command = "npx"
args = ["-y", "${TARBALL}"]
env_vars = ["${TOKEN_VAR}", "${KEY_VAR}"]
tool_timeout_sec = ${CODEX_TIMEOUT_S}`,
  '~/.codex/config.toml',
  'Codex: local server with a token',
)}
<p class="fine">${inline(`Codex stops a tool call after 60 seconds by default, so keep the \`tool_timeout_sec\` line: ${CODEX_TIMEOUT_S} seconds is above the longest hosted review. It runs until the model finishes, for up to 15 minutes, and both servers report progress while they wait.`)}</p>`,
  },
  {
    id: 'cursor',
    label: 'Cursor',
    remote: html`${file(json({ mcpServers: { [SERVER]: cursorRemote } }), '~/.cursor/mcp.json', 'Cursor: the remote endpoint')}
<p class="install__alt">${button({ label: 'Add to Cursor', href: cursorInstallLink, size: 'sm', icon: 'plus' })}<span class="fine">Opens Cursor and adds the remote endpoint.</span></p>`,
    local: file(json({ mcpServers: { [SERVER]: cursorLocal } }), '~/.cursor/mcp.json', 'Cursor: the local server'),
    token: html`
<p>${inline('Remote endpoint. Cursor fills `${env:NAME}` from your environment:')}</p>
${file(
  json({
    mcpServers: {
      [SERVER]: {
        url: ENDPOINT,
        headers: { Authorization: `Bearer \${env:${TOKEN_VAR}}`, 'X-Provider-Key': `\${env:${KEY_VAR}}` },
      },
    },
  }),
  '~/.cursor/mcp.json',
  'Cursor: remote endpoint with a token',
)}
<p>Local server:</p>
${file(
  json({
    mcpServers: {
      [SERVER]: { ...cursorLocal, env: { [TOKEN_VAR]: `\${env:${TOKEN_VAR}}`, [KEY_VAR]: `\${env:${KEY_VAR}}` } },
    },
  }),
  '~/.cursor/mcp.json',
  'Cursor: local server with a token',
)}
<p class="fine">${inline('Use `.cursor/mcp.json` in a project folder to add the server to that project only.')}</p>`,
  },
  {
    id: 'opencode',
    label: 'OpenCode',
    remote: html`
<p>${inline('Check `opencode --version`. Merge this entry into your project’s config; keep any servers you already use. OpenCode v1 and v2 use different shapes.')}</p>
${file(openCodeConfig(openCodeRemote, 1), 'opencode.json · v1', 'OpenCode v1: the remote endpoint')}
${disclosure({ summary: 'OpenCode v2 configuration', body: file(openCodeConfig(openCodeRemote, 2), 'opencode.jsonc · v2', 'OpenCode v2: the remote endpoint') })}
${shell('opencode mcp list', 'OpenCode: check the connection')}
<p class="fine">${inline('The server should be connected without signing in. `oauth: false` disables an unnecessary OAuth flow: the core tools need no credentials, and hosted tools use explicit headers. Your OpenCode model performs the core review; its normal costs and limits still apply.')}</p>`,
    local: html`
${file(openCodeConfig(openCodeLocal, 1), 'opencode.json · v1', 'OpenCode v1: the local server')}
${disclosure({ summary: 'OpenCode v2 local configuration', body: file(openCodeConfig(openCodeLocal, 2), 'opencode.jsonc · v2', 'OpenCode v2: the local server') })}
<p class="fine">${inline('Start OpenCode in the project you want to review. On Windows, if your client cannot launch `npx`, use `["cmd", "/c", "npx", "-y", "https://bountyoperator.com/dl/bounty-operator-mcp.tgz"]` as the command.')}</p>`,
    token: html`
<p>${inline('These headers are only for hosted reviews. The free core workflow above does not need them. OpenCode expands `{env:NAME}` from your environment; never put a real key in the config you share.')}</p>
${file(openCodeConfig({ ...openCodeRemote, headers: openCodeHeaders, timeout: CLAUDE_TIMEOUT_MS }, 1), 'opencode.json · v1', 'OpenCode v1: remote endpoint with a token')}
${disclosure({ summary: 'OpenCode v2 hosted configuration', body: file(openCodeConfig({ ...openCodeRemote, headers: openCodeHeaders, timeout: { execution: CLAUDE_TIMEOUT_MS } }, 2), 'opencode.jsonc · v2', 'OpenCode v2: remote endpoint with a token') })}
<p class="fine">${inline('The timeout is 20 minutes. v1 uses a number; v2 uses `timeout.execution`. For a local server, put the account token and provider key in `environment` using the same `{env:NAME}` syntax.')}</p>`,
  },
];

// The way from this page to a token: the home page opens the account dialog for
// this link (web/public/app/account.mjs), offers a new browser Create account
// first, and lands on Connections, where the token is made.
export const TOKEN_SIGNUP = '/workbench#account/connections';

/** The button to an account and a token, with what it takes. A div: inside .prose a paragraph would restyle the button as a text link. */
function tokenSignup() {
  return html`<div class="install__alt">${button({ label: 'Create a free account and token', href: TOKEN_SIGNUP, size: 'sm', icon: 'key' })}<span class="fine">One passkey prompt, no email, no card.</span></div>`;
}

const install = html`<section class="install" id="install" data-tabs aria-labelledby="install-title">
<h2 class="visually-hidden" id="install-title">Install</h2>
${tabs({ label: 'Client', items: CLIENTS.map((client, index) => ({ id: client.id, label: client.label, selected: index === 0 })) })}
${CLIENTS.map(
  (client) => html`<div class="install__panel" id="panel-${client.id}">
<h3 class="install__client">${client.label}</h3>
<div class="install__route">
<p class="install__label"><span class="meta">Remote endpoint</span>${chip('Nothing to install', { tone: 'observed' })}</p>
${client.remote}
</div>
${disclosure({ summary: 'Run a local server instead', hint: 'Node 22 or later', body: client.local })}
${disclosure({ summary: 'Add your account token', hint: 'for account and run_review', body: html`<div class="install__token">${tokenSignup()}${client.token}</div>` })}
</div>`,
)}
<p class="install__foot fine">${inline('No account needed for either route. `list_profiles`, `prepare_review` for the three core profiles and `build_packet` work as soon as the server is added.')} The local package is listed with its SHA-256 in <a href="${CHECKSUMS}">SHA256SUMS.txt</a>.</p>
<p class="install__foot fine">${inline(CLIENT_LIMIT)}</p>
<div class="install__start"><div class="prose"><h3>Ask your agent for a first review</h3><p>Choose the files first. The agent writes the review; Bounty Operator prepares the request and checks the packet.</p></div>
${codeBlock({
  code: 'Use bounty-operator to review the files I choose. If I have not chosen files, ask me which ones. Call list_profiles, then prepare_review with the matching core profile (general, solidity or report). Stop if the privacy check blocks. Write the review from the prepared instructions, then call build_packet with the unchanged manifest. Show the verdict, evidence gaps and reference problems. Do not call run_review or spend provider credit on my behalf.',
  name: 'Agent request',
  numbers: false,
  wrap: true,
  copy: true,
  label: 'First core review: no Bounty Operator account',
})}
</div>
</section>`;

// ---------------------------------------------------------------------------
// One review, start to finish
// ---------------------------------------------------------------------------

// The site's saved example, put through the functions both servers call, so the
// page prints what the tools answer and cannot drift from it.
const [SAMPLE] = EXAMPLES;
const sampleManifest = await manifestFor(SAMPLE.files);
const sampleReview = parseReview(SAMPLE.review, { labels: sampleManifest.map((entry) => entry.label) });
const sampleProblems = checkRefs(sampleReview, sampleManifest);
const { findings: sampleFindings } = checkInputs(SAMPLE.files, SAMPLE.focus);
const [sampleTop, sampleClaims] = SAMPLE.review.split('\n## Claims\n');
const sampleClaim = (id) => sampleClaims.split('\n').find((line) => line.startsWith(`- ${id} |`));
if (!sampleReview.ok || sampleProblems.length || sampleFindings.length) throw new Error('/mcp says the saved example passes every check; it no longer does.');

const worked = html`
<div class="prose">
<p>The input is the public example: a draft that claims a Critical in an invented staking contract, the contract, a test and the known issues.</p>
<h3>1. Ask your agent</h3>
</div>
${codeBlock({
  code: 'Use bounty-operator to challenge draft-report.md against src/TesseraStaking.sol, the test and the known issues. Answer the prepared request, then build the packet.',
  name: 'Agent request',
  numbers: false,
  wrap: true,
  copy: true,
  label: 'The request in the example',
})}
<div class="prose">
<h3>2. <code>prepare_review</code> checks the files</h3>
<p>${inline(`It hashes each file and looks for secrets before the agent writes a word. Here is the first of ${WORDS[sampleManifest.length]} manifest entries. \`findings\` is empty, so nothing had to be removed.`)}</p>
</div>
${file(json({ manifest: sampleManifest.slice(0, 1), findings: sampleFindings }), 'prepare_review · excerpt', 'What prepare_review returned')}
<div class="prose">
<h3>3. Your agent writes the review</h3>
<p>On its own model, in the format the request asks for. It keeps the part of the claim the code supports and cuts the rest:</p>
</div>
${codeBlock({ code: `${sampleTop.replace(/^# Review\n/, '').trim()}\n\n${['C1', 'C4', 'C6'].map(sampleClaim).join('\n')}`, name: 'Review · excerpt', numbers: false, wrap: true, label: 'The start of the review and three of its claims' })}
<div class="prose">
<h3>4. <code>build_packet</code> checks the citations</h3>
<p>${inline(`It looks up every cited file and line in the manifest, then returns the packet you keep with the report. All ${new Set(extractRefs(SAMPLE.review).map((ref) => `${ref.label}:${ref.start}-${ref.end}`)).size} cited locations exist here. That shows the lines are real, not that the argument is right, so read them.`)}</p>
</div>
${file(json({ ok: sampleReview.ok, verdict: sampleReview.verdict, referenceProblems: sampleProblems }), 'build_packet · excerpt', 'What build_packet returned')}
<p><a class="link" href="/workbench?start=example#workspace">Open the whole review</a></p>`;

// ---------------------------------------------------------------------------
// Tools
// ---------------------------------------------------------------------------

const noAccount = () => chip('No account', { tone: 'ok' });
const needsToken = () => chip('Account token', { tone: 'observed' });
const localOnly = () => chip('Local server', { tone: 'neutral' });

const TOOLS = [
  ['list_profiles', 'The review profiles and what each one needs as input. Every profile carries `hosted`: false for a core profile, true for a hosted one.', noAccount()],
  [
    'prepare_review',
    'For the three core profiles: runs the privacy check on the files, then returns a SHA-256 manifest and the exact review request. Your agent’s own model answers it. A hosted profile is refused with `hosted_profile`.',
    noAccount(),
  ],
  [
    'run_gauntlet_plan',
    `The ${WORDS[GAUNTLET.length]} gauntlet stages in order, the Context fields still empty and the call that ends the run. The plan names the tool that runs each stage.`,
    html`${noAccount()}${localOnly()}`,
  ],
  [
    'build_packet',
    'Turns a finished review into the evidence packet: the manifest with hashes, your context, the review and a link to verify it.',
    noAccount(),
  ],
  ['account', 'Your plan, the reviews used today and when the allowance resets.', needsToken()],
  [
    'run_review',
    'A hosted review of any profile on the provider and model you name, and the only way to run a hosted profile. Returns the review, the manifest and your remaining allowance.',
    html`${needsToken()}${chip('Provider key', { tone: 'neutral' })}`,
  ],
];

const tools = html`
<div class="prose">
<p>${inline('The remote endpoint exposes five tools. Three run with no account, so an agent can prepare a review and package the result on the first call. The local server adds a sixth, `run_gauntlet_plan`, and reads files by path.')}</p>
<p>${inline(`${CORE_SENTENCE} are the three core profiles. \`prepare_review\` hands their request to your agent’s own model. Every other profile runs on the hosted service through \`run_review\`, and so do ${WORDS[HOSTED_STAGES]} of the gauntlet’s stages.`)}</p>
</div>
<ul class="tool-list" aria-label="Tools">
${TOOLS.map(
  ([name, text, needs]) => html`<li class="tool-list__item">
<p class="tool-list__name"><code>${name}</code></p>
<p class="tool-list__needs">${needs}</p>
<p class="tool-list__text">${inline(text)}</p>
</li>`,
)}
</ul>
<div class="prose">
<p>${inline(`A call takes up to ${LIMITS.files} text files, ${LIMITS.fileBytes / 1000} KB per file, ${LIMITS.totalBytes / 1000} KB and ${LIMITS.totalLines.toLocaleString('en-US')} lines in total. File names are repo-relative paths such as \`src/Vault.sol\`. When the privacy check blocks a file, the result lists the file, the line and the kind of match, and never the matched text.`)}</p>
<p>${inline(`The remote endpoint takes file text inline as \`files\`. On the local server, \`prepare_review\` and \`run_review\` also take \`paths\`: the server reads those files under its working directory, so your agent does not send the text. A client that starts the server outside your project sets \`${ROOT_VAR}\` to the project folder.`)}</p>
</div>`;

// ---------------------------------------------------------------------------
// Core and hosted profiles
// ---------------------------------------------------------------------------

const HOSTED_EXAMPLE = reviewProfile('triage');
if (!HOSTED_EXAMPLE.hosted) throw new Error('/mcp shows the refusal of a hosted profile; triage is no longer one.');

/**
 * What the remote endpoint answers when prepare_review is called with a hosted
 * profile. A test calls the endpoint and compares, so the page cannot drift.
 */
export const HOSTED_REFUSAL = {
  profile: HOSTED_EXAMPLE.id,
  error: `${HOSTED_EXAMPLE.name} runs on the server. Call run_review with profile "${HOSTED_EXAMPLE.id}", your connection token and your provider key in the X-Provider-Key header.`,
  code: 'hosted_profile',
};

// What each tool answers for a hosted profile.
const HOSTED_ANSWERS = [
  ['list_profiles', 'The profile with its name, its description, the inputs it reads and `hosted: true`.'],
  ['prepare_review', 'A failed call with the code `hosted_profile`, the profile id and a sentence that names `run_review`. It is refused before any file is read.'],
  ['run_review', 'The review, its verdict, the reference check, the manifest and your remaining allowance. It uses one hosted review. A review the provider blocks under its usage policy comes back with `blocked` set and is not counted. `verdict` and `panel` run for Operator subscribers only.'],
  ['build_packet', 'The evidence packet for the review `run_review` returned. Pass `source: "ai"`.'],
];

const hosted = html`
<div class="prose">
<p>${inline(`\`list_profiles\` marks every profile. \`hosted: false\` is one of the three core profiles: its method is open source and \`prepare_review\` hands it to your agent. \`hosted: true\` is a hosted profile: the service adds its method when \`run_review\` runs and sends it with your files to the provider you named, under your key. It is not in the local package or in the public repository, and no tool or prompt returns it.`)}</p>
<p>For a hosted profile the tools answer like this:</p>
</div>
<ul class="tool-list tool-list--commands" aria-label="What each tool returns for a hosted profile">
${HOSTED_ANSWERS.map(
  ([name, text]) => html`<li class="tool-list__item">
<p class="tool-list__name"><code>${name}</code></p>
<p class="tool-list__text">${inline(text)}</p>
</li>`,
)}
</ul>
<div class="prose">
<p>${inline(`The refusal, as the remote endpoint returns it for \`${HOSTED_EXAMPLE.id}\`:`)}</p>
</div>
${codeBlock({ code: json(HOSTED_REFUSAL), name: 'prepare_review', numbers: false, wrap: true, label: 'The result of prepare_review for a hosted profile' })}
<div class="prose">
<p>${inline(`The local server returns the same code and names \`${TOKEN_VAR}\` in the sentence. \`run_review\` sends the files and your provider key to the service, which adds the method of the profile, calls your provider and returns the review.`)}</p>
</div>`;

// ---------------------------------------------------------------------------
// Prompts
// ---------------------------------------------------------------------------

// The names the endpoint registers (PROMPTS in web/src/mcp.ts). A test compares the two lists.
const PROMPTS = [
  ['challenge-report', 'Checks every claim in your draft report against the code it cites, then builds the evidence packet.'],
  ['solidity-review', 'Maps entry points and invariants in the contracts you name and reports what the code proves, with file and line.'],
  ['gauntlet', 'Takes a finding through the pre-submission stages in order and ends with one verdict. Its hosted stages run through `run_review`.'],
];

const prompts = html`
<div class="prose">
<p>${inline(`The server ships three prompts. A client that supports MCP prompts lists them as commands. In Claude Code, type \`/\` and pick one, or type the full name:`)}</p>
</div>
<ul class="tool-list tool-list--commands" aria-label="Prompts">
${PROMPTS.map(
  ([name, text]) => html`<li class="tool-list__item">
<p class="tool-list__name"><code>/mcp__${SERVER}__${name}</code></p>
<p class="tool-list__text">${inline(text)}</p>
</li>`,
)}
</ul>
<div class="prose">
<p>${inline('`challenge-report` and `solidity-review` prepare the review with `prepare_review`, have your agent’s own model answer and end with `build_packet`, so both work with no account.')}</p>
<p>${inline(`\`gauntlet\` lists the ${WORDS[GAUNTLET.length]} stages with the tool that runs each one. ${capital(WORDS[HOSTED_STAGES])} are hosted and run through \`run_review\`. The report stage is a core profile, so your agent’s own model answers it from \`prepare_review\`. The run needs an account token and your provider key, and it uses ${WORDS[HOSTED_STAGES]} hosted reviews. Free covers one hosted review per UTC day, so a full run needs an existing Operator subscription. On the local server the prompt starts from \`run_gauntlet_plan\`.`)}</p>
</div>`;

// ---------------------------------------------------------------------------
// Agent pack: the repository is a plugin and a skills source (pack/, skills/)
// ---------------------------------------------------------------------------

const REPO_SLUG = 'bountyoperator/bounty-operator';
const PROVIDER_KEY_VAR = 'BOUNTY_OPERATOR_PROVIDER_KEY';

const pack = html`
<div class="prose">
<p>${inline('The repository is also a Claude Code plugin with five skills. `challenge-report`, `solidity-review` and `code-security-review` carry the three core methods and run on your agent’s own model with no account. `gauntlet` runs the eight stages through this server. `hunt-with-gate` runs only when you call it by name: it checks a finding before any report is written and never submits anything.')}</p>
</div>
${shell(`claude plugin marketplace add ${REPO_SLUG}\nclaude plugin install bounty-operator@bounty-operator`, 'Install the Claude Code plugin')}
<div class="prose">
<p>${inline(`The plugin adds this server too. It reads \`${TOKEN_VAR}\` and \`${PROVIDER_KEY_VAR}\` from the environment you start Claude Code in; both can stay unset for the core skills. Codex, Cursor and other agents take the skills with one command and the server with the commands above:`)}</p>
</div>
${shell(`npx skills add ${REPO_SLUG}`, 'Install the skills in any agent')}`;

// ---------------------------------------------------------------------------
// Immunefi Studio's own MCP server, next to this one. The prompts and the
// gauntlet skill use its tools when the client has it (mcp/src/prompts.mjs,
// web/src/mcp.ts, pack/gauntlet.md).
// ---------------------------------------------------------------------------

const IMMUNEFI_ENDPOINT = 'https://studio.immunefi.com/api/mcp';
const IMMUNEFI_AGENTS = 'https://studio.immunefi.com/agents';
const IMMUNEFI_TOKEN_VAR = 'IMMUNEFI_STUDIO_TOKEN';

const immunefi = html`
<div class="prose">
<p>${inline('Immunefi Studio runs its own MCP server. Add it next to Bounty Operator, rather than replacing either server. The gauntlet and report challenge use Studio evidence when the relevant feature is already available on your account. Studio is hosted by Immunefi; there is no Studio package here to upgrade.')}</p>
<ul>
<li>${inline('Programme rules: `list_programs` finds a name and slug, not the assets, impacts, exclusions or rules. The workflows collect those from the official programme pages or your supplied rules, with source URLs and retrieval time. Missing rules stay a gap.')}</li>
<li>${inline('Blueprint: `list_blueprints` finds available reports. Start with `get_blueprint` section `overview`, choose the finding’s `chainId`, then read relevant sections and their cited files with `list_blueprint_sources` and `get_blueprint_source`. The report challenge and gauntlet keep those as evidence, compare them with the finding’s revision, and treat suggested leads as hypotheses, not proof or bounty scope.')}</li>
<li>${inline('Instascope: the gauntlet calls `get_proxy_history` and `get_target_state` with the programme slug and the affected Instascope asset id. State is a captured getter snapshot at a block, not an arbitrary live read. An unavailable snapshot, a changed implementation or null upgrade history stays an explicit limitation.')}</li>
<li>${inline('Signals: when you ask about target selection or recent programme changes, the gauntlet skill can use `get_signal` and programme-filtered `list_signal_updates`. A partial page is not a complete history; null or withheld metrics are unknown, not zero. Signals do not establish scope or predict a payout.')}</li>
</ul>
<p>${inline('An existing Studio Review can be another reviewer’s notes. Cases and tasks are optional: the gauntlet writes to your Studio workspace only when you say yes. No workflow starts a trial, unlocks a programme or changes a Studio subscription.')}</p>
<p>If you already connected Studio, keep that connection. Otherwise, create a personal access token on <a class="link" href="${IMMUNEFI_AGENTS}">Studio’s agents page</a>. It starts with <code>stu_</code> and acts as you, so keep it in an environment variable. Your agent sends it to Immunefi; Bounty Operator never receives it. Do not put the token or account details in review files.</p>
</div>
${shell(`claude mcp add --transport http immunefi-studio ${IMMUNEFI_ENDPOINT} --header "Authorization: Bearer $${IMMUNEFI_TOKEN_VAR}"`, 'Claude Code: add Immunefi Studio’s MCP server')}
${file(
  `[mcp_servers.immunefi-studio]
url = "${IMMUNEFI_ENDPOINT}"
bearer_token_env_var = "${IMMUNEFI_TOKEN_VAR}"`,
  '~/.codex/config.toml',
  'Codex: Immunefi Studio’s MCP server',
)}
${file(json({ mcpServers: { 'immunefi-studio': { url: IMMUNEFI_ENDPOINT, headers: { Authorization: `Bearer \${env:${IMMUNEFI_TOKEN_VAR}}` } } } }), '~/.cursor/mcp.json', 'Cursor: Immunefi Studio’s MCP server')}
<p>${inline('Restart your agent after adding the server, then ask “Who am I in Studio?” It should call `whoami` and identify the account you intended. Blueprint, Instascope, Studio Review and Signals have their own access requirements. If a feature is unavailable, the workflows state the gap and continue without that enrichment.')}</p>
<p class="fine">Checked against Immunefi’s live 35-tool catalogue on 20 October 2026. <a class="link" href="${IMMUNEFI_AGENTS}">The official agents page</a> is the setup and tool reference. Immunefi controls that server and its access rules; a Studio token does not grant a Bounty Operator subscription, or the reverse.</p>`;

// ---------------------------------------------------------------------------
// Account token
// ---------------------------------------------------------------------------

const token = html`
<div class="grid grid--2 token-split">
<div class="token-split__col">
<h3 class="h4">Works with no token</h3>
<ul class="token-split__list">
<li><code>list_profiles</code></li>
<li><code>prepare_review</code>, for the three core profiles</li>
<li><code>build_packet</code></li>
<li><code>run_gauntlet_plan</code>, on the local server</li>
<li>The <code>challenge-report</code> and <code>solidity-review</code> prompts</li>
</ul>
<p class="fine">Your agent’s own model does the review. Nothing is counted against an allowance.</p>
</div>
<div class="token-split__col">
<h3 class="h4">Needs a token</h3>
<ul class="token-split__list">
<li><code>account</code></li>
<li><code>run_review</code>, with your provider key</li>
<li>The <code>gauntlet</code> prompt, which runs its hosted stages with <code>run_review</code></li>
</ul>
<p class="fine">A hosted review uses the same allowance as the website: one per UTC day on a free account.</p>
</div>
</div>
<div class="prose">
<h3 id="create-token">Create a token</h3>
${tokenSignup()}
<ol>
<li>Create a free account at <a href="${TOKEN_SIGNUP}">bountyoperator.com</a> with a passkey, or sign in with yours. The account panel opens on Connections.</li>
<li>Name the connection after the client that will use it, and create it.</li>
<li>${inline('Copy the token. It starts with `bok_` and is shown once.')}</li>
<li>${inline(`Set it as \`${TOKEN_VAR}\` in your environment and add the server with the token command for your client.`)}</li>
</ol>
<p>A token lasts 90 days. An account holds three at a time. Revoke one in the account panel and it stops working at once.</p>
<h3 id="provider-key">Your provider key</h3>
<p><code>run_review</code> runs on your own AI provider API key. The remote endpoint takes it in the <code class="nowrap">X-Provider-Key</code> header. The local server reads it from the provider’s environment variable:</p>
</div>
${table({
  label: 'Provider key variables',
  columns: [{ label: 'Provider' }, { label: 'Environment variable', mono: true }],
  rows: PROVIDERS.map((provider) => [provider.label, provider.envVar]),
  dense: true,
  className: 'provider-table',
})}
<div class="prose">
<p>${inline(`The remote endpoint uses the provider’s default model when a call names none. The local server needs a model: pass \`model\`, or set \`${MODEL_VAR}\`.`)}</p>
</div>`;

// ---------------------------------------------------------------------------
// Permissions
// ---------------------------------------------------------------------------

const permissions = html`${facts([
  {
    icon: 'key',
    title: 'A token does two things',
    text: 'It reads your usage and runs a review. Billing, passkeys, recovery and deletion stay behind your passkey. We keep a SHA-256 of the token, its label and its last-used time.',
  },
  {
    icon: 'file',
    title: 'The server sees what your agent passes',
    text: 'The remote endpoint receives file contents as tool arguments and nothing else from your machine. The local server reads only the paths your agent names under its working directory.',
  },
  {
    icon: 'shield',
    title: 'A hosted review goes through our server',
    text: 'The run_review tool sends the files and your provider key to bountyoperator.com. The server adds the method of the profile, calls your provider and returns the review. It stores none of it.',
  },
  {
    icon: 'lock',
    title: 'Keys stay out of the transcript',
    text: 'The provider key travels in a header or an environment variable, never as a tool argument.',
  },
  {
    icon: 'refresh',
    title: 'Stateless endpoint',
    text: 'Each request stands alone. There is no MCP session to resume and no stream held open.',
  },
  {
    icon: 'terminal',
    title: 'Local means local',
    text: 'On the local server, preparing a review, planning a gauntlet and building a packet run on your machine with no network call.',
  },
])}
<p class="fine">The <a href="/security">security page</a> has the full data flow, what is stored and how to report a vulnerability.</p>`;

// ---------------------------------------------------------------------------
// Failed calls
// ---------------------------------------------------------------------------

// The codes an agent meets first, with what each one means for the allowance.
// They are raised by web/src/review.ts and the engine; a test checks each one exists there.
export const ERROR_CODES = [
  ['hosted_profile', '`prepare_review` was called with a hosted profile. Nothing was read and nothing was counted. Call `run_review`.'],
  ['privacy_block', 'The privacy check found a secret. The result lists the file, the line and the kind of each match. Remove it and call again.'],
  ['privacy_warn', 'The privacy check found an email or an IP address. Call again with `acknowledgeWarnings: true` to send the files as they are.'],
  ['daily_used', 'The free review of the day is used. The result carries `resetsAt`, the time the next one opens.'],
  ['operator_only', '`run_review` was called with `verdict` or `panel` on an account without Operator. Those two profiles run only inside the gauntlet and a panel review. Nothing was sent to the provider and the review of the day is not used.'],
  ['review_running', 'The account is running as many reviews as its plan allows. Call again when one finishes.'],
  ['provider', 'Your provider rejected the key or the model, had no credit, hit a rate limit, failed or timed out. The review is not counted.'],
  ['provider_policy', 'Your provider blocked the request under its usage policy. The key is not the cause and the review is not counted. Call again with another model or provider, not the same one.'],
  [
    'output_withheld',
    'The model repeated its instructions instead of reviewing, so the answer was stopped and the call used one review. Run it again or choose a stronger model.',
  ],
];

const errors = html`
<div class="prose">
<p>${inline('A failed tool call comes back as a result with `isError` set and one JSON object: `error`, a sentence your agent can act on, and `code`, a value that does not change. Both servers use the same codes.')}</p>
</div>
<ul class="tool-list tool-list--commands" aria-label="Error codes">
${ERROR_CODES.map(
  ([code, text]) => html`<li class="tool-list__item">
<p class="tool-list__name"><code>${code}</code></p>
<p class="tool-list__text">${inline(text)}</p>
</li>`,
)}
</ul>
<div class="prose">
<p>${inline('`account` and `run_review` without a valid token are answered with HTTP 401 by the remote endpoint, which is what makes a client ask for the token. The local server returns the code `token`.')}</p>
</div>`;

// ---------------------------------------------------------------------------
// FAQ
// ---------------------------------------------------------------------------

const FAQ = [
  {
    q: 'Do I need an account to use the MCP server?',
    a: 'No. `list_profiles`, `prepare_review` and `build_packet` work with no account and no key, and so do the `challenge-report` and `solidity-review` prompts: your agent’s own model answers the prepared request of a core profile. An account token adds `account`, `run_review` for every profile, and the `gauntlet` prompt.',
  },
  {
    q: 'Should I use the remote endpoint or the local server?',
    a: 'The remote endpoint needs nothing installed and works on any machine the client runs on. The local server needs Node 22 or later, keeps review preparation on your machine, reads files by path and adds `run_gauntlet_plan`. The other five tools are the same on both.',
  },
  {
    q: 'What does a hosted review cost through MCP?',
    a: `\`run_review\` shares one allowance with the website: one hosted review per UTC day on a free account, any profile. A gauntlet run over MCP uses ${WORDS[HOSTED_STAGES]} hosted reviews, one for every stage but the report stage, so a full run needs an existing Operator subscription. ${NOT_COUNTED} Your model provider bills usage to your key.`,
  },
  {
    q: 'Which profiles can my agent’s own model run?',
    a: `The three core profiles: ${CORE_SENTENCE}. \`prepare_review\` returns their method and the request. Every other profile is hosted: \`prepare_review\` refuses it with \`hosted_profile\` and \`run_review\` runs it on the service, on your provider key.`,
  },
  {
    q: 'How much output can a hosted model use?',
    a: 'Reasoning and the answer share one output allowance. A streamed review (the website, and run_review from a client that reads a stream) gives the listed models that take it 64,000 tokens: Claude Opus 5.5, Sonnet 5.5 and Fable 5.1, GPT-6.1 Sol, Astra and Luna, Grok 4.7, and the models in the OpenRouter list. On OpenRouter, Gemini 3.8 Flash, Qwen3.8 27B, Qwen3.8 Max 0902, HY4 Preview and GLM 5.3 get 64,000 on every call. Everything else, including a model id you type and a call read as one answer, has 16,000. Reasoning defaults are preserved. Your provider bills the tokens used, so the larger allowance costs more only when the model needs it. The direct Gemini endpoint uses its provider allowance.',
  },
  {
    q: 'How do I check the service before a long run?',
    a: '`GET https://bountyoperator.com/api/health` returns the version, `reviews` (whether hosted reviews are on) and `profiles`. `profiles` reads `hosted` when the service carries the full method of every hosted profile. A Worker built from the public repository reads `community`: it runs the hosted profiles on short stand-in instructions.',
  },
  {
    q: 'Which clients work?',
    a: 'Any client that speaks MCP over Streamable HTTP or stdio. This page has the commands for Claude Code, Codex and Cursor.',
  },
  {
    q: 'Is the server in the MCP Registry?',
    a: 'Yes. The official MCP Registry lists the remote endpoint as `io.github.bountyoperator/bounty-operator`. The entry is published from the source repository by a GitHub workflow that signs in as the repository, so the name on the registry and the code on GitHub have one owner.',
  },
];

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

const body = docPage({
  head: {
    crumbs: [{ label: 'Bounty Operator', href: '/' }, { label: 'MCP server' }],
    title: 'Bug report review in your coding agent',
    lede: inline(
      `Your agent checks a bug report against the code before you submit. Code, Solidity and draft-report reviews run on your agent’s own model with no account. A free account adds \`run_review\` for all ${LISTED.length} review types, one a day on your own key.`,
    ),
  },
  lead: install,
  sections: [
    { id: 'example', title: 'One review, start to finish', label: 'Example', body: worked, prose: false },
    { id: 'tools', title: 'The tools it exposes', label: 'Tools', body: tools, prose: false },
    { id: 'hosted', title: 'Core and hosted profiles', body: hosted, prose: false },
    { id: 'prompts', title: 'Three slash commands', label: 'Slash commands', body: prompts, prose: false },
    { id: 'skills', title: 'Skills and the plugin', label: 'Skills and plugin', body: pack, prose: false },
    { id: 'immunefi', title: 'With Immunefi Studio’s MCP server', label: 'Immunefi Studio', body: immunefi, prose: false },
    { id: 'token', title: 'What needs an account token', label: 'Account token', body: token, prose: false },
    { id: 'permissions', title: 'What the server can reach', label: 'Permissions', body: permissions, prose: false },
    { id: 'errors', title: 'When a call fails', label: 'Failed calls', body: errors, prose: false },
    { id: 'faq', title: 'Questions', body: faq(FAQ), prose: false },
  ],
  after: closingBand({
    title: 'Prefer a browser',
    text: 'The website runs the same profiles with the same engine, and shows each finding as a card.',
    actions: [
      { label: 'Start a free review', href: '/workbench#workspace' },
      { label: 'Read the report guide', href: '/guide' },
    ],
  }),
});

export default {
  path: PATH,
  title: 'MCP server for bug bounty report review | Bounty Operator',
  nav: 'open-source',
  description:
    'Copy-paste install for the Bounty Operator MCP server in Claude Code, Codex, Cursor and OpenCode v1 or v2. Start a core review with no Bounty Operator account.',
  styles: [...DOCS_STYLES],
  scripts: ['/docs/tabs.mjs', '/docs/copy-ping.mjs'],
  jsonld: [breadcrumbsLd([{ name: 'MCP server', path: PATH }]), faqPageLd(FAQ)],
  // The day this page's own text last changed, not the legal pages' date.
  lastmod: '2026-12-22',
  body,
};
