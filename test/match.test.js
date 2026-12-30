// Pages of cards that go together: the colors of a picture, how they're packed, and which nine make a page.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { deflateSync } from 'node:zlib';
import { findColors, isOpen, keep, known, matchFile, once, whoOf } from '../build/match.js';
import { apart, EDGE, ENERGY, instead, lab, LOOKS, measure, open, pack, POINTS, shelf, SIZE, stamp, together, unpack } from '../web/matchcolor.js';

const flat = (r, g, b) => Array.from({ length: 12 }, () => [r, g, b]).flat(), all = rgb => rgb.length / 3;
const crcs = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = b => { let c = ~0; for (const x of b) c = crcs[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
// A small PNG of one color above and another below.
function picture(top, low, w = 60, h = 84) { const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.set(y < h / 2 ? top : low, y * (w * 3 + 1) + 1 + x * 3); const part = (k, d) => { const b = Buffer.alloc(d.length + 12); b.writeUInt32BE(d.length, 0); b.write(k, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, d.length + 8)), d.length + 8); return b; }, head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(raw)), part('IEND', Buffer.alloc(0))]); }

test('a card’s colors fit in 15 bytes and come back nearly as they were', () => {
  for (const rgb of [flat(200, 40, 30), flat(0, 0, 0), flat(255, 255, 255), Array.from({ length: 36 }, (_, i) => (i * 37 + 20) % 200 + 20)]) {
    const b = pack({ who: 25, prize: 1, open: 0, pure: 11, rgb }), c = unpack(b); assert.equal(b.length, SIZE); assert.deepEqual([c.who, c.prize, c.open, c.pure], [25, 1, 0, 11]); assert.equal(c.rgb.length, 36); assert.ok(c.rgb.every(v => Number.isInteger(v) && v >= 0 && v < 256));
    const light = l => { let s = 0; for (let i = 0; i < 36; i += 3) s += l[i] / 4 + l[i + 1] / 2 + l[i + 2] / 4; return s / 12; }; assert.ok(Math.abs(light(rgb) - light(c.rgb)) < 10, `${light(rgb)} ${light(c.rgb)}`);
  }
  const b = pack({ pure: 9, rgb: flat(10, 200, 90) }), s = stamp(b, { who: 4001, prize: false, open: true }), c = unpack(s); assert.deepEqual([c.who, c.prize, c.open, c.pure], [4001, 0, 1, 9]); assert.deepEqual(c.rgb, unpack(b).rgb); assert.equal(unpack(b).who, 0, 'the one it’s made from stays');
});
test('the fields of a picture: three across, four down', () => {
  const [W, H] = POINTS, px = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) px.push(x < W / 3 ? 240 : 10, y >= H * .75 ? 200 : 20, 30); const { rgb, pure } = measure(px); assert.equal(all(rgb), 12); assert.deepEqual(rgb.slice(0, 6), [240, 20, 30, 10, 20, 30]); assert.deepEqual(rgb.slice(27, 33), [240, 200, 30, 10, 200, 30]); assert.ok(pure > 0 && pure < 15);
  assert.equal(measure(Array(W * H).fill([255, 0, 0]).flat()).pure, 15, 'one color'); assert.equal(measure(Array(W * H).fill([90, 90, 90]).flat()).pure, 0, 'gray is no color'); assert.ok(EDGE[0] > 0 && EDGE[2] < 1);
});
test('the file: every number finds its colors, also one that’s another print of the same card', () => {
  const pocket = (pid, grp, vo, more = {}) => ({ id: `${pid}-n`, pid, grp, vo, name: 'Pikachu 25', sp: [25], tags: [], img: 'x', type: 'Common', set: 'Base Set', gid: 604, d: 199901, no: '1/102', ...more }), pockets = [pocket(42, '1-1', 1), pocket(7000, '1-1', 0), pocket(90, '1-2', 0, { sp: [], name: 'Fire Energy' }), pocket(91, '1-3', 0, { tags: ['prize', 'full-art'] }), pocket(99, '1-4', 0)];
  const c = { 42: { rgb: flat(1, 2, 3), pure: 3 }, 7000: { rgb: flat(250, 220, 40), pure: 14 }, 90: { rgb: flat(230, 30, 20), pure: 15 }, 91: { rgb: flat(20, 30, 220), pure: 12 } }, o = open(new Uint8Array(matchFile({ pockets, colors: c }))), at = pid => unpack(o.bytes, o.at + o.of.get(pid) * SIZE);
  assert.deepEqual(o.pids, [90, 91, 7000]); assert.equal(o.same.get(42), 7000, 'the first version stands for the card'); assert.equal(at(7000).who, 25); assert.ok(at(7000).rgb[0] > 200); assert.ok(at(90).who >= ENERGY); assert.deepEqual([at(91).prize, at(91).open], [1, 1]); assert.ok(!o.of.has(99), 'one without a picture isn’t in it');
  const back = known({ colors: keep(c) }); assert.deepEqual(Object.keys(back).map(Number), [42, 90, 91, 7000]); assert.deepEqual(unpack(back[90]).rgb, unpack(pack(c[90])).rgb); assert.deepEqual(matchFile({ pockets, colors: back }), matchFile({ pockets, colors: c }), 'packing twice changes nothing');
});
test('who a card is of', () => { assert.equal(whoOf({ sp: [25], name: 'Pikachu' }), 25); const two = whoOf({ sp: [25, 644], name: 'Pikachu & Zekrom GX' }), t = whoOf({ sp: [], name: 'Professor Oak 88' }), e = whoOf({ sp: [], name: 'Fire Energy 230' }); for (const x of [two, t]) assert.ok(x >= 1500 && x < ENERGY, x); assert.ok(e >= ENERGY && e < 4096); assert.equal(whoOf({ sp: [], name: 'Professor Oak 101' }), t, 'the same trainer in another set'); assert.ok(isOpen({ tags: ['illustration-rare'], type: '', d: 202401 })); });

