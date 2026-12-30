// The card of the day and "Step back" (web/step*.js, build/step.js): the rule for the days, who starts with it, the addresses, and where everything is.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { test } from 'node:test'; import vm from 'node:vm';
import { ahead, scriptsOf } from '../build/build.js';
import { AHEAD, bestOf, candidates, pictured, plan, proven, START, stepFiles } from '../build/step.js';
import { cardOf, dayIn, filled, fromHash, OWN, toHash } from '../web/stepday.js';
import { between, layout, PAGEH, PAGEW, pagesOf, PH, PW, settled, view, whoAt, yearOf } from '../web/stepplan.js';

const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), json = f => JSON.parse(read(f)), { rooms: given } = json('../site/foilrooms.json'), { kinds } = json('../site/foils.json'), SAMPLE = json('foilrooms.sample.json');
// Real cards of every foil room, each a few times with other numbers, so there's a pool for some hundred days. As in the build, a room has its list.
const card = (x, i, more = {}) => ({ ...x, pid: parseInt(x.id) + i * 1e6, id: `${parseInt(x.id) + i * 1e6}-h`, grp: `${x.id} ${i}`, vo: 0, price: 5 + i, sp: [1 + (parseInt(x.id) * 7 + i * 13) % 60], img: `https://assets.tcgdex.net/en/a/a/${parseInt(x.id)}-${i}`, tags: (x.tags ?? []).filter(t => t !== 'reverse-holo'), type: 'Holo Rare', ...more });
const rooms = given.map(r => ({ ...r, list: SAMPLE[r.key] ?? [] })), pockets = given.flatMap(r => (SAMPLE[r.key] ?? []).flatMap(x => Array.from({ length: 6 }, (_, i) => card(x, i, { type: x.type })))), pool = candidates({ pockets, rooms, kinds, least: 1 });

test('only cards whose foil is known from a photo or a scan of its kind', () => {
  assert.ok(pool.length > 100, `${pool.length} in the pool`); for (const { c, room } of pool) assert.equal(proven(c, { rooms, kinds }), room, c.name);
  for (const x of SAMPLE['']) assert.equal(proven(card(x, 0, { type: x.type }), { rooms, kinds }), null, `${x.name} belongs to no room`);
  const told = structuredClone(kinds); for (const l of Object.values(told)) for (const k of l) k.sure = 'text'; assert.equal(candidates({ pockets, rooms, kinds: told, least: 1 }).length, 0, 'what only a text says isn’t enough');
  const guessed = rooms.map(r => ({ ...r, kinds: r.kinds.map(k => ({ ...(typeof k === 'string' ? { kind: k } : k), by: 'name' })) })); assert.equal(candidates({ pockets, rooms: guessed, kinds, least: 1 }).length, 0, 'nor a part of a room that goes by a name');
});
test('only with a picture of its own, in both sizes', () => {
  const c = { img: 'https://assets.tcgdex.net/en/a/a/1' }; assert.ok(pictured(c)); assert.ok(!pictured({ ...c, like: 1 }), 'another version’s picture'); assert.ok(!pictured({ ...c, st: 'x' }), 'one with something drawn on it'); assert.ok(!pictured({ img: 'https://example.com/1.jpg' })); assert.ok(!pictured({}));
});
test('a Pokémon with a small binder, a card without a price, a prize card and a second version stay out', () => {
  const one = pool[0].c, from = (l, least = 1) => candidates({ pockets: l, rooms, kinds, least }).length; assert.equal(from([one]), 1); assert.equal(from([one], 2), 0); assert.equal(from([{ ...one, price: null }]), 0); assert.equal(from([{ ...one, tags: [...one.tags, 'prize'] }]), 0); assert.equal(from([{ ...one, sp: [1, 2] }]), 0); assert.equal(from([one, { ...one, pid: one.pid + 1, vo: 1 }]), 1);
});

