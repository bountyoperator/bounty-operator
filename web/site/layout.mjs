// The page shell: <head>, site header, footer and the JSON-LD helpers.
//
// scripts/build-site.mjs calls renderPage(page, site) for every page module
// under web/site/pages. The page contract is documented in COMPONENTS.md.

import { attrs, brandMark, button, cx, esc, html, icon, inline, raw, textOf } from './components.mjs';

export const SITE = {
  origin: 'https://bountyoperator.com',
  name: 'Bounty Operator',
  promise: 'Smart contract audits, with a test for every serious finding.',
  summary:
    'Security audits by Tradi3 for Solidity, Rust and TypeScript. Every serious finding comes with a test you can run.',
  defaultImage: '/social-firm-v1.png',
  iconVersion: 'bo-v6',
  source: 'https://github.com/bountyoperator/bounty-operator',
  x: '@BountyOperator',
  xUrl: 'https://x.com/BountyOperator',
  // The forum: GitHub Discussions on the source repository. /support routes each kind of request.
  forum: 'https://github.com/bountyoperator/bounty-operator/discussions',
  audits: 'audits@bountyoperator.com',
  support: 'support@bountyoperator.com',
  security: 'security@bountyoperator.com',
  // The founder's public Immunefi profile, the other places the same handle
  // publishes, and the handle credited as twitter:creator in link previews.
  builder: {
    name: 'Tradi3',
    url: 'https://immunefi.com/profile/Tradi3/',
    sameAs: [
      'https://audits.sherlock.xyz/watson/Tradi3',
      'https://cantina.xyz/u/Tradi3',
      'https://x.com/Tradi3_',
    ],
    x: '@Tradi3_',
  },
  // Keep in step with --bg in web/public/css/base.css and web/public/site.webmanifest.
  themeColor: '#121411',
};

/** Self-hosted webfonts preloaded before first paint (100% font-src 'self'): headings, then text. */
export const FONT_FILES = Object.freeze([
  '/fonts/archivo-latin-wdth.woff2',
  '/fonts/geist-latin.woff2',
]);

/** The design contract emitted as the first child of every <body>. DESIGN.md holds the full record. */
export const DESIGN_CONTRACT = `<!--
THESIS: From the outside it looks fine. Every part passes its own check. The bug is where two parts meet. The site shows that with objects you can look into.
WORLD: Travertine, brushed titanium, black metal and clear glass, by day on stone (#F4F3EE) and by night on obsidian (#121411). One acid green (#C8FF2E) for light and action, one orange (#FF5A1F) for the bug and nothing else.
TYPE: Archivo set tight for headings, Geist for reading, Geist Mono for code. All self-hosted.
FIRST VIEWPORT: A closed vault in the sun. The pointer looks through its wall. Scrolling opens it.
FINISH: Strict CSP (no inline styles or scripts), text contrast at WCAG 2.2 AA, motion on by default with a Pause and Play button in the footer. See DESIGN.md.
-->`;

/**
 * Global firm navigation. `requires` hides an item until that page exists in
 * the active build set (so isolated fixture builds keep zero dead links).
 */
export const NAV = [
  { id: 'services', label: 'Services', href: '/services', requires: '/services' },
  { id: 'work', label: 'Track Record', href: '/work', requires: '/work' },
  { id: 'systems', label: 'How AI Fits In', href: '/systems', requires: '/systems' },
  { id: 'open-source', label: 'Open Source', href: '/open-source', requires: '/open-source' },
];

/** The id of the header navigation: the mobile Menu button names it in aria-controls. */
export const NAV_ID = 'site-nav';

