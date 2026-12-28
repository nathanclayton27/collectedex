// Every set by year: which year a set is in, new ones by themselves, the page's own text, and the colors.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import zlib from 'node:zlib';
import { pages } from '../build/build.js';
import { png } from '../build/outlines.js';
import { artColors, findColors, firstOpen, logoColor, PLAIN, railFrom, when, yearsOf, yearsPage } from '../build/years.js';

const eras = [{ slug: 'ex', name: 'EX' }, { slug: 'sv', name: 'Scarlet & Violet' }], T = 'https://assets.tcgdex.net/';
const set = (slug, d, o) => ({ slug, name: slug, era: 'sv', d, last: d, cards: 100, pockets: 150, cover: [`${T}en/x/${slug}/1`], logo: `${T}en/x/${slug}/logo.webp`, ...o });
const some = () => [set('a', 200403, { era: 'ex' }), set('b', 200411, { cards: 180, last: 200411 }), set('c', 200406, { cover: [], cards: 900 }), set('d', 202611), set('e', 202601), set('f', 202603), set('stamped', 199901, { mixed: true, last: 202611, logo: undefined }), set('decks', 200001, { mixed: true, last: 202511, cards: 500, logo: undefined })];
const links = html => [...html.matchAll(/<section[^>]* data-y="(\w+)"[\s\S]*?<\/section>/g)].map(m => [m[1], [...m[0].matchAll(/<a class="tile[^"]*" href="([^"]+)"/g)].map(x => x[1])]);

test('each year has its sets in the order they came out; what grew over years stands last', () => {
  const y = yearsOf({ sets: some(), eras }); assert.deepEqual(y.map(x => [x.name, x.era, x.sets.map(s => s.slug).join()]), [['2004', 'EX, Scarlet & Violet', 'a,c,b'], ['2026', 'Scarlet & Violet', 'e,f,d'], ['More', 'Grown over time', 'decks,stamped']]);
  assert.equal(y[0].top.slug, 'b', 'the largest that has a picture'); assert.equal(yearsOf({ sets: some().filter(s => !s.mixed), eras }).length, 2, 'nothing that grew, no strip for it'); assert.deepEqual(yearsOf({ sets: [] }), []);
});
test('a set of a new year brings its year along, marked with its day until it’s out', () => {
  const sets = [...some(), set('winds', 202701, { name: 'Winds & Waves', era: 'new', soon: '2027-01-30', cards: 12, pockets: 12, logo: undefined, cover: [] })], { html, count, from, to } = yearsPage({ sets, eras });
  assert.deepEqual([count, from, to], [9, 2004, 2027]); assert.deepEqual(links(html).map(x => x[0]), ['2004', '2026', '2027', 'more']); assert.match(html, /href="set\/winds"[^>]*data-w="January 30, 2027"[\s\S]*?<b>Winds &#38; Waves<\/b> <em class="soon">Comes out Jan 30, 2027<\/em>/);
  assert.match(html, /data-y="2026"[^>]*><h2><button[^>]*aria-expanded="true"/, 'a year with one set isn’t the one that’s open'); assert.equal(html.match(/aria-expanded="true"/g).length, 1); assert.equal(html.match(/<div class="inn" id="\w+">/g).length, 1, 'and only the open one shows its sets');
  assert.ok(html.includes(`--a:${Array.from({ length: 8 }, (_, i) => '#' + PLAIN.slice(i * 3, i * 3 + 3)).join()}`), 'its strip has a color without a picture');
});
test('which year is open: the newest with three sets that are out', () => {
  const of = (...l) => firstOpen(yearsOf({ sets: l.map(([d, soon], i) => set(`s${i}`, d, soon && { soon: '2027-05-01' })) }));
  assert.equal(of([202601], [202602], [202603], [202701], [202702]), 0); assert.equal(of([202601], [202602], [202603], [202701], [202702], [202703, true]), 0); assert.equal(of([202601], [202602], [202603], [202701], [202702], [202703]), 1); assert.equal(of([202601]), 0); assert.equal(firstOpen([]), 0);
});
test('when a set came out', () => {
  assert.equal(when({ d: 200406, last: 200406 }), 'June 2004'); assert.equal(when({ d: 200406, last: 200409 }, true), 'Jun 2004'); assert.equal(when({ d: 200705, last: 200903 }), '2007 to 2009'); assert.equal(when({ d: 200712, last: 200801 }), '2007 to 2008'); assert.equal(when({ d: 200700, last: 200700 }), '2007'); assert.equal(when({ d: 202701, last: 202701, soon: '2027-01-01' }), 'Comes out January 1, 2027');
});
test('the page has every set once, as a link to its binder under the heading of its year, and nothing from a name as code', () => {
  const sets = [...some(), set('x', 200405, { name: `McDonald's <script>x</script> "$&" & more` })], html = pages({ years: yearsPage({ sets, eras }) })['sets.html'], all = links(html);
  assert.deepEqual(all, [['2004', ['set/a', 'set/x', 'set/c', 'set/b']], ['2026', ['set/e', 'set/f', 'set/d']], ['more', ['set/decks', 'set/stamped']]]); assert.deepEqual([...html.matchAll(/<h2><button[^>]*><b>(\w+)<\/b>/g)].map(m => m[1]), ['2004', '2026', 'More']);
  assert.ok(!html.includes('<script>x') && html.includes('McDonald’s &#60;script&#62;')); assert.match(html, /<h1 class="foil">9 sets<\/h1>/); assert.doesNotMatch(html, /\{\{/);
  assert.match(html, /<title>Every Pokémon card set by year · /); assert.match(html, /name="description" content="9 English Pokémon card sets from 2004 to today/); assert.match(html, /og:description" content="9 English Pokémon card sets/); assert.match(html, /rel="canonical" href="https:\/\/[^/]+\/sets"/);
});
test('the ways to it: the front page’s sets, About, and an address in capitals', () => {
  const all = pages(); assert.match(all['about.html'], /<a href="sets">/); assert.match(fs.readFileSync(new URL('../web/app/browse.js', import.meta.url), 'utf8'), /<a class="versus" href="sets">By year<\/a>/); assert.match(all['404.html'], /\|sets\|/); assert.match(all['sets.html'], /<h1 class="foil">All sets<\/h1>/);
});
test('the more years, the wider the window has to be for strips side by side', () => { assert.equal(railFrom(29), 1039); assert.ok(railFrom(41) > 1200 && railFrom(41) < 1300); assert.match(pages({ years: yearsPage({ sets: some(), eras }) })['sets.html'], new RegExp(`years-rail\\.css" media="\\(max-width:${railFrom(3)}px\\)`)); });

// ── colors ──
const chunk = (kind, data) => { const n = Buffer.alloc(4); n.writeUInt32BE(data.length); return Buffer.concat([n, Buffer.from(kind, 'latin1'), data, Buffer.alloc(4)]); };
const file = (w, h, type, raw, extra = []) => { const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, type, 0, 0, 0], 8); return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), ...extra, chunk('IDAT', zlib.deflateSync(Buffer.from(raw))), chunk('IEND', Buffer.alloc(0))]); };
const dots = (...l) => ({ w: l.length, h: 1, rgb: Uint8Array.from(l.flatMap(x => x.slice(0, 3))), alpha: Uint8Array.from(l, x => x[3] ?? 255) });
test('a PNG says what’s see-through', () => { assert.deepEqual([...png(file(2, 1, 6, [0, 1, 2, 3, 40, 5, 6, 7, 255])).alpha], [40, 255]); assert.deepEqual([...png(file(3, 1, 3, [0, 0, 1, 2], [chunk('PLTE', Buffer.from([1, 1, 1, 2, 2, 2, 3, 3, 3])), chunk('tRNS', Buffer.from([0, 9]))])).alpha], [0, 9, 255]); });
test('a logo’s color is its strongest one, whatever is see-through or black and white', () => {
  assert.equal(logoColor(dots([200, 20, 20], [0, 0, 0], [255, 255, 255], [10, 200, 30, 20], [10, 200, 30, 0])), 'red'); assert.equal(logoColor(dots([255, 200, 0], [255, 140, 0], [20, 60, 220])), 'gold'); assert.equal(logoColor(dots([0, 0, 0], [240, 240, 240])), 'gray'); assert.equal(logoColor(dots()), 'gray');
});
test('a cover’s colors: eight from top to bottom, five from left to right', () => {
  const w = 50, h = 100, rgb = new Uint8Array(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) rgb.set(y < 35 ? [255, 0, 0] : [0, 0, 255], (y * w + x) * 3); const c = artColors({ w, h, rgb }); assert.match(c, /^[0-9a-f]{39}$/); assert.equal(c.slice(0, 3), 'd00'); assert.equal(c.slice(21, 24), '00d'); assert.equal(PLAIN.length, 39);
});
test('only what’s new is looked at, the newest first, and nothing depends on it', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'years-')), asked = [], go = o => findColors({ sets: some(), known: { logos: { a: 'red', b: 'blue', c: 'blue', e: 'red', f: 'gray' }, arts: Object.fromEntries('abefdecks stamped'.split(' ').flatMap(s => s === 'abefdecks' ? [...'abef', 'decks'] : [s]).map(s => [s, PLAIN])) }, dir, pause: 0, log: () => {}, picture: async u => { asked.push(u); if (/logo/.test(u)) return file(1, 1, 6, [0, 0, 200, 0, 255]); return Buffer.from('<html>'.repeat(20)); }, ...o });
  const got = await go(); assert.equal(got.logos.d, 'green'); assert.equal(got.logos.a, 'red'); assert.equal(got.arts.d, undefined); assert.deepEqual(asked, [`${T}en/x/d/logo.png`, `${T}en/x/d/1/low.png`]);
  asked.length = 0; assert.equal((await go()).logos.d, 'green'); assert.deepEqual(asked, [`${T}en/x/d/1/low.png`], 'what’s known isn’t asked for again, what failed is'); fs.rmSync(dir, { recursive: true });
});
test('the saved colors are whole', () => {
  const { logos, arts } = JSON.parse(fs.readFileSync(new URL('../site/years.json', import.meta.url), 'utf8')); assert.ok(Object.keys(logos).length >= 150 && Object.keys(arts).length >= 200); for (const c of Object.values(logos)) assert.match(c, /^(red|gold|green|blue|pink|gray)$/); for (const c of Object.values(arts)) assert.match(c, /^[0-9a-f]{39}$/);
});
