// Trainer cards as strips from a photo booth: which pictures, which part of each, the page's own text and links, and that what's new gets there by itself.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { pages } from '../build/build.js';
import { photo, pick, stripOf, strips, trainersPage } from '../build/strips.js';

const T = 'https://assets.tcgdex.net/en/', read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), hand = JSON.parse(read('site/strips.json'));
const card = (pid, name, d, o) => ({ pid, gid: 3, grp: pid, name, set: 'Set ' + d, d, tags: ['supporter'], sp: [], img: `${T}x/${pid}/1`, ...o });
const cynthia = [card(1, "Cynthia's Feelings", 200908, { set: 'Supreme Victors' }), card(2, 'Cynthia', 201802), card(3, 'Cynthia', 201802, { tags: ['supporter', 'full-art'] }), card(4, 'Cynthia', 201908), card(5, "Cynthia's Garchomp ex", 202505, { tags: ['ex'], sp: [445] })], facts = { 3: { 1: { artist: 'Ken Sugimori' }, 2: { artist: 'Ken Sugimori' }, 3: { artist: 'Ken Sugimori' }, 4: { artist: 'Ken Sugimori' } } };
const of = (cards, o) => pick({ trainer: { slug: 'cynthia', name: 'Cynthia', kind: 'character', cards }, facts, ...o }).map(c => c.pid), shelf = (slug, name, kind, cards, o) => ({ slug, name, kind, cards, first: 200908, last: 202505, ...o });

