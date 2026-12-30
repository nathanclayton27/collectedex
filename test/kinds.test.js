// Kinds of card: every kind once with a link, a spot on a real card for each, the mark in words, what happens when a card or a kind is new or gone, and the foil that's drawn.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { pages } from '../build/build.js';
import { kindsPage, markOf, tall, windowAt } from '../build/kinds.js';
import { TAGS } from '../build/tags.js';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), hand = JSON.parse(read('site/lens.json')), T = 'https://assets.tcgdex.net/en/', kind = (slug, o) => ({ slug, name: slug, cards: 12, first: 199901, last: 202611, cover: [`${T}cover/${slug}`], ...o });
const card = (set, name, variant, tags, o) => ({ id: name + variant, pid: 1, grp: name, set, name, no: `${name.split(' ').at(-1)}/99`, variant, tags, d: 202306, img: `${T}x/${name.split(' ').at(-1)}`, ...o });

test('every kind there is has its spot, once, inside the card, in a part of the page', () => {
  assert.deepEqual(hand.kinds.map(h => h.k).sort(), TAGS.map(t => t.slug).sort(), 'site/lens.json and build/tags.js name the same kinds'); const parts = new Set(hand.parts.map(p => p[0]));
  for (const h of hand.kinds) { const [x, y, w] = windowAt(h.at, h.wide, h.side); assert.ok(x >= 0 && x + w <= 1000 && y >= 0 && y + tall(w, h.side) <= 1000, h.k); assert.ok(parts.has(h.in) && h.set && h.card, h.k); const X = h.at[0] * 10, Y = h.at[1] * 10; assert.ok(X >= x && X <= x + w && Y >= y && Y <= y + tall(w, h.side), `${h.k}: the spot is in its window`); }
});
test('the page: links, numbers, marks in words', () => {
  const kinds = [kind('gold', { name: 'Gold cards', cards: 1309 }), kind('common', { name: 'Commons' }), kind('break', { name: 'BREAK', cards: 1 }), kind('owned', { name: "Trainers' Pokémon" })], pockets = [card('151', 'Mew ex 205', '', ['gold']), card('Paldea Evolved', 'Pikachu 62', 'Normal', ['common']), card('BREAKpoint', 'Greninja BREAK 41', '', ['break']), card('Destined Rivals', "Misty's Psyduck 45", 'Normal', ['owned'])], said = [];
  const html = pages({ overviews: { kinds: kindsPage({ kinds, pockets, hand, log: s => said.push(s) }) } })['kinds.html'], rooms = [...html.matchAll(/<section id="at-(\w+)"><h2>([^<]+)<\/h2><ul class="grid">([\s\S]*?)<\/ul>/g)].map(m => [m[1], m[2], [...m[3].matchAll(/<a class="kd" id="([^"]+)" href="kind\/([^"]+)"/g)].map(x => x[1] === x[2] && x[1])]);
  assert.deepEqual(rooms, [['number', 'Beside the number', ['common', 'gold']], ['name', 'In the name', ['break', 'owned']]]); assert.deepEqual(said, []); assert.match(html, /<a href="#at-number">Number<\/a><a href="#at-name">Name<\/a><\/nav>/, 'only parts with something in them'); assert.match(html, /<p id="many">4<\/p>/); assert.doesNotMatch(html, /\{\{/);
  assert.match(html, /<b>Gold cards<\/b> <em class="mk gold" role="img" aria-label="three gold stars">(<svg[^>]*aria-hidden="true"><path[^>]*\/><\/svg>){3}<\/em><\/span> <small>1,309 cards<\/small>/); assert.match(html, /<small>1 card<\/small>/); assert.match(html, /id="common"[^>]* data-p="x\/62,12,\d+,425"/); assert.match(html, /id="break"[^>]* data-p="x\/41,\d+,\d+,\d+,1"[^>]* data-c="Greninja BREAK 41\/99\|BREAKpoint"/); assert.match(html, /Trainers’ Pokémon/);
  assert.match(markOf({ mark: '●' }), /one black circle/); assert.match(markOf({ mark: '☆' }), /one outlined star/); assert.match(markOf({ mark: 'δ' }), /<em class="mk">δ<\/em>/); assert.equal(markOf({}), '');
});
test('a card that’s gone, and a kind nobody has looked at yet: the picture of its binder, and a word in the log', () => {
  const said = [], { html, set, count } = kindsPage({ kinds: [kind('common'), kind('futuristic-rare', { name: 'Futuristic <rares>' }), kind('bare', { cover: undefined })], pockets: [], hand, log: s => said.push(s) }); assert.equal(set, 0); assert.equal(count, '3');
  assert.deepEqual(said, ['kinds: no Pikachu 62 from Paldea Evolved any more, for common (site/lens.json)', 'kinds: Futuristic <rares> is new, its spot isn\'t set yet (site/lens.json)', 'kinds: bare is new, its spot isn\'t set yet (site/lens.json)']);
  assert.match(html, /id="common"[^>]* data-p="cover\/common,/); assert.match(html, /id="futuristic-rare" href="kind\/futuristic-rare" data-p="cover\/futuristic-rare,/); assert.doesNotMatch(html, /<rares>|id="bare"[^>]* data-p|data-c=/); assert.match(html, /at-number[\s\S]*futuristic-rare/);
});
test('where the foil tells it’s drawn, on TCGdex’s scan, and a stamp goes on, but not a label', () => {
  const pockets = [card('Prismatic Evolutions', 'Eevee 74', 'Poké Ball pattern', ['poke-ball-pattern'], { img: 'https://images.scrydex.com/pokemon/sv8pt5-74pb/small', price: 9 }), card('Prismatic Evolutions', 'Eevee 74', 'Normal', ['common']), card('Brilliant Stars', 'Arceus V 122', 'Metal card', ['metal-card'], { st: 'tag,l,.094,.46,.304,Metal%20card' }), card('Sword & Shield Promos', 'Gengar SWSH241', 'Staff', ['staff', 'prerelease'], { st: 'gold,l,.097,.455,.144,STAFF' }), card('Sword & Shield Promos', 'Gengar SWSH241', '', ['prerelease'])];
  const { html, foils } = kindsPage({ kinds: ['poke-ball-pattern', 'metal-card', 'staff', 'prerelease'].map(k => kind(k)), pockets, hand }), f = JSON.parse(foils); assert.deepEqual(Object.keys(f), ['poke-ball-pattern', 'metal-card']); assert.equal(f['poke-ball-pattern'].img, `${T}x/74`); assert.equal(f['poke-ball-pattern'].variant, 'Poké Ball pattern'); assert.equal(f['poke-ball-pattern'].price, undefined); assert.equal(f['metal-card'].st, undefined);
  assert.match(html, /id="staff"[^>]* data-v="gold,l,\.097,\.455,\.144,STAFF"/); assert.doesNotMatch(html.match(/id="prerelease"[^>]*>/)[0], /data-v/); assert.doesNotMatch(html.match(/id="metal-card"[^>]*>/)[0], /data-v/);
});
test('title, description, address, the ways to it', () => {
  const all = pages({ overviews: { kinds: kindsPage({ kinds: TAGS.map(t => kind(t.slug)), hand }) } }), html = all['kinds.html'], title = html.match(/<title>([^<]+)/)[1], about = html.match(/name="description" content="([^"]+)/)[1]; assert.match(title, /^Pokémon card rarities and kinds/); assert.ok(title.length <= 75, title); assert.ok(about.length > 80 && about.length <= 165, about); assert.match(html, /rel="canonical" href="https:\/\/[^/]+\/kinds"/); assert.doesNotMatch(pages()['kinds.html'], /\{\{/);
  assert.match(all['404.html'], /\|kinds\|/); assert.match(read('web/app/browse.js'), /href="kinds">Up close</); assert.match(read('web/app/data.js'), /`kinds#\$\{b\.slug\}`, 'All kinds of card'/);
});
