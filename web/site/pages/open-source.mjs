// /open-source: what anyone can use for free, with the commands to start.
//
// #skills, #agent-hub and #utilities are linked from elsewhere, and the old
// /skills address redirects to #skills. The commands are the ones in README.md
// and on /mcp. Agent Hub's are from its own README.

import { button, closingBand, codeBlock, html, icon, link } from '../components.mjs';
import { SITE, breadcrumbsLd } from '../layout.mjs';
import { OFFERS } from '../offers.mjs';

const PATH = '/open-source';
const SPRINT = OFFERS.find((offer) => offer.id === 'sprint');

const HUB = 'https://github.com/ichikuruma22-star/agent-hub';

const SKILLS = [
  {
    name: 'solidity-review',
    text: 'Maps who can call what in your contracts, and looks for accounting that breaks.',
    href: '/solidity-review',
  },
  {
    name: 'code-security-review',
    text: 'Follows input through an app, a service or a library to the place where it does harm.',
    href: '/code-security-review',
  },
  {
    name: 'challenge-report',
    text: 'Checks every claim in a draft bug report against the code it cites, and gives one verdict.',
    href: '/challenge-report',
  },
  {
    name: 'gauntlet',
    text: 'Takes one finding through eight stages. A free account runs one stage a day, any stage but the last.',
    href: '/gauntlet',
  },
  {
    name: 'hunt-with-gate',
    text: 'Stops a weak finding before a report is written. You start it by name, and it never sends anything.',
    href: '/mcp#skills',
  },
];

const MORE = [
  {
    title: 'Five browser tools',
    text: 'Check a draft report, verify a packet, find secrets, look up acceptance rates, shorten Slither output. Nothing is uploaded.',
    href: '/tools',
  },
  {
    title: 'Report templates',
    text: 'For Immunefi, Sherlock, Cantina, HackerOne and GitHub, with a Foundry test to fill in.',
    href: '/templates',
  },
  {
    title: 'Bug bounty board',
    text: 'Every public program on eight platforms, and what it costs to file there.',
    href: '/board',
  },
  {
    title: 'Review workbench',
    text: 'Check a report or a contract in the browser, on a model of your own.',
    href: '/workbench',
  },
  {
    title: 'RAM Raccoon',
    text: 'Shows what is using your computer’s memory when many agents run at once.',
    href: 'https://github.com/krutftw/ramraccoon',
    external: true,
  },
];

const command = (name, code, label) => codeBlock({ code, name, label, numbers: false, copy: true, wrap: true });

const entry = ({ title, text, href, external }) => html`<li><a href="${href}"${external && html` target="_blank" rel="noopener noreferrer"`}><span>${title}<span class="arrows__note">${text}</span></span>${icon(external ? 'arrow-up-right' : 'arrow-right')}</a></li>`;

