// All the pages of a binder at once (web/allpages.js): what web/allpagesplan.js works out for it, and that the app has its ways in.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { em, finder, fit, kindOf, LINE, near, numberOf, placeOf, rowsOf, shape, slim, spotOf } from '../web/allpagesplan.js';


const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), SIZES = []; for (let c = 1; c < 10; c++) for (let r = 1; r < 10; r++) if (c * r <= 36 && Math.max(c, r) <= 2 * Math.min(c, r)) SIZES.push([c, r]); // what web/app/sizes.js allows
const SCREENS = [[332, true], [362, true], [402, true], [531, true], [552], [772], [1052], [1232], [1392], [1872]];

test('the small pages fill the width, whatever their size, and have the shape of the binder’s own', () => {
  for (const [width, narrow] of SCREENS) for (const [cols, rows] of SIZES) for (const sub of [false, true]) {
    const s = shape({ width, cols, rows, narrow, sub }), what = `${width} ${cols}×${rows}`; assert.ok(Math.abs(s.across * s.page + (s.across - 1) * s.gap - width) < .01, what); assert.ok(s.pocket[0] > (narrow ? 26 : 50), `${what}: ${s.pocket[0]}`); assert.ok(s.pocket[0] >= (narrow ? 38 : 70) || s.across === 1, `${what}: ${s.pocket[0]}`); assert.ok(s.pitch > s.head + s.tall, what);
    assert.ok(Math.abs(s.page / s.tall - .75 * cols / rows) < .01, what);
  }
  assert.equal(shape({ width: 1277, cols: 3, rows: 3 }).across, 5); assert.equal(shape({ width: 772, cols: 3, rows: 3 }).across, 3); assert.equal(shape({ width: 322, cols: 3, rows: 3, narrow: true }).across, 2); assert.equal(shape({ width: 362, cols: 1, rows: 1, narrow: true }).across, 3);
});

test('what’s near the screen is drawn, and never more than there is', () => {
  const s = shape({ width: 1392, cols: 3, rows: 3 }), n = 383, rows = rowsOf(n, s), [first, last] = near(0, 800, 0, n, s); assert.equal(first, 0); assert.ok(last < 20 && (last + 1) % s.across === 0);
  for (let top = -100; top < rows * s.pitch; top += 137) { const [a, z] = near(top, 800, 0, n, s); assert.ok(a >= 0 && z < n && a <= z); for (let p = 0; p < n; p++) { const y = placeOf(p, s)[1], seen = y < top + 800 && y + s.head + s.tall > top; if (seen) assert.ok(p >= a && p <= z, `page ${p} at ${top}`); } }
  assert.equal(near(1e9, 800, 0, n, s)[1], n - 1); assert.deepEqual(near(0, 800, 0, 1, s), [0, 0]);
});

test('names fit their pocket without breaking in the middle of a word', () => {
  const names = ['Bulbasaur', 'Hitmonchan', 'Crabominable', 'Charizard ex', 'Fletchinder', 'Squawkabilly ex', 'Reshiram & Charizard GX', 'Team Rocket’s Mewtwo ex', 'Professor’s Research (Professor Magnolia)', 'M Charizard EX', 'Blaine’s Charizard'];
  for (const [w, h] of [[63, 54], [103, 40], [103, 38], [71, 60]]) for (const name of names) { const f = fit(name, [w, h], 14.5), words = name.split(' '); assert.ok(f.size >= 10.5, `${name}: ${f.size}`); if (name.length < 26) assert.ok(Math.max(...words.map(x => em(x, f.stretch) * f.size)) <= w + .01, `${name} in ${w}: ${JSON.stringify(f)}`); assert.ok(f.lines * f.size * LINE <= h + .01, `${name} in ${h}: ${JSON.stringify(f)}`); }
  assert.equal(slim('4', 63), 86); for (const no of ['SWSH140', 'SWSH039', 'TG12', 'SVP 044']) for (const w of [52, 63, 90]) assert.ok(em(no, slim(no, w)) * 14 <= w, `${no} in ${w}`);
  assert.equal(fit('Mew', [63, 54], 14.5).size, 14.5); assert.ok(em('W', 100) > em('i', 100) * 3 && em('W', 100) > em('W', 50)); assert.ok(Math.abs(em('Bulbasaur', 75) - (em('Bulbasaur', 50) + em('Bulbasaur', 100)) / 2) < .001);
});

