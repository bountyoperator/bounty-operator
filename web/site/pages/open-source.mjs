// /open-source: what anyone can use for free, with the commands to start.
//
// #skills, #agent-hub and #utilities are linked from elsewhere, and the old
// /skills address redirects to #skills. The commands are the ones in README.md
// and on /mcp. Agent Hub's are from its own README.

import { button, codeBlock, html, icon, link } from '../components.mjs';
import { SITE, breadcrumbsLd } from '../layout.mjs';
import { OFFERS } from '../offers.mjs';
import { finale, worldHead } from '../scenes.mjs';

const PATH = '/open-source';
const SPRINT = OFFERS.find((offer) => offer.id === 'sprint');

const HUB = 'https://github.com/ichikuruma22-star/agent-hub';

const SKILLS = [
  {
    name: 'solidity-review',
    text: 'Lists who can call each function in your contracts, and looks for accounting bugs.',
    href: '/solidity-review',
  },
  {
    name: 'code-security-review',
    text: 'Traces input through an app, service or library to where it can do damage.',
    href: '/code-security-review',
  },
  {
    name: 'challenge-report',
    text: 'Checks every claim in a draft bug report against the code it cites, and gives one verdict.',
    href: '/challenge-report',
  },
  {
    name: 'gauntlet',
    text: 'Takes one finding through eight stages. A free account runs one stage a day, except the final verdict.',
    href: '/gauntlet',
  },
  {
    name: 'hunt-with-gate',
    text: 'Checks a finding before your agent writes the report. It runs only when you call it by name, and it never submits anything.',
    href: '/mcp#skills',
  },
];

const MORE = [
  {
    title: 'Five browser tools',
    text: 'Check a draft report, check which files a review read, find secrets, look up acceptance rates, shorten Slither output. Nothing is uploaded.',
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
${worldHead({
  name: 'tools',
  theme: 'light',
  title: 'Open-source tools to check your own code',
  lede: 'Review skills for coding agents, a command line tool, an MCP server and tools for the browser. Free, and MIT licensed.',
  actions: html`${button({ label: 'Install the skills', href: '#skills', variant: 'primary', size: 'lg' })}
      ${button({ label: 'Source on GitHub', href: SITE.source, size: 'lg', external: true, iconEnd: 'arrow-up-right' })}`,
})}

<section class="band theme-light" data-nav-band="light" id="skills" aria-labelledby="skills-heading">
  <div class="wrap twin">
    <div class="twin__text install">
      <h2 id="skills-heading" data-reveal="words">Five skills for your coding agent</h2>
      <p class="lede">The first three run on your agent’s own model, with no account.</p>
      ${command('Claude Code', 'claude plugin marketplace add bountyoperator/bounty-operator\nclaude plugin install bounty-operator@bounty-operator', 'Install the skills in Claude Code')}
      ${command('Codex, Cursor and other agents', 'npx skills add bountyoperator/bounty-operator', 'Install the skills with npx')}
    </div>
    <ul class="arrows arrows--notes">${SKILLS.map((skill) => entry({ ...skill, title: html`<code class="arrows__code">${skill.name}</code>` }))}</ul>
  </div>
</section>

<section class="band theme-dark" data-nav-band="dark" id="agent-hub" aria-labelledby="agent-hub-heading">
  <div class="wrap twin">
    <div class="twin__text">
      <h2 id="agent-hub-heading" data-reveal="words">Agent Hub: a shared chat for your coding agents</h2>
      <p class="lede">Claude Code, Codex, Gemini, Cursor and others share a chat on your computer. They can check each other’s changes, and you decide what gets passed on.</p>
      <p>${link({ label: 'Download it for Windows, macOS or Linux', href: 'https://ichikuruma22-star.github.io/agent-hub/#download', external: true })}</p>
    </div>
    <div class="twin__text install">
      ${command('With Node 22.13 or newer', `git clone ${HUB}.git\ncd agent-hub\nnode --no-warnings cli.mjs start --open`, 'Start Agent Hub from the terminal')}
      <p class="fine">249 stars and 31 forks on GitHub on 22 December 2026. ${link({ label: 'See the source', href: HUB, external: true })}</p>
    </div>
  </div>
</section>

<section class="band theme-light" data-nav-band="light" id="terminal" aria-labelledby="terminal-heading">
  <div class="wrap">
    <div class="twin twin--head">
      <h2 id="terminal-heading" data-reveal="words">In the terminal and over MCP</h2>
      <p class="lede">The same checks as a command line tool and an MCP server.</p>
    </div>
    <div class="rows">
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

<section class="band theme-dark" data-nav-band="dark" id="utilities" aria-labelledby="utilities-heading">
  <div class="wrap twin">
    <div class="twin__text">
      <h2 id="utilities-heading" data-reveal="words">More free tools</h2>
      <p class="lede">All but the last open in your browser.</p>
    </div>
    <ul class="arrows arrows--notes">${MORE.map(entry)}</ul>
  </div>
</section>

${finale({
  title: 'I can review it too',
  text: `A single change starts at ${SPRINT.price.replace('From ', '')} and takes ${SPRINT.time}.`,
  aside: button({ label: 'Services and prices', href: '/services#pricing', size: 'lg' }),
})}`;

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
  styles: ['/css/firm.css', '/css/world.css'],
  jsonld: [breadcrumbsLd([{ name: 'Open Source', path: PATH }]), sourceCodeLd],
  lastmod: '2026-12-22',
  body,
};
