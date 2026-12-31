// Flipbook: where a card lies, how long each stays, what's loaded, the file with the eyes (site/eyes.json), and the pages made from it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { clear, faceFile, faceIndex, facePages, facesOf, faceTitle, faceTiles, SMALL, TILT } from '../build/face.js';
import { pages } from '../build/build.js';
import { at, between, FILM, film, flips, grown, HIGH, LEAST, long, paced, pause, pinned, smooth, SPEEDS, spot, STEP, upright, wanted, yearMarks } from '../web/faceplan.js';
import { known } from '../build/match.js';
import { packProducts } from '../web/share.js';

const ROOT = path.join(import.meta.dirname, '..'), read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), EYES = read('site/eyes.json'), near = (a, b, m = .01) => assert.ok(Math.abs(a - b) < m, `${a} is ${b}`);
const eyesAt = (p, e) => [...spot(p, e[0] / 1000, e[1] / 1000), ...spot(p, e[2] / 1000, e[3] / 1000)], cardsIn = all => Object.entries(all).filter(([k]) => !/^(pins|looks|slope)$/.test(k)), ones = Object.values(EYES).flatMap(o => Object.values(o)).filter(Array.isArray).filter(e => !e[4]);

test('the eyes of every card lie on the same two points, whatever its picture', () => {
  for (const e of [...ones, [100, 100, 900, 900], [400, 500, 410, 300]]) { const p = pinned(e, 500, 300, 80), [x, y, X, Y] = eyesAt(p, e); near(x, 460); near(y, 300); near(X, 540); near(Y, 300); assert.ok(Math.abs(p.turn) < Math.PI / 2, 'never upside down'); }
});
test('from the side: the line from snout to eye leans the same on every card, and one drawn that way stands upright', () => {
  const t = Math.tan(20 * Math.PI / 180); for (const e of [[300, 300, 500, 250, -20], [300, 300, 420, 310, -20], [300, 300 + Math.round(200 * t / HIGH), 500, 300, -20]]) { const p = pinned(e, 500, 300, 80), [x, y, X, Y] = eyesAt(p, e); near(X - x, 80); near((X + x) / 2, 500); near((y - Y) / 80, t); if (e[3] === 300) near(p.turn, 0, .003); }
});
test('on the way to the whole card its eyes go straight there, and it ends upright in its place', () => {
  const e = [489, 280, 639, 400], a = pinned(e, 500, 300, 80), b = upright(e, 700, 420, 300), mid = (p, q = eyesAt(p, e)) => [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2], [ax, ay] = mid(between(e, a, b, 0)), [bx, by] = mid(between(e, a, b, 1));
  for (const [t, k] of [[0, a], [1, b]]) { const p = between(e, a, b, t); near(p.w, k.w); near(p.x, k.x); near(p.y, k.y); near(p.turn, k.turn); } const [x, y] = mid(between(e, a, b, .4)); near(x, ax + (bx - ax) * .4); near(y, ay + (by - ay) * .4); assert.deepEqual(spot(b, .5, .5).map(Math.round), [700, 420]); near(spot(b, 1, 1)[1], 420 + 150 * HIGH);
  const g = eyesAt(grown(e, a, 1.1), e); near(g[0], 456); near(g[2], 544); near(g[1], 300); assert.equal(smooth(-1), 0); assert.equal(smooth(2), 1); near(smooth(.5), .5);
});
test('however many cards, never more than five changes a second', () => { for (const n of [15, 28, 60, 112, 400]) for (let i = 0; i < n; i++) assert.ok(pause(i, n) + STEP >= 200, `${n}: ${i}`); assert.equal(pause(0, 28), 900); assert.equal(pause(27, 28), 1900); for (const n of [2, 3, 15, 28, 112, 400]) assert.ok(film(n).holds.every(h => h + STEP >= 189), String(n)); });
test('the video takes seven seconds at most, from the first card to the last', () => {
  for (const n of [2, 3, 5, 9, 15, 28, 29, 60, 112, 400]) { const { list, holds } = film(n); assert.equal(list[0], 0); assert.equal(list.at(-1), n - 1); assert.equal(new Set(list).size, list.length, `${n}: none twice`); assert.equal(holds.length, list.length); assert.ok(long(holds) <= FILM + 1, `${n}: ${long(holds)}`); if (n >= 15) assert.ok(long(holds) > FILM - 60, `${n}: ${long(holds)}`); assert.equal(at(holds, long(holds) + 99), list.length - 1); }
  assert.equal(film(28).list.length, 28, 'all of Gengar’s'); assert.deepEqual(film(1).list, [0]); const { holds } = film(10); assert.equal(at(holds, 0), 0); assert.equal(at(holds, holds[0]), 0); near(at(holds, holds[0] + STEP / 2), .5); assert.equal(at(holds, holds[0] + STEP), 1); let last = 0; for (let t = 0; t < 7000; t += 7) { const p = at(holds, t); assert.ok(p >= last && p - last < .2); last = p; }
});
test('faster and slower: the same cards in half the time or twice, and no more than three flashes a second', () => {
  assert.ok(SPEEDS.includes(1)); assert.deepEqual([SPEEDS[0], SPEEDS.at(-1)], [.5, 2]); const { holds } = film(28), total = long(holds); for (const v of SPEEDS) { const p = paced(holds, v); assert.equal(p.holds.length, 28); near(long(p.holds, p.step), total / v, .5); assert.ok(p.holds.every(h => h >= 0), String(v)); assert.equal(at(p.holds, long(p.holds, p.step) + 9, p.step), 27); } assert.deepEqual(paced(holds).holds, holds);
  // The changes there and back in any second, counted another way: six at most in all but a small part.
  const most = (p, turns) => { let t = 0; const when = p.holds.map(h => { const at = t; t += h + p.step; return at; }); return Math.max(...when.map(a => { const l = turns.filter((_, i) => when[i] >= a - .01 && when[i] < a + 999.9); return Array.from({ length: 24 }, (_, k) => l.filter(x => x[k]).length).filter(n => n > 6).length; })); };
  let seed = 7; const any = () => (seed = seed * 16807 % 2147483647) / 2147483647, films = [Array(28).fill(Array(24).fill(true)), ...Array.from({ length: 12 }, () => flips(Array.from({ length: 28 }, () => Array.from({ length: 24 }, any))))]; for (const turns of films) for (const v of SPEEDS) { const p = paced(holds, v, turns); assert.ok(most(p, turns) < 6, `${v}: ${most(p, turns)}`); assert.ok(long(p.holds, p.step) >= total / v - .5); if (v > 1) assert.ok(long(p.holds, p.step) < total + 1); let last = 0; for (let t = 0; t < 7000; t += 7) { const x = at(p.holds, t, p.step); assert.ok(x >= last && x - last < .25, String(t)); last = x; } }
  const f = l => flips(l.map(v => [v])).map(x => x[0]); assert.deepEqual(f([.05, .6, .05, .6]), [false, false, true, true], 'there and back'); assert.deepEqual(f([.05, .05, .6, .6, .05]), [false, false, false, false, true]); assert.deepEqual(f([.9, .99, .85]), [false, false, false], 'between light ones'); assert.deepEqual(f([.1, .16, .22, .15]), [false, false, false, false], 'little by little'); assert.deepEqual(flips([]), []);
});
test('what’s loaded: first what one sees, then what comes next, and never everything', () => {
  const l = wanted({ at: 40, n: 112 }); assert.deepEqual(l.slice(0, 3), [[40, false], [40, true], [41, true]]); assert.ok(l.length <= 14, String(l.length)); for (const i of [34, 39, 45]) assert.ok(l.some(x => x[0] === i && x[1]), String(i)); assert.ok(!l.some(x => x[0] < 34 || x[0] > 45));
  assert.deepEqual(wanted({ at: 40, n: 112, dir: -1 })[2], [39, true]); for (const a of [0, 111]) assert.ok(wanted({ at: a, n: 112 }).every(([i]) => i >= 0 && i < 112)); assert.ok(wanted({ at: 27, n: 28, loop: true }).some(([i]) => i === 0), 'before it starts again, the first ones');
  const s = wanted({ at: 40, n: 112, sweep: true }), small = s.filter(x => !x[1]).map(x => x[0]); assert.equal(new Set(small).size, 112); assert.equal(s.filter(x => x[1]).length, 1, 'large only the one under the finger'); assert.ok(small.slice(1, 14).every(i => i % 8 === 0), 'every eighth first'); assert.ok(small.slice(1, 5).every(i => Math.abs(i - 40) <= 16), 'and those nearby');
});
test('years under the line: at their first card, and never into each other', () => { const m = yearMarks([1999, 1999, 2000, 2003, 2003, 2010, 2026], 700); assert.deepEqual(m.map(x => x[1]), [1999, 2000, 2003, 2010, 2026]); const t = yearMarks(Array.from({ length: 112 }, (_, i) => 1999 + Math.floor(i / 4)), 250); for (let i = 1; i < t.length; i++) assert.ok(t[i][2] - t[i - 1][2] >= 42); assert.ok(t.length > 3 && t.at(-1)[2] < 240); });