test('no card comes twice before all of them have had their day', () => {
  const all = new Set(pool.map(x => x.c.pid)).size, l = plan({ pool, days: all }); assert.ok(all > 60); assert.equal(new Set(l).size, all); const more = plan({ pool, days: all + 40 }); assert.deepEqual(more.slice(0, all), l, 'the same days, however far ahead'); assert.equal(new Set(more.slice(-Math.floor(all / 2))).size, Math.floor(all / 2), 'then it starts again, and none is soon back');
});
test('one Pokémon isn’t back within weeks, as long as there are others', () => {
  const many = Array.from({ length: 600 }, (_, i) => ({ c: { pid: i + 1, sp: [i % 200], set: `s${i % 40}` }, room: { key: `f${i % 9}` } })), of = new Map(many.map(x => [x.c.pid, x])), l = plan({ pool: many, days: 300 }).map(id => of.get(id)); let mon = 0, foil = 0; l.forEach((x, i) => { if (l.slice(Math.max(0, i - 60), i).some(y => y.c.sp[0] === x.c.sp[0])) mon++; if (i && l[i - 1].room.key === x.room.key) foil++; }); assert.equal(mon, 0); assert.equal(foil, 0);
});
test('days that have been on the site keep their card; new cards change few of the others', () => {
  const few = pool.slice(0, -8), was = plan({ pool: few, days: 80 }), now = plan({ pool, shown: was.slice(0, 40), days: 80 }); assert.deepEqual(now.slice(0, 40), was.slice(0, 40)); const other = plan({ pool, days: 80 }).filter((id, i) => id !== was[i]).length; assert.ok(other < 40, `${other} of 80 days`);
  const gone = was[10], left = plan({ pool: few.filter(x => +x.c.pid !== gone), shown: was, days: 80 }); assert.notEqual(left[10], gone, 'a card that isn’t right anymore loses its day'); assert.deepEqual(left.filter((_, i) => i !== 10), was.filter((_, i) => i !== 10));
});
test('the files of the site: today, yesterday and the next weeks, and every day so far', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'days-')), of = { pockets, rooms, kinds, dir, asOf: '2027-01-20T20:00:00Z', lines: [{ cards: pockets }] }, day = n => new Date(Date.parse(START) + n * 864e5).toISOString().slice(0, 10);
  const kept = { ...of, pockets: pockets.flatMap(c => [c, { ...c, id: `${c.pid}-x`, tags: [], type: 'Common', price: 1 }, { ...c, id: `${c.pid}-y`, tags: [], type: 'Common', price: 1 }]) }, a = await stepFiles({ ...kept, today: day(0) }), b = await stepFiles({ ...kept, today: day(9) }), step = b['data/step.json'];
  assert.equal(a['data/step.json'].from, START); assert.equal(a['data/step.json'].of.length, AHEAD + 1); assert.equal(step.from, day(8)); assert.equal(step.of.length, AHEAD + 2); assert.deepEqual(b['api/days.json'].of.slice(0, AHEAD + 1), a['api/days.json'].of, 'nothing that was on the site has changed'); assert.deepEqual(step.of.map(c => +c.pid), b['api/days.json'].of.slice(8));
  for (const c of step.of) { assert.ok(c.id && c.img && c.set && c.d && c.room[1] && c.price, c.name); assert.ok(!('ask' in c)); }
});
test('where the card is in its binder, and a year of its prices, come along', async () => {
  const x = pool[0].c, line = [...Array.from({ length: 13 }, (_, i) => ({ ...x, id: `${i}-n`, grp: `g${i}`, tags: i === 3 ? ['prize'] : [], type: 'Common' })), x], days = Array.from({ length: 54 }, (_, i) => new Date(Date.parse('2026-01-01') + i * 7 * 864e5).toISOString().slice(0, 10)), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'days-')), { 'data/step.json': { of: [c] } } = await stepFiles({ pockets: line, rooms, kinds, dir, asOf: '2027-01-12T20:00:00Z', today: START, lines: [{ cards: line }], past: { days, of: new Map([[x.id, days.map((_, i) => 1000 + i)]]) } });
  assert.equal(c.id, x.id); assert.equal(c.n, 13, 'prize cards aren’t counted'); assert.equal(c.at, 12); assert.equal(c.year.line.length, 13); assert.ok(c.year.was > 999 && c.year.was < 1010, c.year.was);
});
test('for the wall: the best looking card of each Pokémon', () => { const [a, b] = pool.map(x => x.c), of = (c, type, price) => ({ c: { ...c, sp: [7], type, price }, room: {} }); assert.deepEqual(bestOf([of(a, 'Holo Rare', 900), of(b, 'Full Art', 3)]), { 7: b.id }); assert.deepEqual(bestOf([of(a, 'Holo Rare', 9), of(b, 'Holo Rare', 3)]), { 7: a.id }); });

