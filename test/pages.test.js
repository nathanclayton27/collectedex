// Pages, totals and merging ticks.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { layout, onePerCard, payUpTo, sortCards, totals } from '../web/calc.js';
import { mergeList as merge } from '../web/sync.js';

const cards = n => Array.from({ length: n }, (_, i) => ({ id: `c${i}`, d: 200001, price: 1 }));
const sizes = pages => pages.map(p => p.length);

test('2×2 and 3×3 pages', () => {
  assert.deepEqual(sizes(layout(cards(9))), [4, 4, 1]);
  assert.deepEqual(sizes(layout(cards(10), 3)), [9, 1]);
});

test('the two halves of a LEGEND pair stay side by side', () => {
  for (const [across, at] of [[2, 1], [2, 3], [3, 2], [3, 8]]) {
    const list = cards(12);
    list[at].pairStart = true;
    const pockets = layout(list, across).flat(), i = pockets.indexOf(list[at]);
    assert.equal(pockets[i - 1], null);
    assert.equal(i % across, 0);
    assert.equal(pockets[i + 1], list[at + 1]);
  }
  const list = cards(6);
  list[2].pairStart = true;
  assert.ok(!layout(list, 2).flat().includes(null), 'no gap where none is needed');
});

test('halves are only kept together when both are there', () => {
  const half = (id, more) => ({ id, grp: id[0], d: 200001, join: 3, ...more }), at = list => layout(list, 3).flat().map(c => c?.id ?? '-').join(' ');
  assert.equal(at([...cards(2), half('a1', { pairStart: true }), half('b1'), half('x1', { join: undefined })]), 'c0 c1 - a1 b1 x1');
  assert.equal(at([...cards(2), half('a1', { pairStart: true }), half('x1', { join: undefined })]), 'c0 c1 a1 x1', 'the other half isn’t shown');
  assert.equal(at([...cards(1), half('a1', { pairStart: true }), half('a2', { pairStart: true }), half('b1'), half('b2')]), 'c0 a1 - a2 b1 b2', 'with versions of each half, the neighbors stay together');
});

test('the four pieces of a V-UNION are a block, and what follows goes beside it', () => {
  const four = (k, more) => ['a', 'b', 'c', 'd'].map((x, i) => ({ id: k + x, grp: k + x, d: 200001, join: k, ...(!i && { pairStart: 2 }), ...more })), show = (list, ...size) => layout(list, ...size).map(p => p.map(c => c?.id ?? '-').join(' '));
  assert.deepEqual(show([...four(1), ...cards(6)], 3), ['1a 1b c0 1c 1d c1 c2 c3 c4', 'c5']);
  assert.deepEqual(show([...cards(2), ...four(1), ...cards(1)], 3), ['c0 c1 - 1a 1b c0 1c 1d']);
  assert.deepEqual(show([...cards(1), ...four(1)], 3), ['c0 1a 1b - 1c 1d']);
  assert.deepEqual(show([...cards(5), ...four(1)], 3), ['c0 c1 c2 c3 c4 - - - -', '1a 1b - 1c 1d']);
  assert.deepEqual(show([...cards(1), ...four(1), ...four(2)]), ['c0 - - -', '1a 1b 1c 1d', '2a 2b 2c 2d']);
  assert.deepEqual(show([...four(1), ...four(2), ...cards(1)], 4, 3), ['1a 1b 2a 2b 1c 1d 2c 2d c0']);
  assert.deepEqual(show(four(1), 1, 1), ['1a', '1b', '1c', '1d']);
  assert.deepEqual(show([...cards(2), ...four(1).slice(1)], 3), ['c0 c1 1b 1c 1d'], 'one of the pieces isn’t shown');
  for (const n of [2, 3, 4]) { const list = [...cards(7), ...four(1), ...four(2), ...cards(9), ...four(3)]; assert.equal(layout(list, n).flat().filter(Boolean).length, list.length); assert.ok(layout(list, n).slice(0, -1).every(p => p.length === n * n)); }
});

test('sorts by card date, then card, then printing', () => {
  const list = [{ id: 'd', d: 201001 }, { id: 'c', grp: 'x10', d: 200001 }, { id: 'b', grp: 'x2', vo: 4, d: 200001 }, { id: 'a', grp: 'x2', vo: 0, d: 202001, gd: 200001 }];
  assert.equal(sortCards(list).map(c => c.id).join(''), 'abcd');
});

