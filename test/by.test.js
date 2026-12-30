// One Pokémon by everyone who drew it: who gets a wall, which card of an artist hangs there, how they hang, and the page's own text and links.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { hangs, LEAST, wallList, wallPage, wallsOf } from '../build/by.js';
import { pages } from '../build/build.js';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), T = 'https://assets.tcgdex.net/en/', facts = { 3: {} };
const card = (pid, d, artist, o) => { facts[3][pid] = { artist }; return { pid, gid: 3, grp: `3-${pid}`, name: 'Snorlax', set: 'Jungle', no: '11/64', d, tags: [], sp: [143], img: `${T}x/${pid}/1`, price: 1, ...o }; };
const pockets = [card(1, 199906, 'Ken Sugimori'), card(2, 200205, 'Ken Sugimori', { price: 9 }), card(3, 201503, 'Kouki Saitou', { sp: [143, 25], price: 500 }), card(4, 201603, 'Kouki Saitou'), card(5, 201801, 'Mizue & sui'), card(6, 202001, 'sui', { img: '' }), card(7, 202101, 'Prize Artist', { tags: ['prize'] }), card(8, 202201, undefined), card(9, 202301, 'GOSSAN', { tags: ['v-union'] }), card(10, 202401, 'GOSSAN <b>', { grp: '3-10' })];
const pokemon = [{ id: 143, slug: 'snorlax', name: 'Snorlax', line: 143 }, { id: 25, slug: 'pikachu', name: 'Pikachu', line: 25 }], artists = [{ slug: 'ken-sugimori', name: 'Ken Sugimori', cards: 1138, first: 199901, last: 202611 }], go = least => wallsOf({ pokemon, pockets, facts, artists, least });

test('one picture for each artist, the oldest first', () => {
  const [w, ...rest] = go(2); assert.deepEqual(rest, [], 'Pikachu has one artist here'); assert.equal(w.slug, 'snorlax'); assert.deepEqual(w.l.map(a => [a.slug, a.c.pid, a.n]), [['ken-sugimori', 2, 2], ['kouki-saitou', 4, 2], ['mizue', 5, 1], ['sui', 5, 2], ['gossan', 9, 1], ['gossan-b', 10, 1]], 'the dearest, but rather one with a picture and with this Pokémon alone; a prize card doesn’t count');
  assert.deepEqual([w.l[0].all, w.l[0].span, w.l[1].all, w.l[1].span], [1138, '1999–2026', 2, '2016']); for (const a of w.l) assert.ok(a.at.length === 3 && a.at.every(Number.isInteger), a.slug); assert.deepEqual(go(7), []); assert.equal(LEAST, 20);
});
test('how they hang: all of them, and none alone but the last', () => {
  for (let n = 1; n < 120; n++) { const l = hangs(n); assert.equal(l.reduce((a, [, k]) => a + k, 0), n); for (const [kind, k] of l) assert.ok(kind === 'c' ? k === 2 || n === 1 : k === 3, `${n}: ${kind}${k}`); } assert.deepEqual(hangs(8).map(x => x[0]).join(''), 'abc');
});
const html = () => { const list = go(2), all = [...list, { slug: 'munchlax', name: 'Munchlax', line: 143, l: [1, 2] }, { slug: 'eevee', name: 'Eevee', line: 133, l: [1, 2, 3] }]; return pages({ overviews: { walls: { list: all.slice(0, 1), artists: 401, tones: { 2: 'aabbcc' } } } })['artists/snorlax.html']; };
test('the page: names, years and links in the HTML, nothing from a name as code', () => {
  const h = html(); assert.deepEqual([...h.matchAll(/<a class="pic[^"]*" id="([^"]+)" href="([^"]+)"/g)].map(m => m.slice(1).join(' ')), ['ken-sugimori artist/ken-sugimori', 'kouki-saitou artist/kouki-saitou', 'mizue artist/mizue', 'sui artist/sui', 'gossan artist/gossan', 'gossan-b artist/gossan-b']); assert.match(h, /<b>Ken Sugimori<\/b> <small>2002<\/small>/); assert.match(h, /data-t="Snorlax\|Jungle\|11\/64" data-p="x\/2\/1,\d+,\d+,\d+" data-c="aabbcc"/);
  assert.ok(!h.includes('GOSSAN <b>') && h.includes('GOSSAN &#60;b&#62;')); assert.doesNotMatch(h, /\{\{|<!--by:/); assert.match(h, /<h1><span class="foil">Snorlax<\/span> by 6 artists<\/h1>/); assert.match(h, /<title>Snorlax cards by 6 artists · /); assert.match(h, /name="description" content="Snorlax by 6 different artists, from 2002 to 2024, one card of each: Ken Sugimori, /); assert.match(h, /rel="canonical" href="https:\/\/[^/]+\/artists\/snorlax"/); assert.match(h, /<a class="back" href="pokemon\/snorlax"/);
  assert.ok(h.indexOf('<base href="../">') < h.indexOf('<link rel="stylesheet"') && h.indexOf('<base') > 0, 'everything is one folder up'); assert.doesNotMatch(h, /href="#/, 'with a base such a link leads to the front page');
});
test('to the next walls: its own family first', () => { const w = { slug: 'snorlax', name: 'Snorlax', line: 143, l: go(2)[0].l }, more = [{ slug: 'pikachu', name: 'Pikachu', line: 25, l: Array(90) }, w, { slug: 'munchlax', name: 'Munchlax', line: 143, l: Array(20) }]; assert.deepEqual([...wallPage('<!--by:more-->', w, { walls: more, name: 'X', artists: 401 }).matchAll(/href="([^"]+)">(\w+) <small>(\d+)/g)].map(m => m.slice(1).join()), ['artists/munchlax,Munchlax,20', 'artists/pikachu,Pikachu,90']); assert.match(wallList(more), /<a href="artists\/pikachu">Pikachu <small>90 artists<\/small><\/a>/); assert.equal(wallList([]), ''); });
test('artists/ leads to artists, and without walls there are none', () => { const p = pages({ overviews: { walls: { list: go(2), artists: 401 } } }); assert.match(p['artists/index.html'], /content="0;url=\.\.\/artists"/); assert.match(p['artists/index.html'], /noindex/); assert.ok(!Object.keys(pages()).some(f => f.startsWith('artists/') || f === 'by.html')); });
test('the ways to it: the binder’s first page, an address in capitals, the list of all artists', () => { assert.match(read('web/app/data.js'), /b\.by \? \[\[`artists\/\$\{b\.slug\}`, `By \$\{b\.by\} artists`\]\]/); assert.match(read('web/404.html'), /artists\\\/\[\\w-\]\+/); assert.match(read('web/artists.html'), /\{\{\{artists\.walls\}\}\}/); });
