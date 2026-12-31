// Card artists: everyone from A to Z in the page itself, how many cards in which year, which part of a card is shown, and how the map is laid out.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { pages } from '../build/build.js';
import { others } from '../build/lists.js';
import { artistsPage, letter, windowOf, yearly } from '../build/artists.js';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), T = 'https://assets.tcgdex.net/en/', card = (pid, d, o) => ({ pid, gid: 3, grp: `3-${pid}`, name: 'Eevee', set: 'Set ' + d, d, tags: [], sp: [133], img: `${T}x/${pid}/1`, ...o });
const some = () => [{ slug: 'big-mama', name: '"Big Mama" Tagawa', cards: [card(1, 200012)] }, { slug: '5ban', name: '5ban <b>Graphics</b>', cards: [card(2, 201103), card(3, 201104), card(4, 201104, { grp: '3-3' }), card(5, 202601, { tags: ['prize'] })] }, { slug: 'arita', name: 'Mitsuhiro Arita', cards: [card(6, 199901, { img: '' }), card(7, 199901), card(8, 200012)] }, { slug: 'eric', name: 'Éric', cards: [card(9, 202702, { img: undefined })] }];
const page = o => artistsPage({ artists: some(), shelved: [{ slug: 'arita', cover: [`${T}x/8/1`] }], tones: { 8: 'aabbcc' }, ...o });

