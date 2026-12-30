// The site search: Ctrl K, Cmd K, or Search in the header.
//
// The list is built with createElement and textContent, so nothing that is
// typed or listed is ever read as markup, and nothing is stored.

/** What can be found. `words` are searched and not shown. tests/firm-pages.test.mjs holds the prices to site/offers.mjs. */
export const ENTRIES = Object.freeze([
  { label: 'Services and prices', hint: 'Four kinds of audit, each at a fixed price', href: '/services', words: 'pricing cost quote offer' },
  { label: 'Request an audit', hint: 'You get a fixed price within 24 hours', href: '/contact', words: 'contact quote scope book hire email' },
  { label: 'Pull request audit', hint: 'From $4,500, 3 to 5 working days', href: '/services#tier-sprint', words: 'pr diff sprint hotfix feature hook fast price' },
  { label: 'Pre-contest audit', hint: 'From $9,500, 5 to 8 working days', href: '/services#pre-contest', words: 'bounty readiness immunefi cantina sherlock price' },
  { label: 'Full protocol audit', hint: 'From $18,000, 2 to 3 weeks', href: '/services#tier-core', words: 'smart contract solidity rust zk price' },
  { label: 'Monthly retainer', hint: 'From $6,500 / month, up to 25 hours a month', href: '/services#tier-retainer', words: 'ongoing subscription price' },
  { label: 'Track record', hint: 'Eight contests, seventeen published findings', href: '/work', words: 'results portfolio leaderboard reports pdf critical immunefi plether ens firelight quantus metric morpho midnight stableswap base azul' },
  { label: 'How AI is used in an audit', hint: 'Four steps, and the twelve questions a finding has to answer', href: '/systems', words: 'systems agents checks method privacy' },
  { label: 'Open-source tools', hint: 'Skills for coding agents, Utazora, a command line tool', href: '/open-source', words: 'skills mit claude codex cursor cli github utazora agent hub' },
  { label: 'Browser tools', hint: 'Report check, packet verifier, secret check and two more', href: '/tools', words: 'free slither acceptance rates sha-256' },
  { label: 'MCP server', hint: 'Set it up in Claude Code, Codex, Cursor and others', href: '/mcp', words: 'install token remote stdio' },
  { label: 'Bug bounty board', hint: 'Every public program on eight platforms', href: '/board', words: 'programs contests rewards scope' },
  { label: 'Copy the skills install command', hint: 'npx skills add bountyoperator/bounty-operator', copy: 'npx skills add bountyoperator/bounty-operator', words: 'install claude codex cursor' },
  { label: 'Copy the audit email address', hint: 'audits@bountyoperator.com', copy: 'audits@bountyoperator.com', words: 'contact' },
]);

/** The entries that hold every word of the query. Those named after it come first. */
export function search(entries, query) {
  const wanted = query.trim().toLowerCase();
  const named = (entry) => Number(entry.label.toLowerCase().includes(wanted));
  return entries
    .filter((entry) => {
      const text = `${entry.label} ${entry.hint} ${entry.words}`.toLowerCase();
      return wanted.split(/\s+/).every((word) => text.includes(word));
    })
    .sort((a, b) => named(b) - named(a));
}

function init() {
  const byId = (id) => document.getElementById(id);
  const dialog = byId('cmdk-dialog');
  const input = byId('cmdk-input');
  const list = byId('cmdk-list');
  const empty = byId('cmdk-empty');
  const status = byId('cmdk-status');
  if (!dialog?.showModal) return;

  let active = 0;

  function select(index) {
    const options = list.querySelectorAll('[role="option"]');
    active = index;
    options.forEach((option, at) => option.setAttribute('aria-selected', String(at === index)));
    if (options.length) input.setAttribute('aria-activedescendant', options[index].id);
    else input.removeAttribute('aria-activedescendant');
    return options[index];
  }

  function part(name, text) {
    const span = document.createElement('span');
    span.className = `cmdk__item-${name}`;
    span.textContent = text;
    return span;
  }

  /** A link for a page, so it opens in a new tab like any other; a button for what is copied. */
  function option(entry, index) {
    const item = document.createElement(entry.href ? 'a' : 'button');
    if (entry.href) item.href = entry.href;
    else {
      item.type = 'button';
      item.dataset.text = entry.copy;
    }
    item.id = `cmdk-option-${index}`;
    item.className = 'cmdk__item';
    item.tabIndex = -1;
    item.setAttribute('role', 'option');
    item.append(part('label', entry.label), part('hint', entry.hint));
    const row = document.createElement('li');
    row.setAttribute('role', 'none');
    row.append(item);
    return row;
  }

  function show() {
    const found = search(ENTRIES, input.value);
    list.replaceChildren(...found.map(option));
    empty.hidden = found.length > 0;
    status.textContent = '';
    select(0);
  }

  function open() {
    input.value = '';
    show();
    dialog.showModal();
    input.focus();
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = 'Copied';
    } catch {
      status.textContent = `Not copied: ${text}`;
    }
  }

  input.addEventListener('input', show);
  input.addEventListener('keydown', (event) => {
    const count = list.childElementCount;
    if (event.key === 'Enter') {
      event.preventDefault();
      list.querySelector('[aria-selected="true"]')?.click();
    } else if (event.key === 'Escape') {
      // A search field would only empty itself on the first press.
      event.preventDefault();
      dialog.close();
    } else if (count && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      select((active + step + count) % count).scrollIntoView({ block: 'nearest' });
    }
  });

  const optionAt = (event) => event.target.closest?.('[role="option"]');
  list.addEventListener('pointermove', (event) => {
    const item = optionAt(event);
    if (item && item.getAttribute('aria-selected') !== 'true') select([...list.children].indexOf(item.parentElement));
  });
  list.addEventListener('click', (event) => {
    const item = optionAt(event);
    if (!item) return;
    if (item.dataset.text) copy(item.dataset.text);
    // The link does the rest. A new tab leaves the search open.
    else if (!event.ctrlKey && !event.metaKey && !event.shiftKey) dialog.close();
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  document.addEventListener('click', (event) => {
    if (event.target.closest?.('[data-cmdk-open]')) open();
  });
  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (dialog.open) dialog.close();
      else open();
    }
  });
}

if (typeof document !== 'undefined') init();
