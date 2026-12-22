#!/usr/bin/env node
// Draw the social card.
//
//   node web/site/social/render.mjs
//
// Writes card.html next to this file (the HTML source of the image) and
// renders it to web/public/social-firm-v1.png at 1200 x 630. Needs Playwright
// with Chromium, in the project or global (`npm i -g playwright`), like
// scripts/build-icons.mjs.

import { execSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { CARD, cardDocument } from './card.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const source = path.join(here, 'card.html');
const output = path.resolve(here, '..', '..', 'public', 'social-firm-v1.png');

function loadPlaywright() {
  try {
    return createRequire(path.resolve(here, '..', '..', 'package.json'))('playwright');
  } catch {
    const globalRoot = execSync('npm root -g', { encoding: 'utf8' }).trim();
    return createRequire(`${globalRoot}${path.sep}`)('playwright');
  }
}

await writeFile(source, cardDocument());

const { chromium } = loadPlaywright();
// The page is read from disk, and its fonts are files next to it.
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
try {
  const page = await browser.newPage({ viewport: CARD, deviceScaleFactor: 1, colorScheme: 'light', reducedMotion: 'reduce' });
  await page.goto(pathToFileURL(source).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: output, clip: { x: 0, y: 0, ...CARD } });
} finally {
  await browser.close();
}

console.log(`wrote    ${path.relative(process.cwd(), source)}`);
console.log(`wrote    ${path.relative(process.cwd(), output)} (${CARD.width} x ${CARD.height})`);