test('one per card keeps the owned printing, otherwise the first', () => {
  const list = [{ id: 'a', grp: 1, vo: 4 }, { id: 'b', grp: 1, vo: 0 }, { id: 'c', grp: 2, vo: 0 }, { id: 'd', grp: 2, vo: 4, owned: true }];
  assert.equal(onePerCard(list).map(c => c.id).join(''), 'bd');
});

test('totals: 9.75% tax, $0.65 shipping a card, cards they have left out', () => {
  const t = totals([{ id: 'a', price: 10 }, { id: 'b', price: 30 }, { id: 'c', price: 100, owned: true }, { id: 'e', price: null }]);
  assert.equal(t.sub, 40);
  assert.ok(Math.abs(t.all - (40 * 1.0975 + 2 * 0.65)) < 1e-9);
});

test('pay up to 15% or $2 over, whichever is more', () => {
  assert.deepEqual([1.5, 10, 100].map(payUpTo), [4, 12, 115]);
});

test('merging ticks keeps both devices\' changes', () => {
  assert.deepEqual(merge([], ['a'], ['b']).sort(), ['a', 'b']);
  assert.deepEqual(merge(['a', 'b'], ['b', 'c'], ['a', 'b', 'd']).sort(), ['b', 'c', 'd']);
  assert.deepEqual(merge(['a'], ['a'], []), []);
});

// The lists picked by hand aren't in the public project.
const lists = { skip: !fs.existsSync(new URL('../data/binders.json', import.meta.url)) };
test('a tick on a hand-checked binder marks one pocket there', lists, () => {
  const read = name => JSON.parse(fs.readFileSync(new URL(`../${name}`, import.meta.url), 'utf8'));
  const marks = read('site/marks.json'), pockets = new Set();
  for (const b of read('data/binders.json')) {
    const { cards } = read(`data/binders/${b.key}.json`), ids = cards.map(c => marks[c.id] ?? c.id);
    assert.equal(new Set(ids).size, cards.length, b.key);
    for (const c of cards) pockets.add(c.id);
  }
  assert.deepEqual(Object.keys(marks).filter(id => !pockets.has(id)), []);
});

test('the pages only import what the other files export', () => {
  const web = new URL('../web/', import.meta.url), text = at => fs.readFileSync(at, 'utf8');
  for (const file of fs.readdirSync(web, { recursive: true }).filter(f => /\.js$/.test(f))) {
    const at = new URL(file, web);
    for (const [, names, from] of text(at).matchAll(/import \{([^}]*)\} from '(\.[^']+)'/g)) {
      const code = text(new URL(from, at));
      for (const name of names.split(',').map(s => s.trim().split(' as ')[0]).filter(Boolean)) assert.match(code, new RegExp(`export (async )?(const|function\\*?|let) ([^;\\n]*, )?${name.replace(/[$]/g, '\\$&')}(?![\\w$])`), `${file} imports ${name} from ${from}`);
    }
  }
});

test('pages have no slot left open', () => {
  const web = new URL('../web/', import.meta.url), built = fs.readFileSync(new URL('../build/build.js', import.meta.url), 'utf8');
  for (const file of ['index.html', 'compare.html', '404.html']) for (const [slot] of fs.readFileSync(new URL(file, web), 'utf8').matchAll(/\{\{\{?\w+\}\}\}?/g)) assert.ok(built.includes(slot), `${file}: ${slot}`);
});

import { light } from '../build/build.js';
test('scripts go out without their comment lines, and are the same otherwise', () => {
  assert.equal(light('a.js', '// one\nconst a = 1; // two\n  // three\nconst u = `https://x`;\n'), 'const a = 1; // two\nconst u = `https://x`;\n'); assert.equal(light('a.css', '// x\n'), '// x\n');
});

test('a kept setting that isn’t what it should be isn’t taken', async () => {
  const { fits } = await import('../web/pages.js'); for (const v of [5, 'x', true, {}, null]) assert.deepEqual(fits(v, [1]), [1]); for (const v of [5, 'x', true, [], null]) assert.deepEqual(fits(v, { a: 1 }), { a: 1 });
  assert.deepEqual(fits(['x'], []), ['x']); assert.deepEqual(fits({ b: 2 }, {}), { b: 2 }); assert.equal(fits('3x3', 3), '3x3'); assert.equal(fits(false, true), false); assert.deepEqual(fits({ key: 'p=mew' }, null), { key: 'p=mew' }); assert.equal(fits(null, 'mp'), 'mp');
});