// ── site/eyes.json ──
test('the eyes: inside the picture, the left one at the left, and other prints lead to a card that has some', () => {
  const slugs = new Map(read('site/species.json').map(s => [s.slug, s])); let n = 0;
  for (const [slug, all] of Object.entries(EYES)) {
    assert.ok(slugs.has(slug), slug); if (all.pins) { assert.equal(all.pins, 'eye-snout', slug); assert.match(all.looks, /^(left|right)$/, slug); assert.ok(Math.abs(all.slope) < 60, slug); } for (const [pid, e] of cardsIn(all)) { assert.match(pid, /^\d+$/, `${slug} ${pid}`); if (e === 0) continue; if (typeof e === 'number') { assert.ok(Array.isArray(all[e]), `${slug}: ${pid} leads to ${e}`); continue; }
      n++; const inside = (x, y) => x > 0 && x < 1000 && y > 0 && y < 1000; assert.ok(Array.isArray(e) && e.every(Number.isInteger) && (e.length === 4 ? inside(e[0], e[1]) && inside(e[2], e[3]) : e.length === 5 && (inside(e[0], e[1]) || inside(e[2], e[3])) && Math.abs(e[4]) < 60 && e.slice(0, 4).every(x => x >= -400 && x <= 1400)), `${slug} ${pid}: ${e}`); assert.ok(e[0] < e[2], `${slug} ${pid}: left is left`); const apart = Math.hypot(e[2] - e[0], (e[3] - e[1]) * HIGH); assert.ok(apart > 20 && apart < 800, `${slug} ${pid}: ${Math.round(apart)} apart`); }
  } assert.ok(n > 80, String(n));
});
test('every card in there exists', () => { const seen = known(read('site/match.json')), facts = new Set(fs.readdirSync(path.join(ROOT, 'site/facts')).filter(f => /^\d+\.json$/.test(f)).flatMap(f => Object.keys(read(`site/facts/${f}`)))); /* every product with a picture, and the newest */ for (const [slug, all] of Object.entries(EYES)) for (const [pid] of cardsIn(all)) assert.ok(pid in seen || facts.has(pid), `${slug} ${pid}`); });

