// The film of the vault on the home page: how its packs are read.

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

// The module looks for the page when it loads. Here it finds an empty one.
const nothing = () => new Proxy(() => nothing(), { get: (_, key) => (key === Symbol.iterator ? function* none() {} : key === Symbol.toPrimitive ? () => 0 : key === 'matches' ? false : nothing()) });
globalThis.document = nothing();
globalThis.window = nothing();
for (const name of ['IntersectionObserver', 'MutationObserver', 'ResizeObserver']) globalThis[name] = class { observe() {} disconnect() {} };
globalThis.requestAnimationFrame = () => 0;
const { Reel } = await import('../public/js/vault.mjs');

const FILM = new URL('../public/film/', import.meta.url);

/** A pack of `[place, bytes]` pairs, in the format scripts/build-film.py writes. */
function pack(pictures) {
  const head = Buffer.alloc(4 + pictures.length * 8);
  head.writeUInt32LE(pictures.length, 0);
  pictures.forEach(([place, bytes], index) => {
    head.writeUInt32LE(place * 1000, 4 + index * 8);
    head.writeUInt32LE(bytes.length, 8 + index * 8);
  });
  return Buffer.concat([head, ...pictures.map(([, bytes]) => Buffer.from(bytes))]);
}

/** The bytes as a network hands them over, `size` at a time. */
const arriving = (bytes, size, seen = {}) => new ReadableStream({
  start() { seen.sent = 0; },
  pull(controller) {
    if (seen.sent >= bytes.length) return controller.close();
    controller.enqueue(new Uint8Array(bytes.subarray(seen.sent, seen.sent + size)));
    seen.sent += size;
    return undefined;
  },
  cancel() { seen.cancelled = true; },
}, { highWaterMark: 0 });

test('a pack gives the same pictures whatever the size of the pieces it arrives in', async () => {
  const pictures = [[0, [1, 2, 3, 4, 5]], [104.5, [6]], [52, Array.from({ length: 300 }, (_, index) => index % 256)]];
  for (const size of [1, 3, 7, 64, 4096]) {
    const found = [];
    await Reel.read(arriving(pack(pictures), size), (place, blob) => { found.push([place, blob]); });
    assert.deepEqual(await Promise.all(found.map(async ([place, blob]) => [place, [...new Uint8Array(await blob.arrayBuffer())]])), pictures, `${size} bytes at a time`);
    assert.equal(found[0][1].type, 'image/webp');
  }
});

test('a picture is handed on when it is complete, and not when the pack is', async () => {
  const bytes = pack([[0, new Uint8Array(100)], [24, new Uint8Array(100)], [48, new Uint8Array(100)]]);
  const seen = {};
  const at = [];
  await Reel.read(arriving(bytes, 10, seen), () => { at.push(seen.sent); });
  assert.deepEqual(at, [130, 230, 330]);
});

test('a pack that is cut short is an error, and one nobody wants any more is stopped', async () => {
  const bytes = pack([[0, new Uint8Array(50)], [24, new Uint8Array(50)]]);
  await assert.rejects(Reel.read(arriving(bytes.subarray(0, 90), 16), () => {}), /cut short/);
  const seen = {};
  await Reel.read(arriving(bytes, 16, seen), () => false);
  assert.equal(seen.cancelled, true);
  assert.ok(seen.sent < bytes.length);
});

test('the first pictures of the film cover all of it in under a megabyte', async () => {
  for (const [size, limit] of [['wide', 750_000], ['tall', 400_000]]) {
    const bytes = await readFile(new URL(`vault-${size}-0.bin`, FILM));
    const list = Array.from({ length: bytes.readUInt32LE(0) }, (_, index) => [bytes.readUInt32LE(4 + index * 8) / 1000, bytes.readUInt32LE(8 + index * 8)]);
    const first = list.slice(0, 10);
    assert.deepEqual(first.map(([place]) => place), [0, 24, 48, 72, 96, 120, 144, 168, 192, 209], size);
    assert.ok(first.reduce((sum, [, length]) => sum + length, 0) < limit, size);
    const places = list.map(([place]) => place).sort((one, other) => one - other);
    places.forEach((place, index) => assert.ok(!index || place - places[index - 1] <= 8, `${size} ${place}`));
  }
});
