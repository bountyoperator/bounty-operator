// /work: Tradi3's public contests, the seventeen published findings, and where
// to check both. The data is in site/findings.mjs.
//
// Every finding has an id (#t3-013) that other pages link to. The filters are
// an extra: without /js/work-filter.mjs they stay hidden and all findings show.

import { button, html, icon, segmented } from '../components.mjs';
import { reportCells, reportKey, severityMark } from '../exhibits.mjs';
import { COMPETITIONS, DOMAINS, FINDINGS, PDFS, PROFILES, SEVERITIES, finding, findingHref, monthOf } from '../findings.mjs';
import { breadcrumbsLd } from '../layout.mjs';
import { finale, loopObject } from '../scenes.mjs';

const PATH = '/work';

const out = ({ label, href }, context) => html`<a class="link link--external" href="${href}" target="_blank" rel="noopener noreferrer">${label}<span class="visually-hidden">, ${context}</span>${icon('arrow-up-right')}</a>`;

const totalOf = (counts) => Object.values(counts).reduce((sum, count) => sum + count, 0);

/** "17 critical, 1 high and 4 medium" */
function inWords(counts) {
  const parts = SEVERITIES.filter(({ id }) => counts[id]).map(({ id, label }) => `${counts[id]} ${label.toLowerCase()}${id === 'insight' && counts[id] > 1 ? 's' : ''}`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0];
}

/** The four findings that are built as objects, in the order of the home page. */
const OBJECTS = [
  { ref: 'T3-011', name: 'ens-bug' },
  { ref: 'T3-013', name: 'plether-bug' },
  { ref: 'T3-007', name: 'quantus-bug' },
  { ref: 'T3-005', name: 'base-bug' },
].map((entry) => ({ ...entry, finding: finding(entry.ref) }));

const objectTile = ({ name, finding: entry }) => html`<li><a class="shelf__item" href="${findingHref(entry.ref).replace(PATH, '')}">
  ${loopObject({ name, alt: '' })}
  <span class="shelf__name">${entry.title}</span>
  <span class="shelf__where">${entry.program}</span>
</a></li>`;

/** The best place first. A contest without a public leaderboard comes last. */
const BY_PLACE = [...COMPETITIONS].sort((one, other) => (parseInt(one.place, 10) || Infinity) - (parseInt(other.place, 10) || Infinity) || 0);

const contestRow = (contest) => html`<li class="contest" data-reveal>
  <p class="contest__place">${contest.place ? html`<strong>${contest.place}</strong>${contest.of && html`<span>of ${contest.of}</span>`}` : html`<strong>${totalOf(contest.counts)}</strong><span>valid report</span>`}</p>
  <div class="contest__what">
    <h3 id="${contest.id}">${contest.name}</h3>
    <p>${contest.what}</p>
    <p class="contest__when">${contest.platform}, ${monthOf(contest.date)}</p>
  </div>
  <div class="contest__found">
    ${reportCells(contest.counts)}
    <p>${inWords(contest.counts)}</p>
    <p class="contest__links">${contest.links.map((entry) => out(entry, contest.name))}</p>
  </div>
</li>`;

const findingRow = (entry) => {
  const domain = DOMAINS.find(({ id }) => id === entry.domain);
  if (!domain) throw new Error(`Finding ${entry.ref} has the unknown domain ${entry.domain}.`);
  return html`<li class="bug" id="${entry.ref.toLowerCase()}" data-severity="${entry.severity}" data-domain="${entry.domain}">
  <p class="bug__tag">${severityMark(entry.severity)}<span class="bug__ref">${entry.ref}</span></p>
  <div class="bug__name">
    <h3>${entry.title}</h3>
    <p>${entry.program}, ${monthOf(entry.date)}</p>
    <p>${entry.code}</p>
  </div>
  <p class="bug__impact">${entry.impact}</p>
  <p class="bug__links">${entry.links.map((link) => out(link, entry.title))}</p>
</li>`;
};

const SEVERITY_FILTER = [{ value: 'all', label: 'All' }, ...SEVERITIES.filter(({ id }) => FINDINGS.some((entry) => entry.severity === id)).map(({ id, label }) => ({ value: id, label }))];
const DOMAIN_FILTER = [{ value: 'all', label: 'All' }, ...DOMAINS.map(({ id, label }) => ({ value: id, label }))];

