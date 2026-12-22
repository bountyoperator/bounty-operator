// The social card (Open Graph image) as an HTML document, 1200 x 630.
//
// It is the home page's first screen: the same heading, and the same scan
// printed by the same function, so a preview shows nothing the page does not.
//
//   node web/site/social/render.mjs      writes card.html and social-firm-v1.png
//
// This module lives outside web/site/pages, so the generator builds no page from it.

import { brandMark, html } from '../components.mjs';
import { scanStage } from '../exhibits.mjs';
import { SITE } from '../layout.mjs';

export const CARD = { width: 1200, height: 630 };

/** `assets` is the path from the document to web/public, as a relative URL. */
export function cardDocument({ assets = '../../public' } = {}) {
  const body = html`<main class="social-card">
<header class="social-card__head">
<p class="social-card__brand">${brandMark()}<span>${SITE.name}</span></p>
<p class="social-card__url">bountyoperator.com</p>
</header>
<h1 class="social-card__title">Smart contract audits that catch what looks correct</h1>
${scanStage()}
</main>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=${CARD.width}">
<meta name="robots" content="noindex">
<meta name="description" content="${SITE.summary}">
<title>${SITE.name} social card</title>
<link rel="stylesheet" href="${assets}/css/base.css">
<link rel="stylesheet" href="${assets}/css/firm.css">
<link rel="stylesheet" href="social.css">
</head>
<body class="social">
${body}
</body>
</html>
`;
}
