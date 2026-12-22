// /work: Tradi3's public contests, the seventeen published findings, and where
// to check both. The data is in site/findings.mjs.
//
// Every finding has an id (#t3-013) that other pages link to. The filters are
// an extra: without /js/work-filter.mjs they stay hidden and all findings show.

import { button, closingBand, html, icon, segmented } from '../components.mjs';
import { reportCells, reportKey, severityMark } from '../exhibits.mjs';
import { COMPETITIONS, DOMAINS, FINDINGS, PDFS, PROFILES, SEVERITIES, monthOf } from '../findings.mjs';
import { breadcrumbsLd } from '../layout.mjs';

const PATH = '/work';

const out = ({ label, href }, context) => html`<a class="link link--external" href="${href}" target="_blank" rel="noopener noreferrer">${label}<span class="visually-hidden">, ${context}</span>${icon('arrow-up-right')}</a>`;

const totalOf = (counts) => Object.values(counts).reduce((sum, count) => sum + count, 0);

/** "17 critical, 1 high and 4 medium" */
function inWords(counts) {
  const parts = SEVERITIES.filter(({ id }) => counts[id]).map(({ id, label }) => `${counts[id]} ${label.toLowerCase()}${id === 'insight' && counts[id] > 1 ? 's' : ''}`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0];
}

const placeOf = (contest) => {
  if (!contest.place) return `${totalOf(contest.counts)} valid report`;
  return contest.of ? `${contest.place} of ${contest.of}` : `${contest.place} place`;
};

const contestRow = (contest) => html`<li class="twin">
  <div>
    <h3 id="${contest.id}">${contest.name}</h3>
    <p class="contest__when">${contest.platform}, ${monthOf(contest.date)}</p>
    <p>${contest.what}</p>
  </div>
  <div>
    <p class="contest__head"><span class="place__n">${placeOf(contest)}</span><span class="contest__links">${contest.links.map((entry) => out(entry, contest.name))}</span></p>
    ${reportCells(contest.counts)}
    <p>${inWords(contest.counts)}</p>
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
<div class="wrap">
  <header class="page-head page-field">
    <h1>Eight public contests, seventeen published findings</h1>
    <p class="lede">Tradi3 was 67th on Immunefi’s all-time leaderboard on 14 December 2026, with 44 paid reports published there.</p>
    <div class="cluster page-head__actions">
      ${button({ label: 'Request an audit', href: '/contact', variant: 'primary', size: 'lg' })}
      ${button({ label: 'Read the findings', href: '#findings', size: 'lg' })}
    </div>
  </header>
</div>

<section class="section" id="contests" aria-labelledby="contests-heading">
  <div class="wrap">
    <div class="twin twin--head">
      <h2 id="contests-heading">The contests</h2>
      <div class="twin__text">
        <p class="lede">Everyone reads the same code at the same time, and the platform decides what counts.</p>
        ${reportKey()}
      </div>
    </div>
    <ol class="rows rows--tight contests">${COMPETITIONS.map(contestRow)}</ol>
    <p class="fine places__note">Immunefi counts a paid duplicate as a valid report, and so do the squares. Places were read from the public leaderboards on 14 December 2026.</p>
  </div>
</section>

<section class="section section--tint" id="findings" aria-labelledby="findings-heading" data-findings>
  <div class="wrap">
    <div class="twin twin--head">
      <h2 id="findings-heading">The findings, in plain words</h2>
      <p class="lede">The worst come first. Each one links to where it was published.</p>
    </div>
    <form class="filters" data-filters>
      <div class="filters__group"><span class="filters__label" aria-hidden="true">Severity</span>${segmented({ name: 'severity', label: 'Severity', options: SEVERITY_FILTER, value: 'all' })}</div>
      <div class="filters__group"><span class="filters__label" aria-hidden="true">Code</span>${segmented({ name: 'domain', label: 'Code', options: DOMAIN_FILTER, value: 'all' })}</div>
      <p class="filters__count" role="status" data-filter-count>Showing ${FINDINGS.length} of ${FINDINGS.length} published findings.</p>
    </form>
    <ol class="bugs">${FINDINGS.map(findingRow)}</ol>
    <p class="bugs__none" data-filter-none hidden>None of the published findings is both. Pick another severity or kind of code.</p>
  </div>
</section>

<section class="section" id="sources" aria-labelledby="sources-heading">
  <div class="wrap twin">
    <div class="twin__text">
      <h2 id="sources-heading">Check it yourself</h2>
      <p class="lede">The platforms keep the record. The two PDFs are Immunefi’s own reports of the ENS and Quantus contests, with every valid finding in them.</p>
    </div>
    <ul class="arrows">${SOURCES.map((entry) => html`<li><a href="${entry.href}" target="_blank" rel="noopener noreferrer"><span>${entry.label}</span>${icon('arrow-up-right')}</a></li>`)}</ul>
  </div>
</section>

<div class="wrap">
  ${closingBand({
    title: 'Find it before a contest does',
    text: 'Send the repository or a few lines about it. You get a fixed price within 24 hours.',
    actions: [
      { label: 'Request an audit', href: '/contact' },
      { label: 'See what it costs', href: '/services#pricing' },
    ],
  })}
</div>`;

export default {
  path: PATH,
  title: 'Past Competitions & Published Findings | Bounty Operator',
  description: 'Eight public audit contests and seventeen published findings by Tradi3, each linked to its source. 67th all-time on Immunefi on 14 December 2026.',
  nav: 'work',
  styles: ['/css/firm.css'],
  scripts: ['/js/evidence.mjs', '/js/work-filter.mjs'],
  jsonld: [breadcrumbsLd([{ name: 'Track Record', path: PATH }])],
  lastmod: '2026-12-22',
  body,
};