export function absoluteUrl(path) {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE.origin}${path.startsWith('/') ? path : `/${path}`}`;
}

function isIndexable(page) {
  return !page.dev && !/noindex/i.test(page.robots ?? '');
}

// ---------------------------------------------------------------------------
// JSON-LD
// ---------------------------------------------------------------------------

/** Serialise JSON so it cannot close the script element or start a comment. */
function jsonForScript(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

function jsonLdScript(data) {
  return html`<script type="application/ld+json">${raw(jsonForScript(data))}</script>`;
}

export function organizationLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE.name,
    url: `${SITE.origin}/`,
    logo: absoluteUrl(`/icon-512.png?v=${SITE.iconVersion}`),
    email: SITE.support,
    founder: {
      '@type': 'Person',
      name: SITE.builder.name,
      url: SITE.builder.url,
      sameAs: SITE.builder.sameAs,
    },
    sameAs: [SITE.source, SITE.xUrl],
  };
}

/**
 * The site itself. A search engine takes the name it prints above a result from
 * this block on the home page, and the alternate names tell it that the one-word
 * spelling and the domain mean the same site.
 */
export function websiteLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE.name,
    alternateName: ['BountyOperator', 'bountyoperator.com'],
    url: `${SITE.origin}/`,
  };
}

/** Institutional security audit firm structured data for the homepage and /services. */
export function professionalServiceLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: SITE.name,
    url: `${SITE.origin}/`,
    image: absoluteUrl(SITE.defaultImage),
    description: SITE.summary,
    email: SITE.audits,
    founder: {
      '@type': 'Person',
      name: SITE.builder.name,
      url: SITE.builder.url,
      sameAs: SITE.builder.sameAs,
    },
    serviceType: [
      'Smart Contract Security Audit',
      'DeFi and EVM Protocol Audit',
      'Rust and Chain Runtime Security Review',
      'Pre-Launch and PR Diff Security Review',
      'Continuous Security Retainer',
      'Off-Chain, API and Wallet Infrastructure Security Audit',
    ],
    areaServed: 'Worldwide',
    sameAs: [SITE.source, SITE.xUrl],
  };
}

/**
 * An answer as plain text. An answer on the page may end with a link to the page
 * that says more; read aloud or quoted by a search engine that label is a stray
 * word, so a link that follows the last sentence is left out.
 */
function answerText(answer) {
  const markup = html`${inline(answer)}`.toString().replace(/([.!?])\s*<a\b[^>]*>[^<]*<\/a>\s*$/, '$1');
  return textOf(raw(markup));
}

/** faqPageLd([{ q, a }]) takes the same items as the faq() component. */
export function faqPageLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: textOf(item.q),
      acceptedAnswer: { '@type': 'Answer', text: answerText(item.a) },
    })),
  };
}

/** breadcrumbsLd([{ name: 'Tools', path: '/tools' }, { name: 'Report check', path: '/tools/report-check' }]) */
export function breadcrumbsLd(trail) {
  const crumbs = [{ name: SITE.name, path: '/' }, ...trail];
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

// ---------------------------------------------------------------------------
// <head>
// ---------------------------------------------------------------------------

function socialTags(page, canonical) {
  const og = page.og ?? {};
  const title = og.title ?? page.title;
  const description = og.description ?? page.description;
  const image = absoluteUrl(og.image ?? SITE.defaultImage);
  const usesDefaultImage = !og.image;
  const width = og.width ?? (usesDefaultImage ? 1200 : null);
  const height = og.height ?? (usesDefaultImage ? 630 : null);
  const alt =
    og.alt ??
    `${SITE.name}: I audit smart contracts and prove the bugs I find. A tall vault cut open at night, with one green line of light through its glass chambers.`;

  return html`
<meta property="og:type" content="${og.type ?? 'website'}">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">${canonical && html`
<meta property="og:url" content="${canonical}">`}
<meta property="og:image" content="${image}">${width && html`
<meta property="og:image:width" content="${width}">`}${height && html`
<meta property="og:image:height" content="${height}">`}
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="${SITE.x}">
<meta name="twitter:creator" content="${SITE.builder.x}">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${image}">
<meta name="twitter:image:alt" content="${alt}">`;
}

