// What scanning needs from the build: 64 numbers for each card picture, made for new cards by itself, and the files the page loads.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { deflateSync } from 'node:zlib';
import { load, save } from '../build/net.js';
import { png } from '../build/outlines.js';
import { codeOf, findPrints, learnedFrom, near, print, printsFile, printsFrom, printsText, scanFiles, SIZE } from '../build/scan.js';
import { cardsOf } from '../web/scan/cards.js';
import { parts, unpack } from '../web/scan/pack.js';

const ROOT = path.join(import.meta.dirname, '..'), learned = learnedFrom(ROOT), TCG = 'https://assets.tcgdex.net/en/', folders = [], folder = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'scan-test-')); folders.push(d); return d; };
after(() => { for (const d of folders) fs.rmSync(d, { recursive: true, force: true }); });
// A made-up card: a few soft blobs, the same ones for the same number. clear: with see-through corners.
function card(n, w = 245, h = 337, clear = false) {
  const per = clear ? 4 : 3, raw = Buffer.alloc((w * per + 1) * h), blobs = Array.from({ length: 6 }, (_, i) => { const r = k => (Math.sin(n * 12.9898 + i * 78.233 + k * 37.719) * 43758.5453 % 1 + 1) % 1; return [r(1), r(2), .1 + r(3) * .25, r(4) * 255, r(5) * 255, r(6) * 255]; });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * (w * per + 1) + 1 + x * per; let r = 200, g = 190, b = 120; for (const [X, Y, s, R, G, B] of blobs) { const k = Math.exp(-((x / w - X) ** 2 + (y / h - Y) ** 2) / s / s); r += (R - r) * k; g += (G - g) * k; b += (B - b) * k; } raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; if (clear) raw[o + 3] = x + y < 12 ? 0 : 255; }
  const part = (kind, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); return Buffer.concat([l, Buffer.from(kind), data, Buffer.alloc(4)]); }, head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = clear ? 6 : 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(raw)), part('IEND', Buffer.alloc(0))]);
}
const site = (lines = '') => { const root = folder(); fs.mkdirSync(path.join(root, 'site/scan'), { recursive: true }); fs.writeFileSync(path.join(root, 'site/scan/prints.txt'), lines); return root; }, of = n => print(png(card(n)), learned.base), quiet = () => {};
const pocket = (id, img, more) => ({ id, pid: parseInt(id), img, name: 'Mew', no: '1/9', set: 'A', d: 202601, ...more });

test('the same card in another size has nearly the same numbers, another card doesn’t', () => {
  assert.equal(of(1).length, SIZE); assert.ok(near(of(1), print(png(card(1, 600, 825)), learned.base)) > .98); assert.ok(near(of(1), print(png(card(1, 245, 337, true)), learned.base)) > .97, 'clear corners change little');
  for (const n of [2, 3, 4, 5]) assert.ok(near(of(1), of(n)) < .8, `card ${n}`);
});

test('the file: addresses are short, and what’s written can be read back', () => {
  assert.equal(codeOf(`${TCG}base/base1/4#v=1`), '0base/base1/4'); assert.equal(codeOf('https://images.pokemontcg.io/xy4/24a.png'), '1xy4/24a.png'); assert.equal(codeOf('https://images.scrydex.com/pokemon/me55-B/small'), '2me55-B/small'); assert.equal(codeOf('https://example.com/x.png'), null); assert.equal(codeOf(null), null);
  const all = new Map([['0b', of(2)], ['0a', of(1)]]), text = printsText(all); assert.deepEqual([...printsFrom(text)], [['0a', of(1)], ['0b', of(2)]]); assert.throws(() => printsFrom('0a AAAA\n'));
});

test('site/scan/prints.txt: every line can be read, and no address is in it twice', () => {
  const text = fs.readFileSync(path.join(ROOT, 'site/scan/prints.txt'), 'utf8'), all = printsFrom(text); assert.equal(all.size, text.trim().split('\n').length); assert.ok(all.size > 22_000); assert.equal(printsText(all), text, 'in order');
});

test('new cards are looked at by themselves: the newest first, so many a day, and each only once', async () => {
  const root = site(printsText(new Map([['0a/1', of(1)]]))), dir = folder(), asked = [], pockets = [pocket('1-n', `${TCG}a/1`), pocket('2-n', `${TCG}b/2`, { d: 202511 }), pocket('3-n', `${TCG}b/3#v=2`), pocket('3-r', `${TCG}b/3`), pocket('4-n', null), pocket('5-n', `${TCG}b/5`, { d: 202612 })];
  const go = most => findPrints({ pockets, root, dir, learned, most, pause: 0, log: quiet, picture: async u => { asked.push(u); return card(+u.match(/(\d)\/low\.png$/)[1]); } });
  let all = await go(2); assert.deepEqual(asked, [`${TCG}b/5/low.png`, `${TCG}b/3/low.png`]); assert.deepEqual([...all.keys()].sort(), ['0a/1', '0b/3', '0b/5']);
  all = await go(9); assert.equal(asked.length, 3); assert.equal(all.size, 4); await go(9); assert.equal(asked.length, 3, 'nothing left to ask for');
  // once a month they go into the project, and leave the cache
  const { text, count } = printsFile({ root, dir }); assert.equal(count, 3); fs.writeFileSync(path.join(root, 'site/scan/prints.txt'), text); await go(9); assert.equal(asked.length, 3); assert.deepEqual(load(path.join(dir, 'prints.json')), {}); assert.equal(printsFile({ root, dir }), null);
});

