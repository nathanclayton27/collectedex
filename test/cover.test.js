// The covers of the binders on the shelf: the color of the leather, which binder gets which cover, how the tiles fill it, and the small file with the cards' colors.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { findCovers, leather, seen, tilesFile, tilesOf, two } from '../build/covers.js';
import { kindOf, room } from '../web/cover.js';
import { cut, silent } from '../web/coverstamp.js';
import { deal, different, grids, LEAST, MOST, plan, rows, tones } from '../web/covertiles.js';

const of = hex => [0, 2, 4].map(i => parseInt(hex.replace('#', '').slice(i, i + 2), 16)), light = c => { const [r, g, b] = c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, against = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); }, GOLD = [238, 188, 92];
const px = (...l) => l.flatMap(([n, r, g, b, a = 255]) => Array.from({ length: n }, () => [r, g, b, a]).flat()), hue = c => seen(...of(c))[2], near = (a, b) => Math.abs((a - b + 540) % 360 - 180), hsl = (h, s, l) => { const f = n => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; };

test('gold shows on every leather there can be', () => {
  for (let h = 0; h < 360; h += 5) for (const s of [.3, .6, 1]) for (const l of [.3, .5, .8]) { const c = leather(px([200, ...hsl(h, s, l)]), px([100, ...hsl((h + 140) % 360, .8, .5)])); assert.match(c, /^#[0-9a-f]{6}$/); assert.ok(against(of(c), GOLD) > 4.5, `${h} ${s} ${l} → ${c}`); const k = hue(c); assert.ok(seen(...of(c))[1] < .03 || k < 45 || k > 112, `brown or mud: ${h} ${s} ${l} → ${c}, hue ${Math.round(k)}`); }
});
test('and on the ones the sets have', () => { const all = Object.entries(JSON.parse(fs.readFileSync(new URL('../site/covers.json', import.meta.url))).leather); assert.ok(all.length >= 150); for (const [slug, [c, wide]] of all) { assert.ok(against(of(c), GOLD) > 4.5, slug); assert.ok(wide > 50 && wide < 1200, slug); } const kinds = new Set(all.map(([, [c]]) => c)); assert.ok(kinds.size > 60, `only ${kinds.size} different ones`); });
test('leather takes the logo’s color, before others one that the spine has as well', () => {
  assert.ok(near(hue(leather(px([100, 30, 80, 220]), null)), hue('#1e50dc')) < 14); assert.ok(near(hue(leather(px([100, 210, 40, 50], [80, 40, 90, 220]), px([100, 40, 90, 220]))), hue('#285adc')) < 14, 'red logo with blue on a blue spine'); assert.ok(near(hue(leather(px([90, 230, 190, 40], [30, 40, 160, 70]), null)), hue('#28a046')) < 16, 'yellow with a little green is green');
  assert.ok(seen(...of(leather(px([100, 235, 190, 40]), px([100, 230, 150, 30]))))[1] < .03, 'only yellow: black'); assert.ok(seen(...of(leather(px([100, 255, 255, 255], [100, 0, 0, 0]), null)))[1] < .03, 'no color: black'); assert.equal(leather(null, null), leather([], null)); assert.equal(leather(px([50, 40, 90, 220], [500, 220, 30, 30, 0]), null), leather(px([50, 40, 90, 220]), null), 'what isn’t solid counts for nothing');
});

test('a set with a logo is stamped, everything else shows its cards', () => {
  assert.equal(kindOf({ key: 'set=151', logo: 'https://x/logo.webp' }), 'stamp'); for (const s of [{ key: 'set=undaunted' }, { key: 'p=eevee' }, { key: 'made=abcd1234' }, { key: 'artist=mitsuhiro-arita' }, { key: 'kind=holo' }, { key: 't=lillie' }, { key: 'c=gym-series', logo: 'x' }]) assert.equal(kindOf(s), 'tiles', s.key);
  for (const n of ['SM Promos', 'Wizards Black Star Promos', 'POP Series 4', 'Base Set', 'Base Set 2']) assert.ok(silent(n), n); for (const n of ['151', 'SM Base Set', 'Delta Reign', 'Platinum', 'Team Rocket']) assert.ok(!silent(n), n);
});
// A picture of w × h from f(x, y) → [r, g, b, alpha].
const paint = (w, h, f) => { const p = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) p.set(f(x, y), (y * w + x) * 4); return p; }, foil = (c, [m, t]) => (c[0] * .35 + c[1] * .5 + c[2] * .15) / 255 * (1 - m) + Math.max(...c.slice(0, 3)) / 255 * m > t;
test('the letters of a logo stand out from what’s behind them, whatever its colors are', () => {
  const bar = (x, y) => y > 12 && y < 36 && x % 16 < 7 && x > 8 && x < 152; for (const [name, letter, back] of [['white on red', [255, 255, 255], [190, 60, 60]], ['orange on pale blue', [240, 130, 40], [200, 225, 240]], ['purple on black', [170, 50, 170], [15, 12, 22]], ['gray on light gray', [120, 118, 110], [205, 200, 190]], ['blue on white', [40, 90, 190], [250, 250, 250]], ['white on yellow', [255, 255, 250], [220, 190, 40]]]) {
    const how = cut(paint(160, 48, (x, y) => [...(bar(x, y) ? letter : back), 255]), 160, 48); assert.notEqual(foil(letter, how), foil(back, how), `${name}: ${how}`);
  }
});

const SIZES = [[180, 225], [301, 376], [332, 376], [356, 445], [253, 316]], inside = (t, w, h) => t.x > -.01 && t.y > -.01 && t.x + t.w < w + .01 && t.y + t.h < h + .01;
test('the tiles fill the cover without a gap and without lying on each other, from 1 card to thousands', () => {
  for (const [w, h] of SIZES) for (const n of [1, 2, 3, 5, 9, 13, 14, 15, 24, 33, 60, 141, 253, 743, 2000, 6100, ...Array.from({ length: 60 }, (_, i) => 14 + i)]) {
    const belt = Math.round(h * .17), { tiles, y, per } = plan(n, w, h, belt, `x${n}`), area = tiles.reduce((s, t) => s + t.w * t.h, 0), what = `${n} on ${w} × ${h}`; assert.ok(tiles.every(t => inside(t, w, h)), what);
    if (n === 1) { assert.deepEqual([tiles.length, tiles[0].w, tiles[0].h], [1, w, h]); continue; } assert.ok(Math.abs(area - w * (h - belt)) < 1, `${what}: ${area} of ${w * (h - belt)}`); assert.ok(tiles.every(t => t.y + t.h <= y + .01 || t.y >= y + belt - .01), `${what}: one is under the name`);
    const cells = new Set(); for (const t of tiles) for (let a = t.x + 1.5; a < t.x + t.w - 1; a += 3) for (let b = t.y + 1.5; b < t.y + t.h - 1; b += 3) { const k = `${Math.floor(a * 2)},${Math.floor(b * 2)}`; assert.ok(!cells.has(k), `${what}: two at ${k}`); cells.add(k); }
    assert.ok(Math.min(...tiles.map(t => Math.min(t.w, t.h))) >= LEAST - .01, `${what}: too small`); assert.ok(tiles.every(t => t.w / t.h > .5 && t.w / t.h < (n === 2 ? 2.2 : 1.8)), `${what}: a strip, not a tile`); assert.equal(tiles.length, Math.ceil(n / per), what); if (n <= 743 && w > 250) assert.equal(per, 1, `${what}: each card has its own`); assert.ok(tiles[0].w >= Math.max(...tiles.map(t => t.w)) - .01, `${what}: the first is the largest`);
  }
});
test('it’s the same every time, and no two binders are laid out alike', () => { const a = plan(141, 300, 375, 60, 'p=eevee'), b = plan(141, 300, 375, 60, 'p=eevee'), c = plan(141, 300, 375, 60, 'p=lugia'); assert.deepEqual(a, b); assert.notDeepEqual(a.tiles, c.tiles); assert.deepEqual(rows(3, 300, 315), [1, 2]); const [g] = grids(141, 300, 315); assert.equal(g.c * g.r, 141 + g.hero ** 2 - 1 + 3 * g.more); });
test('every card has its tile, the best ones someone has are the large ones', () => {
  const cards = Array.from({ length: 200 }, (_, i) => ({ id: `${i}`, grp: `g${i % 141}`, price: i % 50, pid: i })), have = new Set(cards.filter(c => c.id % 3 === 0).map(c => c.id)), owned = c => have.has(c.id), where = plan(different(cards), 300, 375, 60, 'x'), out = deal(cards, owned, cards[7], where);
  assert.equal(different(cards), 141); assert.equal(out.length, 141); assert.equal(new Set(out.map(x => x.c.grp)).size, 141); assert.equal(out[0].c, cards[7]); const large = where.tiles.filter(t => t.k > 1).length; assert.ok(large > 2 && out.slice(1, large).every(x => x.own === 1)); for (const x of out) assert.equal(x.own, +cards.some(c => c.grp === x.c.grp && owned(c))); assert.ok(out.slice(1).filter(x => x.own).every(x => owned(x.c)), 'the version that’s shown is one they have');
  const rest = out.slice(large).map(x => +x.c.grp.slice(1)); assert.deepEqual(rest, [...rest].sort((a, b) => a - b), 'the others are in the binder’s order');
});
test('with thousands of cards a tile stands for a few of them, as bright as its share', () => { const cards = Array.from({ length: 6100 }, (_, i) => ({ grp: i, pid: i, price: 1 })), where = plan(6100, 180, 225, 35), out = deal(cards, c => c.grp % 2 === 0, null, where); assert.ok(where.per > 1); assert.ok(out.length <= where.tiles.length); assert.ok(out.slice(60).some(x => x.own > 0 && x.own < 1)); assert.ok(out.every(x => x.own >= 0 && x.own <= 1)); assert.deepEqual([MOST.desk, MOST.phone], [60, 24]); });
test('nobody’s, one, and one card twice', () => { const c = [{ grp: 'a', pid: 1 }]; assert.deepEqual(deal(c, () => false, c[0], plan(1, 100, 125, 20)), [{ c: c[0], own: 0 }]); const two = [{ id: 1, grp: 'a' }, { id: 2, grp: 'a' }]; assert.deepEqual(deal(two, c => c.id === 2, null, plan(1, 100, 125, 20)), [{ c: two[1], own: 1 }]); });

test('two colors of a card, the light one first, in a small file and back', () => {
  assert.equal(two(px([100, 20, 30, 120], [100, 250, 220, 60]).filter((_, i) => i % 4 < 3)), 'fd4127'); assert.equal(two(px([50, 90, 90, 90]).filter((_, i) => i % 4 < 3)), '555555');
  const tiles = { 42346: 'fd4127', 3: '000111', 700001: 'abcdef', 42347: '123456' }, f = tilesFile(tiles); assert.deepEqual(tilesOf(f), tiles); const at = tones(f.buffer.slice(f.byteOffset, f.byteOffset + f.length)); assert.deepEqual(at({ pid: '42346' }), ['#fd4', '#127']); assert.deepEqual(at({ pid: 700001 }), ['#abc', '#def']); assert.deepEqual(at({ pid: 5, tags: ['holo', 'water-type'] }), tones(null)({ tags: ['water-type'] })); for (const c of [...tones(null)({}), ...at({ pid: 9 })]) assert.match(c, /^#[0-9a-f]{3}$/); assert.equal(tilesFile({}).length, 4); assert.deepEqual(tilesFile({ x: 'fd4127', 4: 'zz' }).length, 4);
});
test('the site’s own file is small and has a color for nearly every card', () => { const j = JSON.parse(fs.readFileSync(new URL('../site/covers.json', import.meta.url))), f = Buffer.from(j.tiles, 'base64'), n = f.readUInt32LE(0); assert.ok(n > 25000); assert.ok(f.length < 200_000 && f.length < n * 4.2, f.length); assert.equal(Object.keys(tilesOf(f)).length, n); });

// A PNG of one color, as small as one can be.
const zlib = await import('node:zlib'), chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(d.length); c.writeUInt32BE(zlib.crc32(b)); return Buffer.concat([n, b, c]); }, plain = (w, h, rgb) => { const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(Buffer.concat(Array.from({ length: h }, () => Buffer.from([0, ...Array.from({ length: w }, () => rgb).flat()]))))), chunk('IEND', Buffer.alloc(0))]); };
test('new sets and cards are looked at once, a few a day', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'covers-')), asked = [], picture = async u => { asked.push(u); if (/gone/.test(u)) throw new Error('HTTP 404'); return plain(60, 20, [30, 60, 200]); }, base = 'https://images.scrydex.com/pokemon/';
  const sets = [{ slug: 'new', d: 202612, logo: `${base}new-logo/logo`, cover: [`${base}new-1/small`] }, { slug: 'old', d: 199901, logo: `${base}old-logo/logo`, cover: [] }, { slug: 'lost', d: 202601, logo: `${base}gone/logo`, cover: [] }, { slug: 'bare', d: 202611 }], pockets = Array.from({ length: 9 }, (_, i) => ({ pid: i + 1, name: `C${i}`, img: `${base}new-${i + 1}/small`, d: 202612, tags: [], type: 'Common' })), known = { leather: { old: ['111111', 200] }, tiles: { 1: 'aaa111' } };
  try {
    const a = await findCovers({ sets, pockets, known, dir, picture, most: 8, pause: 0, log() {} }); assert.ok(near(hue(`#${a.leather.new[0]}`), hue('#1e3cc8')) < 14); assert.equal(a.leather.new[1], 300); assert.deepEqual(a.leather.old, ['111111', 200]); assert.ok(!a.leather.lost && !a.leather.bare); assert.equal(a.tiles[1], 'aaa111'); assert.equal(Object.keys(a.tiles).length, 5, 'four new ones: eight pictures a day, two for each set'); assert.ok(asked.length <= 8);
    const n = asked.length, b = await findCovers({ sets, pockets, known, dir, picture, most: 8, pause: 0, log() {} }); assert.equal(Object.keys(b.tiles).length, 9); assert.ok(!asked.slice(n).some(u => /new-logo/.test(u)), 'not a second time'); const c = asked.length; await findCovers({ sets: sets.slice(0, 2), pockets, known, dir, picture, most: 8, pause: 0, log() {} }); assert.equal(asked.length, c, 'nothing left to ask for');
  } finally { fs.rmSync(dir, { recursive: true }); }
});

