import assert from 'node:assert/strict';
import test from 'node:test';
import { readdir, stat } from 'node:fs/promises';
import { serveAsset } from '../src/static.ts';
import { videoRange } from '../src/video-range.ts';

const PATH = '/film/ens-bug.mp4';
const FILMS = new URL('../public/film/', import.meta.url);
const asset = (options = {}) => new Response('0123456789', { status: options.status ?? 200, headers: { 'Content-Type': 'video/mp4', ETag: '"example"', ...options.headers } });
const request = (range, options = {}) => new Request(`https://bountyoperator.com${PATH}`, { ...options, headers: { ...(range ? { Range: range } : {}), ...options.headers } });

test('every film on the site is served in ranges, and small enough to be cut in memory', async () => {
  const films = (await readdir(FILMS)).filter((name) => /\.(?:mp4|webm)$/.test(name));
  assert.ok(films.length >= 18, `${films.length} films`);
  for (const name of films) {
    assert.ok((await stat(new URL(name, FILMS))).size < 4_000_000, name);
    const response = await videoRange(asset(), request('bytes=2-5'), `/film/${name}`);
    assert.equal(response.status, 206, name);
    assert.equal(await response.text(), '2345', name);
  }
});

test('the route itself answers a film’s range, which Safari needs to play it', async () => {
  const env = { ASSETS: { fetch: async () => asset() } };
  const asked = request('bytes=0-1');
  const response = await serveAsset({ env, ctx: { waitUntil() {} }, request: asked, url: new URL(asked.url) });
  assert.equal(response.status, 206);
  assert.equal(response.headers.get('Content-Range'), 'bytes 0-1/10');
  assert.equal(await response.text(), '01');
});

test('a range gives the exact inclusive interval, open interval and suffix', async () => {
  for (const [range, expected, interval] of [
    ['bytes=2-5', '2345', '2-5'], ['bytes=7-', '789', '7-9'], ['bytes=-3', '789', '7-9'],
    ['bytes=0-0', '0', '0-0'], ['bytes=0-999', '0123456789', '0-9'], ['bytes=-999', '0123456789', '0-9'],
  ]) {
    const response = await videoRange(asset(), request(range), PATH);
    assert.equal(response.status, 206, range);
    assert.equal(response.headers.get('Content-Range'), `bytes ${interval}/10`);
    assert.equal(response.headers.get('Accept-Ranges'), 'bytes');
    assert.equal(response.headers.get('Content-Type'), 'video/mp4');
    assert.equal(await response.text(), expected);
  }
});

test('a range outside the file is a 416 that names its length', async () => {
  for (const range of ['bytes=10-', 'bytes=8-3', 'bytes=-0', 'bytes=999999999999999999999999-']) {
    const response = await videoRange(asset({ headers: { 'Content-Length': '10' } }), request(range), PATH);
    assert.equal(response.status, 416, range);
    assert.equal(response.headers.get('Content-Range'), 'bytes */10');
    assert.equal(response.headers.get('Content-Length'), null);
  }
});

test('anything else gets the whole file', async () => {
  for (const range of [undefined, 'items=0-1', 'bytes=0-1,4-5', 'bytes=NaN-8', 'bytes=-']) {
    const response = await videoRange(asset(), request(range), PATH);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('Accept-Ranges'), 'bytes');
    assert.equal(await response.text(), '0123456789');
  }
  for (const validator of ['"old"', 'W/"example"', 'Sun, 11 Oct 2026 00:00:00 GMT']) {
    assert.equal((await videoRange(asset(), request('bytes=2-5', { headers: { 'If-Range': validator } }), PATH)).status, 200, validator);
  }
  assert.equal((await videoRange(asset(), request('bytes=2-5', { headers: { 'If-Range': '"example"' } }), PATH)).status, 206);
  // Other files, a missing film and an unchanged one pass through untouched.
  for (const [given, pathname] of [[asset(), '/art/prices.webp'], [asset(), '/film/vault-wide-0.bin'], [asset({ status: 404 }), PATH], [new Response(null, { status: 304 }), PATH]]) {
    assert.equal(await videoRange(given, request('bytes=0-1'), pathname), given, pathname);
  }
});