test('a picture that can’t be read is asked for again another day; a host that’s away isn’t asked a hundred times', async () => {
  const root = site(), dir = folder(), pockets = Array.from({ length: 40 }, (_, i) => pocket(`${i + 1}-n`, `${TCG}c/${i + 1}`)); let n = 0; const all = await findPrints({ pockets, root, dir, learned, pause: 0, log: quiet, picture: async () => { n++; throw new Error('HTTP 503'); } }); assert.equal(n, 10); assert.equal(all.size, 0);
  assert.equal((await findPrints({ pockets: pockets.slice(0, 1), root, dir, learned, pause: 0, log: quiet, picture: async () => card(1) })).size, 1);
});

test('what the page loads: one row per picture, the card it’s of with its ordinary version and file, and the cards with the same drawing', () => {
  const again = v => Int8Array.from(v, (x, i) => i % 9 ? x : Math.max(-127, x - 9)), prints = new Map([['0a', of(1)], ['0a2', again(of(1))], ['0b', again(of(1))], ['0c', of(2)], ['0e', of(3)], ['0f', again(of(3))]]);
  const stamped = pocket('9-n', `${TCG}a#v=1`, { name: 'Mew 1' }), pockets = [stamped, pocket('1-r', `${TCG}a`, { name: 'Mew 1' }), pocket('1-n', `${TCG}a`, { name: 'Mew 1' }), pocket('1-1', `${TCG}a2`, { name: 'Mew 1' }), pocket('2-n', `${TCG}b`, { set: 'B' }), pocket('3-n', `${TCG}c`, { no: '3/9' }), pocket('4-n', `${TCG}d`), pocket('5-n', `${TCG}e`, { name: 'Fire Energy' }), pocket('6-n', `${TCG}f`, { name: 'Basic Grass Energy' })];
  const sets = [{ slug: 'decks', cards: [stamped] }, { slug: 'a', cards: pockets.filter(p => p.set === 'A' && p !== stamped) }, { slug: 'b', cards: pockets.filter(p => p.set === 'B') }], out = scanFiles({ learned, prints, pockets, sets });
  const { file, bytes, match, sizes, ...L } = JSON.parse(out['cards.json']), b = out[file], all = parts(unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), match), sizes); assert.deepEqual(Object.keys(out).sort(), [file, 'cards.json', 'cents.json'].sort()); assert.match(file, /^[0-9a-f]{12}\.bin$/); assert.equal(bytes, b.length);
  assert.deepEqual(L.name, ['Mew', 'Mew', 'Mew', 'Mew', 'Fire Energy', 'Basic Grass Energy']); assert.deepEqual(L.sets, ['A', 'B']); assert.deepEqual(L.first, ['1-n', '1-n', '2-n', '3-n', '5-n', '6-n'], 'not the stamped one'); assert.deepEqual(L.where.map(n => L.files[n]), ['a', 'a', 'b', 'a', 'a', 'a']);
  assert.deepEqual(Object.values(L.twins).map(l => l.toSorted()), [[1, 2], [0, 2], [0, 1], [5], [4]], 'basic Energy cards count as one family'); assert.equal(all.base.n, 6); assert.equal(all.base.D.length, 6 * SIZE); assert.deepEqual(all.base.D.slice(SIZE, SIZE * 2), prints.get('0a2')); assert.equal(all.base.P.length, 1400 * SIZE); assert.ok(all.corners.held.A.length);
  const cards = cardsOf(L); assert.ok(cards.equal(0, 1), 'two pictures of one card'); assert.ok(!cards.equal(0, 2)); assert.deepEqual(cards.card(2), { i: 2, id: '2-n', file: 'b', name: 'Mew', set: 'B', no: '1/9', src: `${TCG}b` }); assert.deepEqual([3, 4, 5].map(cards.energy), [false, true, true]); assert.deepEqual(cards.twins(3), []);
  // What a card costs is only for choosing among twins: its cheapest version, in a file of its own, so the others stay the same from day to day.
  const dear = pockets.map((p, i) => ({ ...p, price: p.id === '1-r' ? 9 : p.id === '4-n' ? null : i + 1 })), next = scanFiles({ learned, prints, pockets: dear, sets }), cents = JSON.parse(next['cents.json']); assert.equal(cents.file, file); assert.deepEqual(cents.cents, [100, 100, 500, 0, 800, 900], 'the stamped one is a version of it, too; none for one without a twin'); assert.equal(next['cards.json'], out['cards.json']); assert.deepEqual(next[file], b); L.cents = cents.cents; assert.equal(cardsOf(L).usual([{ i: 2 }, { i: 0 }]), 0);
  // Another list, another file: the two of different days never meet.
  assert.notEqual(Object.keys(scanFiles({ learned, prints, pockets: pockets.toReversed(), sets }))[0], file);
});