function head(page, site) {
  const indexable = isIndexable(page);
  const canonical = indexable ? absoluteUrl(page.path) : null;
  const robots = page.robots ?? (page.dev ? 'noindex, nofollow' : null);
  const styles = ['/css/base.css', ...(page.styles ?? [])];
  const baseScripts = ['/js/motion.mjs', '/js/cmdk.mjs'].filter((src) => site.has(src));
  const scripts = [...new Set([...baseScripts, ...(page.scripts ?? [])])];
  const preloads = site.preloadsFor ? site.preloadsFor(page) : (page.preload ?? []);
  const fonts = FONT_FILES.filter((href) => site.has(href));

  return html`<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${page.title}</title>
<meta name="description" content="${page.description}">${canonical && html`
<link rel="canonical" href="${canonical}">`}${robots && html`
<meta name="robots" content="${robots}">`}
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="${SITE.themeColor}">${socialTags(page, canonical)}
<link rel="icon" href="/favicon.ico?v=${SITE.iconVersion}" sizes="48x48">
<link rel="icon" href="/icon.svg?v=${SITE.iconVersion}" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=${SITE.iconVersion}">
<link rel="manifest" href="/site.webmanifest?v=${SITE.iconVersion}">
${fonts.map((href) => html`<link rel="preload" href="${href}" as="font" type="font/woff2" crossorigin>
`)}<script src="/theme.js"></script>${styles.map((href) => html`
<link rel="stylesheet" href="${href}">`)}${preloads.map((href) => html`
<link rel="modulepreload" href="${href}" fetchpriority="low">`)}${scripts.map((src) => html`
<script type="module" src="${src}" fetchpriority="low"></script>`)}${(page.jsonld ?? []).map((data) => html`
${jsonLdScript(data)}`)}
</head>`;
}

// ---------------------------------------------------------------------------
// Header and footer
// ---------------------------------------------------------------------------

function auditCtaHref(page, site) {
  if (page.path === '/contact') return '#audit-request';
  if (site.has('/contact')) return '/contact';
  return '/';
}

function siteHeader(page, site) {
  const items = NAV.filter((item) => !item.requires || site.has(item.requires)).map((item) => {
    const linkAttrs = attrs({ href: item.href, 'aria-current': page.nav === item.id ? 'page' : null });
    return html`<li><a${linkAttrs}>${item.label}</a></li>`;
  });

  const cmdkTrigger = html`<button type="button" class="cmdk-trigger" data-cmdk-open aria-label="Search the site" aria-keyshortcuts="Meta+K Control+K">Search</button>`;

  const cta = button({
    label: 'Request an audit',
    href: auditCtaHref(page, site),
    variant: 'primary',
    size: 'sm',
    iconEnd: 'arrow-up-right',
    className: 'site-header__cta',
  });

  // Two bars that cross when the menu opens (styled under :root[data-js]).
  const menu = html`<button class="btn btn--quiet btn--icon site-header__menu" type="button" aria-expanded="false" aria-controls="${NAV_ID}" data-menu-toggle><span class="menu-bars" aria-hidden="true"><span class="menu-bar menu-bar--top"></span><span class="menu-bar menu-bar--bot"></span></span><span class="visually-hidden">Menu</span></button>`;

  return html`<header class="site-header">
<div class="wrap site-header__shell">
<div class="site-header__inner">
<a class="brand" href="/">${brandMark()}<span class="brand__name">${SITE.name}</span></a>
<nav class="site-nav" id="${NAV_ID}" aria-label="Main"><ul>${items}</ul></nav>
<div class="site-header__actions">
${cmdkTrigger}
${cta}
${menu}
</div>
</div>
</div>
</header>`;
}

function footerColumn(title, links) {
  const items = links.filter(Boolean).map((entry) => {
    if (entry.external) {
      return html`<li><a href="${entry.href}" target="_blank" rel="noopener noreferrer">${entry.label}${icon('arrow-up-right')}</a></li>`;
    }
    return html`<li><a href="${entry.href}">${entry.label}</a></li>`;
  });
  return html`<nav class="site-footer__col" aria-label="${title}"><h2 class="site-footer__title">${title}</h2><ul>${items}</ul></nav>`;
}