// ── the page ──
test('what the page asks for ahead: the card on a first visit, the first list for everybody else', () => {
  const days = { from: '2026-12-29', of: ['a', 'b', 'c'].map(x => ({ img: `https://assets.tcgdex.net/${x}` })) }, popular = [{ fan: [{ img: 'https://assets.tcgdex.net/fan' }] }], html = ahead(popular, days), text = [...html.matchAll(/<script>([^]*?)<\/script>/g)].map(m => m[1]).at(-1);
  const run = (kept = {}, at = {}, date = '2026-12-30T09:00') => { const l = []; class D extends Date { constructor(...a) { a.length ? super(...a) : super(date); } } vm.runInNewContext(text, { Date: D, Math, JSON, location: { origin: 'https://a.example', search: '', hash: '', ...at }, history: { state: at.state ?? null }, localStorage: { getItem: k => k in kept ? JSON.stringify(kept[k]) : null }, document: { referrer: at.from ?? '', createElement: () => ({}), head: { append: x => l.push(x.href) } } }); return l; };
  const first = run(); assert.ok(first.some(u => /tcgdex\.net\/b/.test(u)), 'today’s card'); assert.ok(first.includes('web/step.js') && first.includes('web/step.css') && first.includes('data/step.json')); assert.ok(!first.some(u => /fan/.test(u))); for (const f of first.filter(u => u.startsWith('web/'))) assert.ok(fs.existsSync(new URL(`../${f}`, import.meta.url)), f);
  assert.ok(run({}, {}, '2026-12-31T23:50').some(u => /tcgdex\.net\/c/.test(u)), 'by the clock of the device'); assert.ok(!run({}, { from: 'https://a.example/wall' }).includes('web/step.js'), 'someone who comes from another page of the site'); assert.ok(run({}, { from: 'https://a.example.org/' }).includes('web/step.js')); assert.deepEqual(run({}, { hash: '#p' }), []); assert.deepEqual(run({}, { search: '?tour' }), []); assert.deepEqual(run({}, { search: '?from=pin' }), first, 'from one of our posts'); assert.deepEqual(run({}, { search: '?from=pin&card=1-n' }), []); assert.ok(!run({}, {}, '2027-06-01T09:00').some(u => /tcgdex/.test(u)), 'no picture for a day it doesn’t know');
  for (const k of OWN) { const l = run({ [`binder-${k}`]: k === 'stepped' ? true : [1] }); assert.ok(!l.includes('web/step.js'), k); assert.equal(l.some(u => /fan/.test(u)), k !== 'pins', k); } assert.ok(run({ 'binder-have': [], 'binder-pins': [] }).includes('web/step.js'), 'an empty list is nothing');
});
test('a list or a mark counts as something of one’s own only when it isn’t empty', () => { for (const x of ['[]', 'null', 'false', '', null, undefined]) assert.ok(!filled(x), x); for (const x of ['[1]', 'true', '{"key":"p=a"}']) assert.ok(filled(x), x); });
test('the front page itself gets only the small part of it', () => { const all = [...read('../web/index.html').matchAll(/<script type="module" src="([^"]+)"/g)].flatMap(([, f]) => [f, ...scriptsOf(f)]); assert.deepEqual(all.filter(f => /web\/step/.test(f)).sort(), ['web/stepday.js', 'web/stepdoor.js']); });
test('the foil’s files are asked for all at once', () => { const list = [...read('../web/step.js').match(/const FOIL = \[(.*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m => `web/${m[1]}`), have = new Set(['web/step.js', ...scriptsOf('web/step.js')]); assert.deepEqual([...list].sort(), ['web/casefoil.js', ...scriptsOf('web/casefoil.js')].filter(f => !have.has(f)).sort()); });

test('the address of a step', () => {
  for (const s of [{ p: 'giratina', at: 0 }, { p: 'mr-mime', at: 1 }, { p: 'giratina', at: 2, c: '253155-h' }, { p: 'porygon2', at: 3, c: '106999-1h' }, { p: 'giratina', at: 0, c: '42345' }]) assert.deepEqual(fromHash(toHash(s)), s, toHash(s)); assert.equal(toHash({ p: 'giratina', at: 3 }), '#step=giratina/all');
  for (const h of ['', '#', '#step=', '#step=a b', '#cards=1', '#step=a/page/1/2', '#step=<b>']) assert.equal(fromHash(h), null, h); assert.deepEqual(fromHash('#step=eevee/nonsense'), { p: 'eevee', at: 0 });
});
test('the day is the one where somebody is, also when the clocks change', () => { const days = { from: '2027-03-12', of: ['a', 'b', 'c', 'd'] }; assert.equal(cardOf(days, new Date(2027, 2, 12, 0, 1)), 'a'); assert.equal(cardOf(days, new Date(2027, 2, 14, 23, 59)), 'c'); assert.equal(cardOf(days, new Date(2027, 2, 15, 0, 0)), 'd'); assert.equal(cardOf(days, new Date(2027, 2, 16)), 'a', 'no build for weeks: from the start again'); assert.equal(cardOf(days, new Date(2027, 2, 11)), 'd'); assert.equal(cardOf({ from: '2027-01-01', of: [] }), null); assert.equal(dayIn('2026-12-29', new Date(2027, 0, 1)), 3); });

// ── where everything is ──
const windows = [[1440, 900, true], [390, 664, false], [360, 740, false], [820, 1180, false], [844, 390, true], [320, 568, false]], put = ([w, h, wide], n, at, no) => { const room = wide ? [w * .4, 40, w * .89, h - 98] : [20, 58, w * .86, h * .6]; return { room, ...layout({ rooms: [room, room, room], hall: wide ? [w * .385, 62, w * .9, h - 96] : [8, 58, w - 54, h * .62], n, at, of: 1025, no }) }; };
test('the card, its page and its binder are whole on the screen, and each is smaller than the one before', () => {
  for (const s of windows) for (const [n, at] of [[1, 0], [9, 8], [38, 25], [160, 159], [360, 200]]) {
    const { room: [l, t, r, b], V, book } = put(s, n, at, 500), inside = (v, x, y, w, h) => { const q = [v.x + x * v.S, v.y + y * v.S]; assert.ok(q[0] > l - .5 && q[1] > t - .5 && q[0] + w * v.S < r + .5 && q[1] + h * v.S < b + .5, `${s} ${n}/${at}: ${q}`); };
    inside(V[0], ...book.card(at), PW, PH); inside(V[1], ...book.page(Math.floor(at / 9)), PAGEW, PAGEH); inside(V[2], 0, 0, book.w, book.h); for (let i = 1; i < 4; i++) assert.ok(V[i].S <= V[i - 1].S + 1e-9, `${s} ${n}: step ${i}`); assert.equal(book.many, Math.ceil(n / 9)); assert.ok(book.cols * book.rows >= book.many);
  }
});
test('the binder ends as its Pokémon on the wall', () => { for (const s of windows) for (const no of [0, 486, 1024]) { const { V: [, , , v], wall, book } = put(s, 160, 3, no), p = wall.places[no]; assert.ok(Math.abs(v.x + book.w / 2 * v.S - wall.x - p.x) < .01 && Math.abs(v.y + book.h / 2 * v.S - wall.y - p.y) < .01); assert.ok(book.w * v.S <= wall.w); assert.equal(whoAt(wall, wall.x + p.x + wall.w * .4, wall.y + p.y - wall.w * .4), no); } });
test('beside the wall is nobody', () => { const { wall } = put(windows[0], 9, 0, 0); assert.equal(whoAt(wall, wall.x - 9, wall.y + 40), -1); assert.equal(whoAt(wall, wall.x + 40, 5), -1); assert.equal(whoAt(wall, 1439, 899), -1); });
test('the camera rests at each step and never jumps', () => {
  const { V } = put(windows[1], 38, 25, 648); for (let i = 0; i < 4; i++) assert.deepEqual(view(V, i), V[i]); assert.deepEqual(view(V, 1.08), V[1]); assert.deepEqual(view(V, .93), V[1]); let was = V[0]; for (let z = .01; z <= 3; z += .01) { const v = view(V, z); assert.ok(v.S <= was.S + 1e-9 && was.S / v.S < 1.15, `at ${z.toFixed(2)}`); was = v; }
  const a = V[0], b = V[1], c = [(b.x * a.S - a.x * b.S) / (a.S - b.S), (b.y * a.S - a.y * b.S) / (a.S - b.S)]; for (const t of [.2, .5, .8]) { const v = between(a, b, t), at = m => (c[m] - [a.x, a.y][m]) / a.S; assert.ok(Math.abs(v.x + at(0) * v.S - c[0]) < .01 && Math.abs(v.y + at(1) * v.S - c[1]) < .01, 'one point stays where it is'); }
});
test('after scrolling it goes on to a step: a little counts, a trembling hand doesn’t', () => { for (const [from, z, to] of [[0, .05, 0], [0, .12, 1], [0, .8, 1], [1, .95, 1], [1, .8, 0], [1, 1.12, 2], [2, 2.02, 2], [0, 2.4, 3], [3, 1.6, 1], [3, 2.95, 3], [3, 3, 3], [0, 0, 0]]) assert.equal(settled(from, z), to, `${from} → ${z}`); for (const [from, z, way, to] of [[0, .4, -1, 0], [0, .52, 1, 1], [3, 2.6, 1, 3], [3, 2.6, -1, 2], [0, 1.2, 1, 2]]) assert.equal(settled(from, z, way), to, 'where the last movement went'); for (const [from, z, to] of [[0, 53 / 1469, 1], [1, 1 - 53 / 1469, 0], [0, 30 / 1469, 0]]) assert.equal(settled(from, z, undefined, 40 / 1469), to, 'in a high window one notch is a small part of a step'); });
test('as many pages as a binder needs, in a shape that uses the room', () => { for (const [n, w, h] of [[160, 800, 700], [160, 330, 440], [10, 800, 700]]) { const p = pagesOf(n, w, h), k = Math.min(w / p.w, h / p.h); for (let c = 1; c <= p.many; c++) { const rows = Math.ceil(p.many / c); assert.ok(k >= Math.min(w / (c * PAGEW + (c - 1) * 15), h / (rows * PAGEH + (rows - 1) * 15)) - 1e-9); } } });
test('a year of prices: thirteen points, and nothing when there’s too little', () => {
  const days = (n, by = 7) => Array.from({ length: n }, (_, i) => ({ day: new Date(Date.parse('2026-12-28') - (n - 1 - i) * by * 864e5).toISOString().slice(0, 10), v: 100 + i })); const y = yearOf(days(60)); assert.equal(y.line.length, 13); assert.equal(y.line.at(-1), 159); assert.equal(y.was, 107); assert.equal(yearOf(days(20)).was, undefined, 'less than a year: no price from a year ago'); assert.equal(yearOf(days(3)), null); assert.equal(yearOf([]), null); assert.equal(yearOf(undefined), null); assert.equal(yearOf([{ day: '2026-01-01', v: null }]), null);
});