const SOURCES = [
  { label: 'Tradi3 on Immunefi', href: PROFILES.immunefi },
  { label: 'Tradi3 on Sherlock', href: PROFILES.sherlock },
  { label: 'Tradi3 on Cantina', href: PROFILES.cantina },
  PDFS.ens,
  PDFS.quantus,
];

const body = html`
<header class="shelf theme-dark" data-nav-band="dark">
  <div class="wrap">
    <h1 class="display" data-reveal="words">17 published findings from eight public contests</h1>
    <p class="lede" data-reveal>I was 67th on Immunefi’s all-time leaderboard on 14 December 2026, with 44 paid reports.</p>
    <ul class="shelf__row">${OBJECTS.map(objectTile)}</ul>
  </div>
</header>

<section class="band theme-light" data-nav-band="light" id="contests" aria-labelledby="contests-heading">
  <div class="wrap">
    <div class="twin twin--head">
      <h2 id="contests-heading" data-reveal="words">The contests</h2>
      <div class="twin__text">
        <p class="lede">Everyone works on the same code at the same time, and the platform decides which reports count.</p>
        ${reportKey()}
      </div>
    </div>
    <ol class="contests">${BY_PLACE.map(contestRow)}</ol>
    <p class="fine contests__note">When several people report the same bug, Immunefi counts each paid report as valid, and so does this list. Places were read from the public leaderboards on 14 December 2026.</p>
  </div>
</section>

<section class="band theme-dark" data-nav-band="dark" id="findings" aria-labelledby="findings-heading" data-findings>
  <div class="wrap">
    <div class="twin twin--head">
      <h2 id="findings-heading" data-reveal="words">The 17 findings</h2>
      <p class="lede">The worst come first. Each one links to a public source.</p>
    </div>
    <form class="filters" data-filters>
      <div class="filters__group"><span class="filters__label" aria-hidden="true">Severity</span>${segmented({ name: 'severity', label: 'Severity', options: SEVERITY_FILTER, value: 'all' })}</div>
      <div class="filters__group"><span class="filters__label" aria-hidden="true">Code</span>${segmented({ name: 'domain', label: 'Code', options: DOMAIN_FILTER, value: 'all' })}</div>
      <p class="filters__count" role="status" data-filter-count>Showing ${FINDINGS.length} of ${FINDINGS.length} published findings.</p>
    </form>
    <ol class="bugs">${FINDINGS.map(findingRow)}</ol>
    <p class="bugs__none" data-filter-none hidden>No published finding matches both filters. Pick another severity or kind of code.</p>
  </div>
</section>

<section class="band theme-light" data-nav-band="light" id="sources" aria-labelledby="sources-heading">
  <div class="wrap twin">
    <div class="twin__text">
      <h2 id="sources-heading" data-reveal="words">Check it yourself</h2>
      <p class="lede">The two PDFs are Immunefi’s own reports of the ENS and Quantus contests, with every valid finding in them.</p>
    </div>
    <ul class="arrows">${SOURCES.map((entry) => html`<li><a href="${entry.href}" target="_blank" rel="noopener noreferrer"><span>${entry.label}</span>${icon('arrow-up-right')}</a></li>`)}</ul>
  </div>
</section>

${finale({
  title: 'Send me your code',
  text: 'A link or a few lines about it is enough. You’ll have a fixed price within 24 hours.',
  aside: button({ label: 'See what it costs', href: '/services#pricing', size: 'lg' }),
})}`;

export default {
  path: PATH,
  title: 'Public Contests & Published Findings | Bounty Operator',
  description: 'Eight public audit contests and seventeen published findings by Tradi3, each linked to its source. 67th all-time on Immunefi on 14 December 2026.',
  nav: 'work',
  styles: ['/css/firm.css', '/css/world.css'],
  scripts: ['/js/evidence.mjs', '/js/objects.mjs', '/js/work-filter.mjs'],
  jsonld: [breadcrumbsLd([{ name: 'Track Record', path: PATH }])],
  lastmod: '2026-12-22',
  body,
};