test('cards that would lie on their side, or whose face is tiny, stay out; everyone in the file still has enough', () => {
  const tilted = d => { const t = d * Math.PI / 180; return [400, 500, 400 + 100 * Math.cos(t), 500 + 100 * Math.sin(t) / HIGH]; }; for (const d of [0, 30, -59.9, 59.9]) assert.ok(clear(tilted(d)), String(d)); for (const d of [60.1, -60.1, 88]) assert.ok(!clear(tilted(d)), String(d)); assert.ok(clear([400, 500, 400 + SMALL + .01, 500])); assert.ok(!clear([400, 500, 400 + SMALL - .1, 500]));
  assert.ok(clear([...tilted(70), 20]), 'from the side it’s the turn that counts, not the line'); assert.ok(!clear([...tilted(-45), 20])); assert.equal(TILT, 60);
  for (const [slug, all] of Object.entries(EYES)) { const lean = all.slope ? (all.looks === 'left' ? -all.slope : all.slope) : null, l = cardsIn(all).map(x => x[1]).filter(Array.isArray).filter(e => clear(lean && e.length < 5 ? [...e, lean] : e)); assert.ok(l.length >= LEAST, `${slug}: ${l.length}`); }
  for (const [slug, pid] of [['machamp', 124073], ['crobat', 126560], ['eevee', 85097], ['machop', 86995], ['chansey', 84172], ['blissey', 253297]]) assert.ok(!clear(EYES[slug][pid]), `${slug} ${pid}`);
});