test('a binder that’s out and the others beside it stay on their board', () => {
  for (const W of [336, 700, 1280]) for (const n of [1, 2, 5, 12]) for (let i = 0; i < n; i++) { const w = Math.min(90, (W - 20) / n - 4), row = Array.from({ length: n }, (_, k) => ({ x: (W - n * (w + 4)) / 2 + k * (w + 4), w, h: 232 })), r = room(row, i, 186, W, { goal: 1.5, above: 40 }), half = (186 * .839 + w * .545) / 2 * r.big; assert.ok(r.big >= 1 && r.big <= 1.5); assert.ok(r.x - half > -1 && r.x + half < W + 1, `${W} ${n} ${i}: ${r.x} ± ${half}`); assert.ok(r.low >= 0); assert.equal(r.go[i], 0);
    const at = row.map((s, k) => s.x + r.go[k]); assert.ok(at.every((x, k) => k === i || x + w < W + 1), `${W} ${n} ${i}: ${at}`); for (let k = 1; k < n; k++) if (k !== i && k - 1 !== i) assert.ok(at[k] >= at[k - 1] - .01, 'they keep their order'); if (W === 1280 && n <= 5) assert.ok(at.every((x, k) => k === i || (k < i ? x + w <= r.x - half + 1 && x > 0 : x >= r.x + half - 1)), `${n} ${i}: next to it, not behind it`); }
});