test('everyone is on the page once, from A to Z, as a link to their binder with the number of their cards', () => {
  const html = pages({ overviews: { artists: page() } })['artists.html'], rooms = [...html.matchAll(/<section><h3 id="([\w-]+)">([^<]+)<\/h3><ul>([\s\S]*?)<\/ul><\/section>/g)].map(m => [m[1], m[2], [...m[3].matchAll(/href="artist\/([^"]+)" data-n="(\d+)"/g)].map(x => x.slice(1).join(' '))]);
  assert.deepEqual(rooms, [['az-b', 'B', ['big-mama 1']], ['az-e', 'E', ['eric 1']], ['az-m', 'M', ['arita 3']], ['az-0', '0–9', ['5ban 2']]], 'a prize card doesn’t count, two versions of a card are one');
  assert.match(html, /<b>Mitsuhiro Arita<\/b> <small>3 cards<\/small>/); assert.match(html, /<small>1 card<\/small>/); assert.ok(!html.includes('<b>Graphics') && html.includes('5ban &#60;b&#62;Graphics')); assert.doesNotMatch(html, /\{\{/);
  assert.equal([...html.matchAll(/<nav class="letters"[^>]*>([\s\S]*?)<\/nav>/g)][0][1], '<a href="#az-b">B</a><a href="#az-e">E</a><a href="#az-m">M</a><a href="#az-0">0–9</a>');
});
test('the card that shows their art: the binder’s cover, else the first with a picture, else none', () => {
  const { html } = page(); assert.match(html, /href="artist\/arita"[^>]*data-p="x\/8\/1,[\d,]+" data-c="aabbcc" data-t="Eevee\|Set 200012"/); assert.match(html, /href="artist\/5ban"[^>]*data-p="x\/2\/1,[\d,]+" data-c=""/); assert.doesNotMatch(html.match(/href="artist\/eric"[^>]*>/)[0], /data-p/);
});
test('how many cards in which year, a card in the year it first came out', () => {
  assert.equal(yearly([card(1, 199901), card(2, 200012), card(3, 201104), card(4, 202301, { grp: '3-3' })]), '0 1 1 1 12 1'); assert.match(page().html, /href="artist\/arita"[^>]*data-y="0 2 1 1" data-s="1999–2000"/); assert.equal(page().year, '2027', 'the slider goes as far as the cards'); assert.equal(artistsPage({ artists: [] }).year, '1999');
});
test('sorted by the first letter there is', () => { assert.deepEqual(['"Big Mama"', '5ban', 'Éric', 'aoki', '', 'ポケ'].map(letter), ['B', '0–9', 'E', 'A', '0–9', '0–9']); });
test('the part that’s shown is inside the art, and where to look is inside that', () => {
  for (const d of [199901, 200210, 200803, 202301]) for (const o of [{}, { tags: ['full-art'] }, { tags: ['tag-team', 'full-art'] }, { area: { kind: 'box', box: [.1, .12, .9, .5] } }]) for (const face of [undefined, [0, 0], [100, 100]]) { const [l, t, r, b] = windowOf(card(1, d, o), face), s = [d, JSON.stringify(o), l, t, r, b].join(' '); assert.ok(l >= 40 && r <= 960 && l < r - 500 && t >= 100 && b <= 580 && b - t > 200, s); }
});
test('title, description, address', () => {
  const html = pages({ overviews: { artists: page() } })['artists.html'], title = html.match(/<title>([^<]+)/)[1], about = html.match(/name="description" content="([^"]+)/)[1]; assert.match(title, /^Pokémon card artists/); assert.ok(title.length <= 70, title); assert.ok(about.length > 80 && about.replace(/&#\d+;/g, '_').length <= 165, about); assert.match(html, /rel="canonical" href="https:\/\/[^/]+\/artists"/); assert.match(html, /<h1 class="foil">Card artists<\/h1>\n\s*<p id="many">4<\/p>/); assert.doesNotMatch(pages()['artists.html'], /\{\{/);
});
test('the ways to it', () => {
  const all = pages(); assert.match(all['404.html'], /\|artists\|/); assert.match(read('web/app/browse.js'), /lane\('size', 'By size', 'By size', 'artists'\)/); assert.match(read('web/app/data.js'), /`artists#\$\{b\.slug\}`, 'All artists'/); assert.match(read('web/phone.js'), /amongAll\(b\)\.map/); assert.match(read('web/app/look.js'), /amongAll\(b\)\.map/); assert.match(others('trainers'), /<a href="artists">Artists<\/a>/); assert.doesNotMatch(others('artists'), /href="artists"/);
});
// The map's own arithmetic, taken out of the page's script: that one needs a page.
const { fill } = await import('data:text/javascript,' + encodeURIComponent(read('web/artists.js').match(/export function fill[\s\S]*?\n\}\n/)[0])), { cover } = await import('data:text/javascript,' + encodeURIComponent(read('web/crop.js').match(/export function cover.*\n/)[0]));
test('the map: every artist has as much room as cards, nothing overlaps, nothing is left empty', () => {
  const l = [1789, 1138, 743, 488, 417, 97, 46, 14, ...Array(60).fill(4), ...Array(80).fill(1)].map(n => ({ n })), sum = l.reduce((a, x) => a + x.n, 0);
  for (const [W, H] of [[374, 398], [1372, 632], [300, 900]]) { const r = fill(l, W, H), k = W * H / sum; assert.equal(r.length, l.length); r.forEach(([x, y, w, h], i) => { assert.ok(Math.abs(w * h - l[i].n * k) < 1e-6 * W * H, `${W}×${H} ${i}`); assert.ok(x > -1e-6 && y > -1e-6 && x + w < W + 1e-6 && y + h < H + 1e-6); if (l[i].n > 40) assert.ok(w / h > .35 && w / h < 4.5, [w, h].join()); }); for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const [a, b, c, d] = r[i], [e, f, g, h] = r[j]; assert.ok(Math.min(a + c, e + g) - Math.max(a, e) < 1e-6 || Math.min(b + d, f + h) - Math.max(b, f) < 1e-6, `${i} and ${j}`); } }
  assert.deepEqual(fill([{ n: 3 }], 100, 50), [[0, 0, 100, 50]]);
});
test('a tile of any shape is full of art', () => { const win = [80, 128, 920, 460, 500, 280]; for (const ratio of [.4, 1, 1.45, 2.5, 6]) { const [x, y, w] = cover(win, ratio), h = w / ratio * 63 / 88; assert.ok(x >= 79 && x + w <= 921 && y >= 127 && y + h <= 461, [ratio, x, y, w, h].join(' ')); assert.ok(w > 838 || h > 330, 'as large as it gets'); } assert.ok(cover([80, 128, 920, 460, 80, 128], .5)[0] === 80); });