// A shelf of made-up cards: every color around the circle, light and dark.
const hue = (h, l) => { const f = n => { const k = (n + h / 30) % 12, a = .8 * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; };
const K = shelf(400); for (let i = 0; i < 360; i++) K.add(1000 + i, { who: 1 + i % 120, prize: i === 5 ? 1 : 0, open: i % 2, pure: 14, rgb: flat(...hue(i, .35 + .1 * (i % 3))) }); const red = K.add(5000, { who: 999, prize: 0, open: 1, pure: 15, rgb: flat(...hue(0, .45)) });
test('a page is nine different ones around the first', () => {
  for (const look of LOOKS) for (let page = 0; page < 3; page++) { const l = together(K, red, look, { page }); assert.equal(l.length, 9); assert.equal(l[4], red); assert.ok(l.every(x => x != null)); assert.equal(new Set(l).size, 9); assert.equal(new Set(l.map(i => K.who[i])).size, 9, 'nobody twice'); }
  const a = together(K, red, 'one'), b = together(K, red, 'one', { page: 1 }); assert.equal(a.filter(x => b.includes(x)).length, 1, 'another page has other cards'); assert.deepEqual(together(K, red, 'one'), a, 'the same page every time');
  const far = i => Math.min(i, 360 - i); for (const i of a) if (i !== red) assert.ok(far(i) < 40, `one color: ${i}`); assert.ok(new Set(together(K, red, 'wheel').map(i => Math.floor(i / 60))).size >= 5, 'the wheel has colors from all around');
  const T = shelf(3); [1, 1, 0].forEach((open, i) => T.add(i + 1, { who: i + 1, prize: 0, open, pure: 15, rgb: flat(200, 60, 40) })); assert.ok(apart(T, 0, 1) < apart(T, 0, 2), 'pictures that fill the card go with each other');
});
test('what’s left out stays out, and a small collection makes a page with empty pockets', () => {
  const l = together(K, red, 'one', { bar: i => i !== 3 && i !== 300 }); assert.equal(l.filter(x => x != null).length, 3); assert.equal(l[4], red); for (const look of LOOKS) assert.equal(together(K, red, look, { bar: () => true }), null, look); for (const look of ['fade', 'wheel']) assert.equal(together(K, red, look, { page: 1, bar: i => i > 7 }), null, 'no second page');
  const first = together(K, red, 'one'), at = 2, x = instead(K, red, first, at, 'one'); assert.ok(x != null && !first.includes(x)); assert.ok(!first.filter((_, i) => i !== at).some(i => K.who[i] === K.who[x])); assert.notEqual(instead(K, red, first, at, 'one', i => i === x), x); assert.equal(instead(K, red, first, at, 'wheel', () => true), null);
});
test('an energy only comes to another energy', () => { const E = shelf(40); for (let i = 0; i < 30; i++) E.add(i + 1, { who: i < 15 ? ENERGY + i : i, prize: 0, open: 0, pure: 15, rgb: flat(...hue(i, .5)) }); assert.ok(together(E, 20, 'one').every(i => i >= 15)); assert.ok(apart(E, 2, 3) < 40); });
test('colors as people see them', () => { const [L, a, b] = lab(255, 255, 255); assert.ok(Math.abs(L - 100) < .5 && Math.abs(a) < 1 && Math.abs(b) < 1); assert.ok(lab(255, 0, 0)[1] > 60 && lab(0, 0, 255)[2] < -80); });

test('new cards are read, a few a day, and none is asked for twice', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'match-')), asked = [], blue = picture([20, 60, 220], [240, 240, 240]), ask = async u => { asked.push(u); if (/broken/.test(u)) throw new Error('HTTP 500'); return blue; };
  try {
    const pockets = [...Array.from({ length: 6 }, (_, i) => ({ pid: i + 1, name: `Card ${i}`, d: 202600 + i, price: 1, img: `https://images.pokemontcg.io/x/${i + 1}.png` })), { pid: 7, name: 'Broken', d: 202699, img: 'https://images.pokemontcg.io/x/broken.png' }, { pid: 8, name: 'None', d: 202699, img: null }], given = known({ colors: keep({ 1: { rgb: flat(1, 1, 1), pure: 0 } }) });
    const picture = once(ask); await picture('https://images.pokemontcg.io/x/2.png'); const a = await findColors({ pockets, known: given, dir, picture, most: 4, pause: 0, log() {} }); assert.equal(asked.length, 4, 'with what others have asked for'); assert.deepEqual(Object.keys(a).map(Number), [1, 2, 5, 6], 'what’s here, then the newest'); assert.ok(a[2].rgb[2] > 200 && a[2].rgb[0] < 40 && a[2].rgb[35] > 230);
    const b = await findColors({ pockets, known: given, dir, picture: once(ask), most: 40, pause: 0, log() {} }); assert.deepEqual(Object.keys(b).map(Number), [1, 2, 3, 4, 5, 6]); assert.equal(asked.filter(u => /\/6\.png/.test(u)).length, 1); assert.equal(asked.filter(u => /broken/.test(u)).length, 2, 'what failed is asked for the next day');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
test('the file in the project can be read and isn’t larger than 400 KB', () => { const c = known(JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../site/match.json'), 'utf8'))), l = Object.values(c); assert.ok(l.length > 25000); assert.ok(l.length * SIZE < 400000); assert.ok(l.every(b => b.length === SIZE)); });