test('a strip has a Trainer’s own cards, the oldest first: no Pokémon, no reprint, not more than four', () => {
  assert.deepEqual(of(cynthia), [1, 2, 3], 'the same picture again and the Pokémon are left out'); assert.deepEqual(of([]), []); assert.deepEqual(of([card(7, 'Cynthia', 200000, { img: '' })]), [], 'without a picture there’s none');
  const many = Array.from({ length: 9 }, (_, i) => card(20 + i, 'Plan ' + i, 200000 + i * 100)); assert.equal(of(many).length, 4); assert.deepEqual(of(many), [...of(many)].sort((a, b) => a - b)); assert.deepEqual(of(many, { faces: { 22: [50, 50], 24: [50, 50], 26: [50, 50], 28: [50, 50] } }), [22, 24, 26, 28], 'cards with a face come first');
  assert.deepEqual(of(cynthia, { hand: { not: ['1'] } }), [2, 3]); assert.deepEqual(of(cynthia, { hand: { pick: { cynthia: ['3', '1'] } } }), [3, 1], 'as somebody has set them'); assert.deepEqual(of(cynthia, { hand: { pick: { cynthia: ['99'] } } }), [1, 2, 3], 'cards that are gone don’t leave it empty');
});
test('the photo is inside the card’s picture, wherever the face is', () => {
  for (const d of [199901, 200210, 200803, 201305, 202301]) for (const tags of [['supporter'], ['supporter', 'full-art']]) for (const face of [undefined, [0, 0], [50, 40], [100, 100]]) { const [x, y, w] = photo(card(1, 'A', d, { tags }), { face }), h = w * 198 / 300 * 63 / 88; assert.ok(x >= 20 && x + w <= 980 && y >= 100 && y + h <= 600, [d, tags, face, x, y, w].join(' ')); }
  const [x, y, w] = photo(card(1, 'A', 202301), { at: [50, 40, 30] }); assert.deepEqual([x, w], [350, 300]); assert.ok(Math.abs(y - 329) <= 1);
});
test('photos nobody has looked at are named in the build’s log, and are on the page all the same', () => {
  const said = [], trainers = [{ slug: 'cynthia', name: 'Cynthia', kind: 'character', cards: cynthia }, { slug: 'candy', name: 'Rare Candy', kind: 'item', cards: [card(50, 'Rare Candy', 200000, { tags: ['item'] })] }], m = strips({ trainers, facts, faces: {}, hand: { seen: '1 2' }, log: s => said.push(s) });
  assert.equal(said.length, 1); assert.match(said[0], /: 1 photo nobody has looked at yet .*3 Cynthia, Set 201802 \(cynthia\)$/); assert.equal(m.get('cynthia').length, 3); assert.equal(m.get('candy').length, 1); said.length = 0; strips({ trainers, facts, faces: {}, hand: { seen: '1 2 3' }, log: s => said.push(s) }); assert.deepEqual(said, []);
  assert.deepEqual(stripOf(m.get('cynthia'))[1].slice(0, 1), [`${T}x/2/1`]); assert.equal(stripOf(m.get('cynthia'))[1].length, 4); assert.equal(stripOf(undefined), undefined);
});
const some = () => { const l = [shelf('cynthia', 'Cynthia', 'character', 33), shelf('misty', 'Misty', 'character', 53), shelf('candy', 'Rare Candy <b>"$&"</b>', 'item', 12), shelf('tool', "Professor's Tool", 'tool', 2), shelf('gym', 'Gym', 'stadium', 1), shelf('old', 'Old one', 'supporter', 3)]; return { trainers: l, strips: strips({ trainers: [{ slug: 'cynthia', name: 'Cynthia', kind: 'character', cards: cynthia }], facts, faces: {} }) }; };
test('the page has every Trainer once, as a link to the binder, with the name as its address', () => {
  const html = pages({ overviews: { trainers: trainersPage(some()) } })['trainers.html'], rooms = [...html.matchAll(/<section id="(\w+)"( hidden)?><h2>([^<]+)<\/h2>([\s\S]*?)<\/section>/g)].map(m => [m[1], !!m[2], m[3], [...m[4].matchAll(/<li class="strip" id="([^"]+)"[^>]*><a class="paper" href="([^"]+)"/g)].map(x => x.slice(1).join(' '))]);
  assert.deepEqual(rooms, [['people', false, '2 people', ['cynthia trainer/cynthia', 'misty trainer/misty']], ['supporters', true, '1 Supporter', ['old trainer/old']], ['items', true, '2 Items', ['candy trainer/candy', 'tool trainer/tool']], ['stadiums', true, '1 Stadium', ['gym trainer/gym']]]);
  assert.match(html, /<b>Cynthia<\/b> <small>33 cards<\/small>/); assert.match(html, /<b>Gym<\/b> <small>1 card<\/small>/); assert.ok(!html.includes('<b>"$&"') && html.includes('Rare Candy &#60;b&#62;&#34;$&#38;&#34;&#60;/b&#62;')); assert.ok(html.includes('Professor’s Tool')); assert.doesNotMatch(html, /\{\{/);
  assert.match(html, /data-p="x\/1\/1,\d+,\d+,\d+,0 x\/2\/1,\d+,\d+,\d+,1 x\/3\/1,\d+,\d+,\d+,1"/); assert.match(html, /id="sets">\["Supreme Victors, 2009","Set 201802, 2018"\]</);
  assert.equal([...html.matchAll(/ data-kind="(\w+)" aria-pressed="(\w+)"/g)].map(m => m.slice(1).join()).join(' '), 'people,true supporters,false items,false stadiums,false');
});
test('its title, its description and its address', () => {
  const html = pages({ overviews: { trainers: trainersPage(some()) } })['trainers.html'], title = html.match(/<title>([^<]+)/)[1], about = html.match(/name="description" content="([^"]+)/)[1]; assert.match(title, /^Trainer cards: Pokémon /); assert.ok(title.length <= 75, title.length); assert.ok(about.length > 70 && about.length <= 165, about); assert.match(about, /^2 people such as Misty and Cynthia, 1 Supporter/); assert.match(html, /rel="canonical" href="https:\/\/[^/]+\/trainers"/);
});
test('a kind without any has no tab, and a build without lists still gives a page', () => {
  const p = trainersPage({ trainers: [shelf('gym', 'Gym', 'stadium', 1)], strips: new Map() }); assert.match(p.tabs, /^<button [^>]*data-kind="stadiums" aria-pressed="true">Stadiums<\/button>$/); assert.equal(p.first, '1<span> Stadium</span>'); assert.doesNotMatch(p.html, / hidden/); assert.doesNotMatch(pages()['trainers.html'], /\{\{/); assert.doesNotThrow(() => trainersPage({ trainers: [], strips: new Map() }));
});
test('the ways to it: the Trainers’ tab on the front page, an address in capitals, the bar below', () => {
  const all = pages({ overviews: { trainers: trainersPage(some()) } }), browse = read('web/app/browse.js'); assert.match(browse, /href="trainers\$\{ROOM\[state\.people\] \?\? ''\}">Photo strips</); for (const [, id] of browse.match(/ROOM = \{([^}]+)\}/)[1].matchAll(/'#(\w+)'/g)) assert.match(trainersPage(some()).html, new RegExp(`<section id="${id}"`), id); assert.match(all['404.html'], /\|trainers\|/); assert.match(read('web/dock.js'), /trainers/); assert.match(all['trainers.html'], /<nav class="ways"[^>]*>.*<a href="sets">/); assert.doesNotMatch(all['trainers.html'].match(/<nav class="ways"[\s\S]*?<\/nav>/)[0], /href="trainers"/);
});
test('what was set by hand is whole', () => {
  const seen = hand.seen.split(' '); assert.equal(new Set(seen).size, seen.length); for (const id of seen) assert.match(id, /^\d+$/); for (const [id, at] of Object.entries(hand.at)) { assert.match(id, /^\d+$/); assert.equal(at.length, 3, id); const [x, y, w] = at; assert.ok(x > 0 && x < 100 && y > 0 && y < 100 && w >= 15 && w <= 96, id); } for (const id of hand.not) assert.match(id, /^\d+$/);
});