function siteFooter(page, site) {
  const optional = (path, label) => (site.has(path) ? { href: path, label } : null);
  // A page that ends on the vault at night has just said this, so there the footer is only its links.
  const said = /<section class="finale /.test(String(page.body));
  const last = html`
<p class="site-footer__promise">${SITE.promise}</p>
<p class="site-footer__cta">${button({ label: 'Request an audit', href: auditCtaHref(page, site), variant: 'primary', iconEnd: 'arrow-up-right' })}</p>`;

  return html`<footer class="site-footer theme-dark">
<div class="wrap site-footer__grid">
<div class="site-footer__brand">
<a class="brand" href="/">${brandMark()}<span class="brand__name">${SITE.name}</span></a>${!said && last}
</div>
${footerColumn('Firm', [
    optional('/services', 'Services'),
    optional('/work', 'Track record'),
    optional('/systems', 'How AI fits in'),
    optional('/contact', 'Request an audit'),
    optional('/security', 'Security'),
    { href: SITE.source, label: 'GitHub', external: true },
    { href: SITE.xUrl, label: 'Updates on X', external: true },
  ])}
${footerColumn('Open source & legal', [
    optional('/open-source', 'Open source & skills'),
    optional('/tools', 'Free tools'),
    { href: '/privacy', label: 'Privacy' },
    { href: '/terms', label: 'Terms' },
    optional('/licenses', 'Licences'),
    optional('/support', 'Support'),
  ])}
</div>
<div class="wrap">
<div class="site-footer__base">
<p>Built by <a href="${SITE.builder.url}" target="_blank" rel="noopener noreferrer">${SITE.builder.name}</a></p>
<p><button class="motion-toggle" type="button" data-motion-toggle hidden>Pause motion</button></p>
<p><a href="mailto:${SITE.audits}">${SITE.audits}</a></p>
</div>
</div>
</footer>`;
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

const EMPTY_SITE = { has: () => false, pages: [] };

function cmdkDialog() {
  return html`<dialog id="cmdk-dialog" class="dialog cmdk" aria-labelledby="cmdk-title" closedby="any">
<header class="cmdk__head">
${icon('search')}
<h2 id="cmdk-title" class="visually-hidden">Search the site</h2>
<input id="cmdk-input" class="cmdk__input" type="search" autocomplete="off" spellcheck="false" placeholder="Find a page or a report" role="combobox" aria-expanded="true" aria-controls="cmdk-list" aria-autocomplete="list" aria-labelledby="cmdk-title">
<button class="dialog__close" type="button" data-close-dialog aria-label="Close search">${icon('x')}</button>
</header>
<div class="cmdk__body">
<ul id="cmdk-list" class="cmdk__list" role="listbox" aria-label="Results"></ul>
<p id="cmdk-empty" class="cmdk__empty" hidden>Nothing matches.</p>
</div>
<footer class="cmdk__foot">
<p class="cmdk__hints"><span><kbd>↑</kbd><kbd>↓</kbd> Move</span><span><kbd>↵</kbd> Open</span><span><kbd>Esc</kbd> Close</span></p>
<p id="cmdk-status" class="cmdk__status" role="status" aria-live="polite"></p>
</footer>
</dialog>`;
}

/**
 * Render one page module to a complete HTML document.
 *
 * site.has(path)         true when the path is a generated page or a file in web/public
 * site.pages             every page in this build
 * site.preloadsFor(page) modulepreload hrefs; the generator derives them from the import graph
 */
export function renderPage(page, site = EMPTY_SITE) {
  const skip = page.skip ?? { href: '#main', label: 'Skip to content' };
  const document = html`<!doctype html>
<html lang="en">
${head(page, site)}
<body${attrs({ class: cx(page.bodyClass) || null })}>
${raw(DESIGN_CONTRACT)}
<a class="skip-link" href="${skip.href}">${skip.label}</a>
${siteHeader(page, site)}
<main id="main" tabindex="-1">
${page.body}
</main>
${siteFooter(page, site)}
${cmdkDialog()}${page.overlays && html`
${page.overlays}`}
</body>
</html>
`;
  return document.toString();
}

/** Escape helper re-exported for page modules that only import the layout. */
export { esc };