// ── from the file to the pages ──
const sp = [{ id: 94, slug: 'gengar', name: 'Gengar' }, { id: 133, slug: 'eevee', name: 'Eevee' }], card = (pid, o = {}) => ({ id: `${pid}-h`, pid, gid: 7, grp: `7-${pid}`, vo: 0, name: `Gengar ${pid}`, no: `${pid}/99`, set: 'Test <Set>', d: 199900 + pid, sp: [94], tags: [], img: `https://assets.tcgdex.net/en/base/base3/${pid}`, ...o });
test('a face: its cards by date, each with every print that shows the same picture, and nothing that can’t be right', () => {
  const pockets = [card(3), card(1), card(1, { id: '1-r', vo: 1, img: 'other' }), card(2, { d: 201205 }), card(8), card(9, { sp: [133], name: 'Eevee 9' }), card(5, { img: null })], e = [300, 300, 500, 300];
  const { faces, odd } = facesOf({ eyes: { gengar: { 3: e, 1: e, 2: e, 8: 1, 9: e, 5: e, 77: e, 4: 0, 6: 55, 3000: [500, 1, 300, 1] }, nobody: {} }, pockets, species: sp, least: 3 }), [f] = faces;
  assert.deepEqual(f.cards.map(x => x.c.id), ['1-h', '3-h', '2-h'], 'by date, the first version of each'); assert.deepEqual(f.cards[0].pids, [1, 8]); assert.deepEqual([f.from, f.to, f.id], [1999, 2012, 94]); assert.equal(odd.length, 5, odd.join('; ')); for (const x of ['that’s Eevee', '77: no such card', 'point to 55', 'nobody', '3000']) assert.ok(odd.some(o => o.includes(x)), x);
  assert.equal(facesOf({ eyes: { gengar: { 1: e, 2: e } }, pockets, species: sp }).faces.length, 0, `fewer than ${LEAST} is none`);
  const old = card(20, { d: 199901 }), two = facesOf({ eyes: { gengar: { 1: e, 2: e, 21: e, 20: 21 } }, pockets: [...pockets, old, card(21, { st: 'heal,p,0,0,0;tag,l,.1,.5,.2,2%20of%204', img: old.img })], species: sp, least: 3 }); assert.ok(two.faces[0].cards.some(x => x.c.id === '20-h' && x.pids.includes(21)), 'rather the plain card than the one with a stamp'); assert.deepEqual(two.left, ['Gengar 3, 8'], 'what’s missing in the file');
  const [side] = facesOf({ eyes: { gengar: { pins: 'eye-snout', looks: 'left', slope: 12, 1: e, 2: e, 3: e } }, pockets, species: sp, least: 3 }).faces; assert.deepEqual(side.cards[0].e, [...e, -12]); assert.equal(side.side, true);
  const [one] = facesOf({ eyes: { gengar: { 1: e, 2: [-120, 300, 300, 310, 0], 3: [350, 400, 450, 420, -35] } }, pockets, species: sp, least: 3 }).faces; assert.deepEqual(one.cards.map(c => c.side), [undefined, true, true], 'one eye seen'); assert.deepEqual(one.cards.find(c => c.pids[0] === 2).e, [-120, 300, 300, 310, 0], 'its second point may lie outside'); const bad = facesOf({ eyes: { gengar: { 1: [-120, 300, 300, 310], 2: [-120, 300, 1200, 310, 0], 3: [300, 300, 200, 300, 0] } }, pockets, species: sp, least: 1 }); assert.equal(bad.odd.length, 3); assert.equal(bad.faces.length, 0);
  const file = faceFile(f, { 7: { 1: { artist: 'Ken Sugimori & sowsow' } } }); assert.deepEqual(file.cards[0], { id: '1-h', name: 'Gengar', no: '1/99', set: 'Test <Set>', y: 1999, by: 'Ken Sugimori and sowsow', img: pockets[1].img, st: undefined, e, also: [8] }); assert.deepEqual(faceIndex(faces), [['gengar', 'Gengar', 1999, packProducts([1, 2, 3, 8])]]);
  const [[name, html]] = [...facePages({ faces, facts: {}, sets: [{ slug: 'test', groups: [7] }], artists: [], page: '<!--title-->|<!--about-->|<!--address-->|<!--cards-->|<!--slug-->|<!--name-->|<!--head-->', domain: 'site.test', name: 'Site' })]; assert.equal(name, 'face/gengar.html'); assert.ok(html.startsWith('Gengar flipbook: 3 cards since 1999 · Site|')); assert.equal(faceTitle(f), 'Gengar flipbook');
  for (const x of ['href="https://site.test/face/gengar"', 'og:image" content="https://assets.tcgdex.net/en/base/base3/1/high.jpg"', '<h3>1999</h3>', '<h3>2012</h3>', 'href="pokemon/gengar?card=2-h">Gengar 2/99</a>, <a href="set/test">Test &#60;Set&#62;</a>', 'data/face/gengar.json', 'as="image" crossorigin="anonymous" fetchpriority="high" href="https://assets.tcgdex.net/en/base/base3/1/low.webp"', '|gengar|']) assert.ok(html.includes(x), x); assert.ok(!/<!--/.test(html) && !html.includes('<Set>')); assert.match(faceTiles(faces), /href="face\/gengar".*3 cards since 1999/);
});
test('every face has a page, one page lists them all, and wrong addresses find their way', () => {
  const e = [300, 300, 500, 300], pockets = Array.from({ length: LEAST }, (_, i) => card(i + 1)), { faces } = facesOf({ eyes: { gengar: Object.fromEntries(pockets.map(c => [c.pid, e])) }, pockets, species: sp }), all = pages({ seen: { faces, facts: {}, sets: [], artists: [] } }), one = all['face/gengar.html'];
  assert.ok(one); assert.match(one, /<base href="\.\.\/">/); assert.match(one, /rel="modulepreload" href="web\/facepile\.js"/); assert.doesNotMatch(one, /\{\{|<!--(title|about|address|cards|slug|name|head)-->/); assert.match(one, /data-face="gengar"/); assert.match(all['face.html'], /href="face\/gengar"/); assert.ok(!('faceone.html' in all));
  const [, code] = all['404.html'].match(/<script>([\s\S]*?)<\/script>/), go = p => { let to = null; new Function('location', code)({ pathname: p, search: '', hash: '', replace: x => { to = x; } }); return to; }; assert.equal(go('/face/Porygon'), '/?p=porygon', 'one that has no face: its binder'); assert.equal(go('/Face'), '/face');
});
test('the video has every year there are cards of', () => {
  const pikachu = Object.entries({ 1999: 2, 2000: 10, 2002: 1, 2003: 1, 2004: 4, 2005: 2, 2006: 6, 2007: 4, 2008: 3, 2009: 5, 2010: 3, 2011: 1, 2012: 3, 2013: 1, 2014: 2, 2015: 6, 2016: 3, 2017: 10, 2018: 6, 2019: 15, 2020: 12, 2021: 10, 2022: 10, 2023: 10, 2024: 8, 2025: 4, 2026: 35 }).flatMap(([y, n]) => Array(n).fill(+y));
  for (const years of [pikachu, pikachu.filter(y => y > 2015), pikachu.filter(y => y < 2005 || y > 2018), Array(60).fill(2026), [...Array(50).fill(1999), 2026]]) {
    const { list, holds } = film(years.length, years), seen = new Set(list.map(i => years[i])); assert.equal(seen.size, new Set(years).size, 'every year'); assert.equal(list[0], 0); assert.equal(list.at(-1), years.length - 1);
    assert.ok(list.every((v, i) => !i || v > list[i - 1]), 'in order, none twice'); assert.deepEqual(holds, film(years.length).holds); }
  const many = Array.from({ length: 90 }, (_, i) => 1950 + i), { list } = film(90, many); assert.equal(list[0], 0); assert.equal(list.at(-1), 89); assert.equal(new Set(list).size, list.length);
});
