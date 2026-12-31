// The most cards: a card counts once and in its first year, the end of the race is what the binders say, places with ties, who runs, and the list with everyone.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { pages } from '../build/build.js';
import { growth, racePage, runners } from '../build/race.js';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), poke = (id, slug, name = slug) => ({ id, slug, name }); let n = 0;
const card = (sp, d, o) => ({ id: `c${++n}`, pid: n, grp: `g${n}`, sp, d, tags: ['fire-type'], img: `https://assets.tcgdex.net/en/x/${n}`, name: `X ${n}`, set: 'X', ...o });
const three = [poke(1, 'one', 'One'), poke(2, 'two', "Two's <b>"), poke(3, 'three', 'Three'), poke(4, 'none', 'None')];

test('a card counts once, in the year it first came out, and prizes don’t', () => {
  const pockets = [card([1], 200105, { grp: 'a' }), card([1], 199906, { grp: 'a' }), card([1, 2], 200301), card([1], 200301, { tags: ['prize'] }), card([], 200301)], [a, b, c] = growth({ pokemon: three, pockets, last: 2004 });
  assert.deepEqual(a.y, [1, 1, 1, 1, 2, 2]); assert.deepEqual(b.y, [0, 0, 0, 0, 1, 1]); assert.deepEqual([a.n, b.n, c.n, a.type], [2, 1, 0, 'fire']);
});
test('who runs: everyone who was ever in front', () => {
  const all = [poke(1, 'a'), poke(2, 'b'), poke(3, 'c')].map((p, i) => ({ p, y: [[3, 3, 3], [1, 4, 4], [0, 0, 9]][i], n: [3, 4, 9][i] })); assert.deepEqual(runners(all, 1).map(g => g.p.slug), ['c', 'b', 'a'], 'today’s first one first'); assert.deepEqual(runners(all.map(g => ({ ...g, y: [0, 0, 0] })), 1), []); assert.deepEqual(runners([]), []);
});
test('the list: everyone with a card, by number, with the same place for the same number', () => {
  const pockets = [card([3], 199901), card([3], 200501), card([1], 199901), card([2], 202611)], r = racePage({ pokemon: three, pockets }), html = pages({ overviews: { 'most-cards': r } })['most-cards.html']; assert.deepEqual([...html.matchAll(/<li id="([^"]+)"><span>(\d+)<\/span><a href="pokemon\/([^"]+)">([^<]+)<\/a> <b>(\d+)<\/b>/g)].map(m => m.slice(1)), [['three', '1', 'three', 'Three', '2'], ['one', '2', 'one', 'One', '1'], ['two', '2', 'two', 'Two’s &#60;b&#62;', '1']]);
  assert.deepEqual([r.places.get('two'), r.places.has('none'), r.count, r.last], [2, false, '3', '2026']); assert.match(html, /<p id="lead"><b class="foil">Three<\/b> leads with 2 cards<\/p>/); assert.match(html, /max="2026"/); assert.doesNotMatch(html, /\{\{/);
  const run = JSON.parse(html.match(/id="run">(.*?)<\/script>/s)[1]); assert.deepEqual(run.map(x => x[0]), ['Three', 'One', "Two's <b>"]); for (const x of run) { assert.equal(x[3].length, 28); const [l, t, w] = x[5]; assert.ok(l >= 0 && l + w <= 1000 && t >= 0 && t + w * 63 / 88 <= 1000, x[0]); }
});
test('title, description, address, without lists, the ways to it', () => {
  const pockets = Array.from({ length: 9 }, (_, i) => card([1 + i % 3], 200001 + i)), all = pages({ overviews: { 'most-cards': racePage({ pokemon: three, pockets }) } }), html = all['most-cards.html'], title = html.match(/<title>([^<]+)/)[1], about = html.match(/name="description" content="([^"]+)/)[1]; assert.match(title, /^Which Pokémon has the most cards/); assert.ok(title.length <= 75, title); assert.ok(about.length > 80 && about.length <= 170, about); assert.match(html, /rel="canonical" href="https:\/\/[^/]+\/most-cards"/);
  assert.doesNotMatch(pages()['most-cards.html'], /\{\{/); assert.equal(racePage({}).html, ''); assert.match(all['404.html'], /\|most-cards\|/); assert.match(read('web/app/browse.js'), /'Most cards by year', 'Most cards', 'most-cards'\)/);
});