test('a search goes by the beginning of words and by numbers', () => {
  const list = [{ name: 'Mewtwo', no: '150/165' }, { name: 'Mew ex', no: '151/165' }, null, { name: 'Farfetch’d', no: '83/165' }, { name: 'Mr. Mime', no: '122/165' }, { name: 'Flabébé', no: '015/198' }, { name: 'Pikachu', no: 'TG15/TG30' }, { name: 'Ho-Oh', no: '15/64' }, { name: 'Charizard', no: '4/102', set: 'Base Set' }, { name: 'Mewtwo & Mew GX', no: 'SM191' }], find = finder(list), q = t => find(t).hits;
  assert.deepEqual(q('mew'), [0, 1, 9]); assert.deepEqual(q('mew ex'), [1]); assert.deepEqual(q('MEW 151'), [1]); assert.deepEqual(q('farfetchd'), [3]); assert.deepEqual(q('mr mime'), [4]); assert.deepEqual(q('flabebe'), [5]); assert.deepEqual(q('oh'), [7]); assert.deepEqual(q('ho-oh'), [7]);
  assert.deepEqual(q('151/165'), [1]); assert.deepEqual(q('004'), [8]); assert.deepEqual(q('#4'), [8]); assert.deepEqual(q('4/102'), [8]); assert.deepEqual(q('tg15'), [6]); assert.deepEqual(q('sm19'), [9]); assert.deepEqual(q('base'), [8]); assert.deepEqual(q('ewtwo'), []); assert.deepEqual(q('  '), []); assert.deepEqual(find('nothing'), { hits: [], first: -1 });
  const f = find('15'); assert.deepEqual(f.hits, [0, 1, 5, 6, 7]); assert.equal(f.first, 5, 'the one with exactly this number leads'); assert.equal(find('mew').first, 0);
});

test('where a card is, in words', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 8].map(i => spotOf(i, 3, 3)), ['top left', 'top middle', 'top right', 'middle left', 'in the middle', 'middle right', 'bottom left', 'bottom right']); assert.deepEqual([0, 3].map(i => spotOf(i, 2, 2)), ['top left', 'bottom right']);
  assert.equal(spotOf(0, 1, 1), ''); assert.equal(spotOf(1, 1, 2), 'bottom'); assert.equal(spotOf(1, 2, 1), 'right'); assert.equal(spotOf(9, 3, 4), 'row 4, left'); assert.equal(spotOf(5, 4, 3), 'middle row, pocket 2'); assert.equal(spotOf(7, 5, 4), 'row 2, pocket 3');
  for (const [c, r] of SIZES) { const all = Array.from({ length: c * r }, (_, i) => spotOf(i, c, r)); assert.equal(new Set(all).size, c * r, `${c}×${r}: ${all}`); }
});

test('its number and its color', () => {
  assert.deepEqual(['004/165', 'TG12/TG30', '', undefined, '4/102', 'SWSH045', '000'].map(numberOf), ['4', 'TG12', '', '', '4', 'SWSH045', '0']);
  assert.equal(kindOf({ name: 'Pikachu', tags: ['lightning-type', 'gold'] }), 'lightning'); assert.equal(kindOf({ name: 'Basic Psychic Energy', tags: ['basic-energy', 'gold'] }), 'gold'); assert.equal(kindOf({ name: 'Water Energy', tags: ['basic-energy'] }), 'energy'); assert.equal(kindOf({ name: 'Energy Retrieval', tags: ['trainer', 'item'] }), 'trainer'); assert.equal(kindOf({ name: 'Bill' }), 'trainer');
});

test('white words can be read on every color', () => {
  const css = read('web/allpages.css'), light = (h, s, l) => { const f = n => { const k = (n + h / 30) % 12, c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }; return .2126 * f(0) + .7152 * f(8) + .0722 * f(4); };
  const all = [...css.matchAll(/\.k-(\w+)\{--h:(\d+);--c:(\d+)%;--l:(\d+)%\}/g)]; assert.equal(all.length, 14);
  for (const [, kind, h, c, l] of all) for (const turn of [-12, 0, 12]) assert.ok(1.05 / (light((+h + turn + 360) % 360, c / 100, l / 100) + .05) >= 4.5, `${kind} ${turn}`);
});

test('the app has a way there and back', () => {
  const engine = read('web/app/engine.js'), look = read('web/app/look.js'), phone = read('web/phone.js'); assert.match(engine, /far: \{ load: \(\) => lazy\(\(\) => import\('\.\.\/allpages\.js'\)/); assert.match(look, /farButton\(b\)/); assert.match(phone, /act\('far', 'All pages', 'button\[data-far\]'\)/); assert.doesNotMatch(engine + look, /^import [^\n]*allpages/m, 'loaded when it’s asked for, not before');
});