const body = html`
<div class="wrap">
  <header class="page-head page-field">
    <h1>Open-source tools to check your own code</h1>
    <p class="lede">Review skills for coding agents, a command line tool, an MCP server and tools for the browser. Free, and MIT licensed.</p>
    <div class="cluster page-head__actions">
      ${button({ label: 'Install the skills', href: '#skills', variant: 'primary', size: 'lg' })}
      ${button({ label: 'Source on GitHub', href: SITE.source, size: 'lg', external: true, iconEnd: 'arrow-up-right' })}
    </div>
  </header>
</div>

<section class="section" id="skills" aria-labelledby="skills-heading">
  <div class="wrap twin">
    <div class="twin__text install">
      <h2 id="skills-heading">Five skills for your coding agent</h2>
      <p class="lede">The first three run on your agent’s own model, with no account.</p>
      ${command('Claude Code', 'claude plugin marketplace add bountyoperator/bounty-operator\nclaude plugin install bounty-operator@bounty-operator', 'Install the skills in Claude Code')}
      ${command('Codex, Cursor and other agents', 'npx skills add bountyoperator/bounty-operator', 'Install the skills with npx')}
    </div>
    <ul class="arrows arrows--notes">${SKILLS.map((skill) => entry({ ...skill, title: html`<code class="arrows__code">${skill.name}</code>` }))}</ul>
  </div>
</section>

<section class="section section--tint" id="agent-hub" aria-labelledby="agent-hub-heading">
  <div class="wrap twin">
    <div class="twin__text">
      <h2 id="agent-hub-heading">Agent Hub: one room for all your agents</h2>
      <p class="lede">Claude Code, Codex, Gemini, Cursor and others share a chat on your computer. One makes a change, another checks it, and you decide what gets passed on.</p>
      <p>${link({ label: 'Download it for Windows, macOS or Linux', href: 'https://ichikuruma22-star.github.io/agent-hub/#download', external: true })}</p>
    </div>
    <div class="twin__text install">
      ${command('With Node 22.13 or newer', `git clone ${HUB}.git\ncd agent-hub\nnode --no-warnings cli.mjs start --open`, 'Start Agent Hub from the terminal')}
      <p class="fine">249 stars and 31 forks on GitHub on 22 December 2026. ${link({ label: 'See the source', href: HUB, external: true })}</p>
    </div>
  </div>
</section>

<section class="section" id="terminal" aria-labelledby="terminal-heading">
  <div class="wrap">
    <div class="twin twin--head">
      <h2 id="terminal-heading">In the terminal and over MCP</h2>
      <p class="lede">The same checks, without leaving the project you are in.</p>
    </div>
    <div class="rows rows--tight">
      <div class="twin">
        <div class="twin__text">
          <h3>bounty-kit</h3>
          <p>Finds secrets before you share files, turns Slither output into a short queue, and counts how often each kind of bug was accepted. Python 3.10 or newer, no other packages.</p>
          <p>${link({ label: 'All commands', href: `${SITE.source}#cli-reference`, external: true })}</p>
        </div>
        <div class="install">${command('Install', 'pip install "git+https://github.com/bountyoperator/bounty-operator@v0.9.24"', 'Install bounty-kit with pip')}</div>
      </div>
      <div class="twin">
        <div class="twin__text">
          <h3>MCP server</h3>
          <p>Gives your agent the reviews as tools. The three core reviews need no account. Connect to ours, or run it yourself with Node 22 or newer.</p>
          <p class="cluster"><a class="link" href="/mcp">Set up another client</a><a class="link" href="/dl/SHA256SUMS.txt">Checksums</a></p>
        </div>
        <div class="twin__text install">
          ${command('Claude Code, our server', 'claude mcp add --transport http bounty-operator https://bountyoperator.com/api/mcp', 'Connect Claude Code to the hosted MCP server')}
          ${command('Claude Code, your machine', 'claude mcp add --transport stdio bounty-operator -- npx -y https://bountyoperator.com/dl/bounty-operator-mcp.tgz', 'Run the MCP server on your own machine')}
        </div>
      </div>
    </div>
  </div>
</section>

<section class="section" id="utilities" aria-labelledby="utilities-heading">
  <div class="wrap twin">
    <div class="twin__text">
      <h2 id="utilities-heading">More free tools</h2>
      <p class="lede">All but the last open in your browser.</p>
    </div>
    <ul class="arrows arrows--notes">${MORE.map(entry)}</ul>
  </div>
</section>

<div class="wrap">
  ${closingBand({
    title: 'Have a person read it too',
    text: `Tradi3 reviews a single change ${SPRINT.price.toLowerCase()}, in ${SPRINT.time}.`,
    actions: [
      { label: 'Request an audit', href: '/contact' },
      { label: 'Services and prices', href: '/services#pricing' },
    ],
  })}
</div>`;

const sourceCodeLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareSourceCode',
  name: 'Bounty Operator Open-Source Kit',
  codeRepository: SITE.source,
  license: 'https://opensource.org/license/mit',
  programmingLanguage: ['JavaScript', 'TypeScript', 'Python', 'Solidity', 'Rust'],
  author: {
    '@type': 'Person',
    name: SITE.builder.name,
    url: SITE.builder.url,
  },
};

export default {
  path: PATH,
  title: 'Open-source security tools and agent skills | Bounty Operator',
  description: 'Free, MIT-licensed security review skills for coding agents, Agent Hub, a command line tool, an MCP server and browser tools, made by Tradi3.',
  nav: 'open-source',
  styles: ['/css/firm.css'],
  jsonld: [breadcrumbsLd([{ name: 'Open Source', path: PATH }]), sourceCodeLd],
  lastmod: '2026-12-22',
  body,
};
