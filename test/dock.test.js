// The bar with the five places (build/bar.js, web/places.js) and what its hand of cards says (web/dock-told.js).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { bar, PLACE } from '../build/bar.js';
import { DEAREST } from '../build/dearest.js';
import { full, here, sign, some, usd, words } from '../web/dock-told.js';
const WEB = path.join(import.meta.dirname, '../web'), read = f => fs.readFileSync(path.join(WEB, f.replace(/^most-expensive-[\w-]+/, 'dearest')), 'utf8'), pages = [...fs.readdirSync(WEB).filter(f => f.endsWith('.html') && !['404.html', 'visit.html', 'cross.html', 'match.html', 'faceone.html', 'compare.html', 'dearest.html'].includes(f)), ...DEAREST]; // compare.html only sends on, dearest.html is made into five; // someone's cards (visit.html) stand alone; the last three fill the window and have a way back of their own

test('every page has the bar in its HTML, and the build knows where each belongs', () => {
  for (const f of pages) { const t = read(f); assert.equal(t.split('{{{bar}}}').length, 2, f); assert.match(t, /<link rel="stylesheet" href="web\/places\.css">/, f); assert.match(t, /src="web\/places\.js"/, f); assert.ok(f in PLACE || ['about.html', 'privacy.html'].includes(f), `${f}: which of the five is lit?`); }
  for (const f in PLACE) assert.ok(pages.includes(f), f);
});
test('the bar: five places in the same order, one of them lit, links that work without a script', () => {
  for (const f of pages) {
    const h = bar(f), at = PLACE[f]; assert.deepEqual([...h.matchAll(/data-place="(\w+)"/g)].map(m => m[1]), ['binders', 'search', 'add', 'games', 'mine']); assert.deepEqual([...h.matchAll(/<span>([^<]+)<\/span>/g)].map(m => m[1]), ['Binders', 'Search', 'Add', 'Games', 'Profile'], f); assert.match(h, /data-place="add" aria-label="Add cards"/, 'its full name for screen readers'); assert.equal(h.split('aria-current="page"').length - 1, at ? 1 : 0, f); if (at) assert.match(h, new RegExp(`data-at="${at}"`));
    for (const [, to] of h.matchAll(/href="([^"]*)"/g)) assert.match(to, /^(\.\/|games|collection(#numbers)?)$/); // the pages of binders lie in folders: <base> makes these right
  }
});
test('the way back is on every page behind the first two, and leads to the one it belongs to', () => {
  const to = f => bar(f).match(/<a class="goback" href="([^"]+)"/)?.[1]; assert.equal(to('index.html'), undefined); 
  for (const f of ['plan.html', 'case.html', 'wall.html', 'want.html', 'trade.html', 'collection.html']) assert.equal(to(f), 'collection', f); for (const f of ['games.html', 'sets.html', 'foils.html', 'most-expensive-master-sets.html', 'about.html', 'privacy.html']) assert.equal(to(f), './', f);
  assert.match(bar('about.html'), /class="goback".*<\/a><script>.*history\.back\(\)/); assert.doesNotMatch(bar('collection.html') + bar('index.html'), /history\.back/);
  assert.match(bar('collection.html'), /class="goback"[^>]* data-shut/); assert.doesNotMatch(bar('case.html'), /data-shut/);
});
test('the hand leads only to pages and parts that exist', () => {
  const js = read('dock.js'), hands = [...js.slice(js.indexOf('const HANDS'), js.indexOf('const ROOM')).matchAll(/\['(\w+)', '([^']+)', '([^']+)'\]/g)].map(m => m.slice(1)); assert.equal(hands.length, 12); const roomOf = new Function(`const window={};${read('collection.html').match(/window\.roomOf = [^\n]+/)[0]};return window.roomOf`)(), kinds = read('places.js').match(/KINDS = \{([^}]+)\}/)[1];
  for (const [k, name, to] of hands) { const [page, hash] = to.split('#'); if (page === './') assert.match(kinds, new RegExp(`\\b${hash}:`), name); else { assert.ok(fs.existsSync(path.join(WEB, `${page}.html`)), to); if (hash) assert.notEqual(roomOf(`#${hash}`), 'home', to); } assert.match(js, new RegExp(`'?${k}'?`)); }
});
test('without cards every small card says what it’s for, and none says zero', () => {
  const w = words({}); assert.deepEqual(Object.keys(w), ['cards', 'shelf', 'wish', 'trades', 'show', 'settings']); for (const l of Object.values(w)) assert.ok(l[0].length > 8 && !/\d|\$/.test(l.join('')), l.join());
  assert.equal(words({ cards: 3 }).trades[0], 'Swap cards with friends'); assert.equal(words({ wishes: 2 }).cards[1], '', 'no value without cards');
});
test('with cards they say how many and what they’re worth', () => {
  const w = words({ cards: 1000, wishes: 1, spare: 150, binders: 1, usd: '$25,509', wished: '$12.50' }); assert.deepEqual(w.cards, ['1,000 cards', '$25,509']); assert.deepEqual(w.wish, ['1 card, $12.50']); assert.deepEqual(w.trades, ['150 spares to swap']); assert.deepEqual(w.shelf, ['1 binder']);
  assert.deepEqual(words({ cards: 2 }).cards, ['2 cards', ''], 'before the prices are there'); assert.equal(words({ wishes: 4 }).wish[0], '4 cards'); assert.equal(some(1, 'card'), '1 card'); assert.equal(usd(12.5), '$12.50'); assert.equal(usd(25508.7), '$25,509');
});
test('the shelf has every set with a card once they’re known, and no number before that', () => {
  const kept = { 'binder-have': '["1-n"]', 'binder-made': JSON.stringify([{ id: 'abcd1234', name: 'Mine', size: '3', slots: ['1-n'] }]) }; globalThis.localStorage = { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } }; const h = here(); assert.equal(h.binders, 0); assert.equal(words(h).shelf[0], 'Your sets and binders');
  const w = full(h, { usd: '$1', wished: '', best: [], wants: [], sets: [{ key: 'set=a', name: 'A', have: 1 }, { key: 'set=b', name: 'B', have: 7 }] }); assert.deepEqual(w.shelf.map(b => b.name), ['Mine', 'B', 'A']); assert.equal(words(w).shelf[0], '3 binders'); kept['binder-have'] = '[]'; delete globalThis.localStorage;
});
test('the sign for a list changes with its cards, not with their order', () => {
  assert.equal(sign(['1-n', '2-r'], ['3-n']), sign(['2-r', '1-n'], ['3-n'])); const seen = new Set([sign([], []), sign(['1-n'], []), sign([], ['1-n']), sign(['1-r'], []), sign(['1-n', '2-n'], []), sign(['1-n', '3-n'], [])]); assert.equal(seen.size, 6); assert.ok(sign(Array.from({ length: 5000 }, (_, i) => `${i}-n`), []).length < 24);
});
test('Add cards above the bar has every part the page’s own has', () => {
  const ids = t => [...t.matchAll(/ id="([^"]+)"/g)].map(m => m[1]).sort(), page = read('collection.html'), a = page.indexOf('<section id="numbers"'), js = read('dock-add.js'); assert.deepEqual(ids(js.slice(js.indexOf('const HTML'), js.indexOf('</section>`'))), ids(page.slice(a, page.indexOf('</section>', a))));
});
test('nothing of the hand, the search or Add cards is loaded with a page', () => {
  assert.deepEqual([...read('places.js').matchAll(/^import .*'([^']+)';$/gm)].map(m => m[1]), ['./get.js', './keepplace.js']); for (const f of ['get.js', 'keepplace.js']) assert.ok(read(f).length < 5000 && !/^import /m.test(read(f)), `${f}: small, as it comes with every page`); assert.doesNotMatch(read('places.js'), /import\('/); for (const f of pages) assert.doesNotMatch(read(f), /(dock|seek)[\w-]*\.(js|css)/, f);
});
