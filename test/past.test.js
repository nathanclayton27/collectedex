// Prices over time: how they're kept, how the past is fetched once, and what the pages work out from them. No test asks a real site for anything.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, beforeEach, test } from 'node:test';
import { gunzipSync, gzipSync } from 'node:zlib';
import { gather, readDay, soFar, wrong, yearly } from '../build/backfill.js';
import { learned } from '../build/keep.js';
import { forgetSites, pace } from '../build/net.js';
import { addToday, byDay, dayOf, join, loadPast, nothing, pastFiles, read, tableOf, weekOf, write, steady } from '../build/past.js';
import { cents, changed, cut, datesFor, figures, footOf, lineOf, rowsOf, scaleOf, spansFor, valuesOf, worthOf } from '../web/past.js';
import { sample } from './past.sample.js';

const folders = [], folder = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'past-test-')); folders.push(d); return d; }, quiet = () => {}, table = (days, of) => ({ days, of: new Map(Object.entries(of)) });
const put = (root, file, data) => { fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true }); fs.writeFileSync(path.join(root, file), data); };
after(() => { for (const d of folders) fs.rmSync(d, { recursive: true, force: true }); }); // the made-up archives are large
pace.times = 0; beforeEach(() => { forgetSites(); globalThis.fetch = async () => new Response('', { status: 404 }); });

test('weeks count from the first day of the archive, a Thursday', () => {
  assert.equal(new Date(dayOf(0)).getUTCDay(), 4); assert.equal(weekOf('2024-02-08'), 0); assert.equal(weekOf('2024-02-14T23:00:00Z'), 0); assert.equal(weekOf('2024-02-15'), 1); assert.equal(dayOf(150), '2026-12-24');
});

test('prices are kept the way the site shows them, and only market prices', () => {
  assert.deepEqual([cents(0.07), cents(12.345), cents(817.16), cents(999.99), cents(1048.2)], [7, 1235, 81716, 99999, 104800]);
  const { days, of } = tableOf('2026-12-24T20:05:00Z', [[5, 'Holofoil', 1, 2, 3], [5, 'Reverse Holofoil', 1, 2, null], [6, 'Normal', 100, 200, 1.5], [7, 'Some New Foil', 1, 2, 4]]);
  assert.deepEqual(days, ['2026-12-24']); assert.deepEqual([...of], [['5-h', [300]], ['7-somenewfoil', [400]]], 'no price and an absurd one are left out');
});

test('the lowest price always has room for its word under the line', () => {
  for (const bottom of [124, 158, 264]) for (const [low, high] of [[10, 5200], [99, 410], [310, 345], [24100, 35200], [3, 98], [50000, 1200000]]) {
    const s = scaleOf(low, high), foot = footOf((s.max - low) / (s.max - s.min), 20, bottom), y = 20 + (s.max - low) / (s.max - s.min) * (foot - 20);
    assert.ok(y <= bottom - 22 + 1e-9 && foot <= bottom && foot >= bottom - 22 - 1e-9, JSON.stringify({ low, high, bottom, y, foot }));
  }
});

test('a table comes back the way it was written, gaps too', () => {
  const t = table(['2024-02-08', '2024-02-15', '2024-02-22', '2024-03-07'], { '42346-h': [7328, 7328, null, 7301], '99-n': [null, null, 5, 4], '100-1h': [9999, 10000, 10000, null] }), text = write(t);
  assert.match(text, /^42346-h 7328,,x,-27$/m); assert.match(text, /^99-n x,x,5,-1$/m);
  const back = read(text); assert.deepEqual(back.days, t.days); assert.deepEqual([...back.of].sort(), [...t.of].sort());
  for (const bad of ['', 'nonsense', '2024-02-15,2024-02-08\n1-n 5,1\n', '2024-02-08\n1-n 5,1\n', '2024-02-08\n1-n -5\n', '2024-02-08\n1-n five\n']) assert.throws(() => read(bad), undefined, bad);
});

test('tables are put together by week, and of two with the same week the first one counts', () => {
  const t = join([table(['2024-02-08', '2024-02-22'], { a: [1, 3] }), table(['2024-02-16', '2024-02-23'], { a: [2, 9], b: [5, 9] })]);
  assert.deepEqual(t.days, ['2024-02-08', '2024-02-16', '2024-02-22']); assert.deepEqual([...t.of], [['a', [1, 2, 3]], ['b', [null, 5, null]]]);
  assert.deepEqual(join([]), nothing());
});

test('without any history the site has files for every set and nothing breaks', async () => {
  const past = await loadPast({ root: folder(), dir: folder(), online: 'https://site.test/', log: quiet }); assert.deepEqual(past, { all: nothing(), weeks: nothing(), days: nothing(), notes: [] });
  const files = pastFiles({ pockets: [{ id: '5-h', gid: 7, price: 3 }, { id: '6-n', gid: 8, price: 1 }], past });
  assert.deepEqual(files['data/past/all-0.json'], { days: [], of: '' }); assert.deepEqual(files['data/past/7.json'], { days: [], of: '' }); assert.deepEqual(files['data/past/8.json'], { days: [], of: '' }); assert.deepEqual(files['data/past/all-1.json'], { days: [], of: '', from: null });
});

test('the daily builds collect one day a week, and the month’s go into a file of their own', async () => {
  const root = folder(), dir = path.join(root, 'cache'), day = async (at, price, old) => addToday({ past: await loadPast({ root, dir, log: quiet }), dir, cache: { updated: `${at}T20:05:00.000Z`, groups: { '3/7': { asOf: `${at}T20:05:00.000Z`, rows: [[5, 'Holofoil', 1, 2, price]] }, '3/8': { asOf: `${old ?? at}T20:05:00.000Z`, rows: [[6, 'Normal', 1, 2, 9]] } } } });
  await day('2027-01-07', 3); await day('2027-01-08', 4); let past = await day('2027-01-15', 5, '2027-01-02');
  assert.deepEqual(past.all.days, ['2027-01-07', '2027-01-15'], 'Thursday failed: the next day stands in for it'); assert.deepEqual(past.all.of.get('5-h'), [300, 500]); assert.deepEqual(past.all.of.get('6-n'), [900, null], 'a group that hasn’t answered for a week has no price'); assert.deepEqual(past.days.days, ['2027-01-07', '2027-01-08', '2027-01-15'], 'and every day of the last month is kept'); assert.deepEqual(past.days.of.get('5-h'), [300, 400, 500]);
  // the first build of a month
  put(root, 'dist/data/shelves.json', JSON.stringify({ asOf: '2027-02-01T20:05:00.000Z', sets: [] })); put(root, 'site/species.json', '[]');
  const { files, said } = learned({ root, dir, dist: path.join(root, 'dist'), now: new Date('2027-02-01T21:30:00Z') }), name = 'site/prices/2027-02.txt.gz';
  assert.match(said, /card prices of 2 weeks$/); assert.deepEqual(read(files[name]).days, ['2027-01-07', '2027-01-15']);
  put(root, name, gzipSync(files[name])); past = await day('2027-02-04', 6);
  assert.deepEqual(past.all.days, ['2027-01-07', '2027-01-15', '2027-02-04']); assert.deepEqual(past.weeks.days, ['2027-02-04'], 'what’s in the project isn’t kept twice'); assert.deepEqual(past.days.days, ['2027-01-07', '2027-01-08', '2027-01-15', '2027-02-04'], '31 days: Jan 5 would be too old'); assert.deepEqual(read(fs.readFileSync(path.join(dir, 'weeks.txt'), 'utf8')).days, ['2027-02-04']);
  // the years of the past come later: they fit in before, and a week that’s in both isn’t there twice
  put(root, 'site/prices/2026.txt.gz', gzipSync(write(table(['2026-12-24', '2026-12-31'], { '5-h': [100, 200] })))); put(root, 'site/prices/2027.txt.gz', gzipSync(write(table(['2027-01-07'], { '5-h': [301] }))));
  past = await loadPast({ root, dir, log: quiet }); assert.deepEqual(past.all.of.get('5-h'), [100, 200, 300, 500, 600]);
});

test('a lost cache gets its weeks back from the site, and a broken file is reported but breaks nothing', async () => {
  const root = folder(), dir = folder(), asked = []; put(root, 'site/prices/2026.txt.gz', gzipSync(write(table(['2026-12-24'], { '5-h': [100] })))); put(root, 'site/prices/2025.txt.gz', 'not gzip');
  globalThis.fetch = async url => { asked.push(url); return new Response(write(table(['2026-12-24', '2027-01-07'], { '5-h': [999, 300] }))); };
  const past = await loadPast({ root, dir, online: 'https://site.test/', log: quiet });
  assert.deepEqual(asked, ['https://site.test/api/weeks.txt', 'https://site.test/api/days.txt']); assert.deepEqual(past.days.days, ['2026-12-24', '2027-01-07']); assert.deepEqual(past.all.of.get('5-h'), [100, 300]); assert.deepEqual(past.weeks.days, ['2027-01-07']); assert.match(past.notes[0], /^site\/prices\/2025\.txt\.gz can’t be read/); assert.equal(past.notes.length, 1);
  globalThis.fetch = async () => { throw new TypeError('fetch failed'); }; assert.deepEqual((await loadPast({ root, dir, online: 'https://site.test/', log: quiet })).weeks, nothing());
});

test('the pages’ files: a gap stays a gap for a card, and is bridged only for a collection', () => {
  const days = Array.from({ length: 60 }, (_, i) => dayOf(i)), at = v => days.map((_, i) => v(i)), past = { days, of: new Map([['5-h', at(i => i === 58 ? null : 100 + i)], ['6-n', at(i => i < 57 ? null : 7)], ['9-n', at(() => 50)]]) };
  const files = pastFiles({ pockets: [{ id: '5-h', gid: 7 }, { id: '6-n', gid: 8 }, { id: '9-n', gid: 8, saved: 'pinned' }, { id: '5-h', gid: 7 }], past: { all: past } });
  assert.deepEqual(files['data/past/8.json'], { days: days.slice(57), of: '6-n 7,,' }, 'from its first price on, and without the card whose price isn’t TCGplayer’s');
  assert.deepEqual(rowsOf(files['data/past/7.json'], new Set(['5-h'])).get('5-h').slice(-3), [157, null, 159]);
  const all = [1, 2, 3].map(i => files[`data/past/all-${i}.json`]); assert.deepEqual(all.map(f => f.days.length), [27, 27, 2]); assert.equal(all[0].from, '2024-02-08'); assert.deepEqual(all[2].days, [days[0], days[4]], 'every fourth week, counted from the start, so they stay the same');
  assert.deepEqual(rowsOf(all[0], new Set(['5-h', '6-n', 'x'])).get('5-h').slice(-3), [157, 157, 159]); assert.ok(!all[1].of.includes('6-n'));
});

test('a card’s line ends with today’s price, and a gap is no number', () => {
  const days = ['2026-12-03', '2026-12-10', '2026-12-17', '2026-12-24'], line = lineOf({ days, values: [null, 500, null, 450], today: '2026-12-27', price: 4.4 });
  assert.deepEqual(line.map(p => p.v), [500, null, 450, 440]); assert.equal(line.at(-1).day, '2026-12-27');
  assert.deepEqual(lineOf({ days, values: [500, 500, 500, 450], today: '2026-12-24', price: 4.4 }).map(p => p.v), [500, 500, 500, 440], 'the same day only once');
  assert.deepEqual(lineOf({ days, values: [500, 480, null, null], today: '2026-12-27', price: null }).map(p => p.v), [500, 480], 'no price today: it ends where the last one was'); assert.deepEqual(lineOf({ days: [], values: undefined, today: '2026-12-27', price: null }), []);
  const f = figures(line); assert.deepEqual([f.first.v, f.last.v, f.high.v, f.low.v, f.change], [500, 440, 500, 440, -60]); assert.equal(changed(f, '2026-12-27'), 'Down $0.60 (12%) since Dec 10');
  assert.equal(changed(figures([{ day: '2025-12-25', v: 100_000 }, { day: '2026-12-27', v: 104_100 }]), '2026-12-27'), 'Up $41 (4.1%) since Dec 25, 2025'); assert.equal(changed(figures([{ day: '2026-11-26', v: 10 }, { day: '2026-12-27', v: 10 }]), '2026-12-27'), 'The same as on Nov 26');
});

test('a week, a month, half a year and a year start at the closest day there is, and each is offered once it’s there', () => {
  const line = Array.from({ length: 151 }, (_, i) => ({ day: dayOf(i), v: i === 146 ? null : 100 + i })).concat({ day: '2026-12-27', v: 300 }), from = n => cut(line, n)[0].day;
  assert.deepEqual([from(30), from(182), from(365), from(Infinity)], ['2026-12-03', '2026-06-25', '2025-12-25', '2024-02-08'], 'Nov 26 has no price, so the month starts a week later');
  assert.deepEqual([3, 7, 16, 30, 38, 60, 91, 200, 380, 1000].map(n => spansFor(n).map(s => s[1]).join(' ')), ['All', '1W', '1W', '1W 1M', '1W 1M', '1W 1M All', '1W 1M 3M', '1W 1M 3M 6M All', '1W 1M 3M 6M 1Y All', '1W 1M 3M 6M 1Y All'], 'one by one, as the days come together');
  assert.deepEqual([17.5, 18].map(n => spansFor(n).map(s => s[1]).join(' ')), ['1W All', '1W All']);
});

test('a scale has round numbers around the line, and starts at zero once it’s near', () => {
  for (const [low, high] of [[24100, 35200], [5, 7], [10, 10], [1, 2], [104800, 104800], [3, 98], [1500000, 1690000], [9900, 10400], [45e6, 51e6]]) {
    const s = scaleOf(low, high); assert.ok(s.min < low && s.max > high && s.ticks.length > 1 && s.ticks.length < 7 && s.ticks.every(t => Number.isInteger(t) && t <= s.max), JSON.stringify([low, high, s]));
  }
  assert.equal(scaleOf(3, 98).min, 0); assert.equal(scaleOf(24100, 35200).min, 20000);
  assert.deepEqual(datesFor(['2026-06-25', '2026-12-27'], d => weekOf(d) * 20, 58).map(x => x[1]), ['Aug', 'Sep', 'Oct', 'Nov', 'Dec']); assert.deepEqual(datesFor(['2025-10-02', '2026-12-27'], d => weekOf(d) * 8, 58).map(x => x[1]), ['Nov', '2026', 'Mar', 'May', 'Jul', 'Sep', 'Nov']);
  assert.deepEqual(datesFor(['2026-06-25', '2026-12-27'], d => weekOf(d) * 20, 58, 106).map(x => x[1]), ['Aug', 'Sep', 'Oct', 'Nov'], 'a longer last date needs more room');
  assert.deepEqual(datesFor(['2026-11-26', '2026-12-03', '2026-12-10', '2026-12-17', '2026-12-24', '2026-12-27'], d => Date.parse(d) / 864e5 * 12, 58).map(x => x[1]), ['Nov 26', 'Dec 3', 'Dec 10', 'Dec 17'], 'a month: the days that have a price');
});

test('a collection’s line: today’s cards, and only those that had a price on the first day', () => {
  const days = Array.from({ length: 30 }, (_, i) => dayOf(121 + i)), row = f => days.map((_, i) => f(i)), today = '2026-12-27';
  const past = { days, of: new Map([['1-n', row(() => 100)], ['2-n', row(i => i === 10 ? null : 200 + i)], ['3-n', row(i => i < 20 ? null : 5000)]]) }, files = Object.values(pastFiles({ pockets: ['1-n', '2-n', '3-n'].map(id => ({ id, gid: 7 })), past: { all: past } })).slice(0, 1);
  const list = [{ id: '1-n', price: 1.1 }, { id: '2-n', price: 3 }, { id: '3-n', price: 50 }, { id: '4-n', price: 2 }, { id: '1-r', price: 0 }], half = worthOf({ list, files, days: 182, today });
  assert.equal(half.counted, 2); assert.equal(half.of, 5); assert.equal(half.points.at(-1).v, 410); assert.equal(half.points[0].day, '2026-06-25'); assert.equal(half.points.find(p => p.day === days[10]).v, 309, 'no price that week: the one before it'); assert.ok(half.points.every(p => p.v < 1000), 'the card that came out later is no rise');
  assert.equal(worthOf({ list, files, days: 30, today }).counted, 3); assert.deepEqual(worthOf({ list: [{ id: '4-n', price: 2 }], files, days: 30, today }).points, []);
});

test('the sets’ own files and the ones with every card give the same line, and 5,000 cards take no time', () => {
  const prices = Array.from({ length: 5000 }, (_, i) => [`${1000 + i}-${i % 3 ? 'n' : 'h'}`, 0.05 * 1.0025 ** i, i % 9 ? '2019-01-01' : '2026-03-01']), points = sample(prices, { to: '2026-12-24', missing: ['2026-09-10'] }), today = '2026-12-27';
  const past = join(points.map(p => ({ days: [p.day], of: new Map([...p.of].map(([id, v]) => [id, [v]])) }))), files = pastFiles({ pockets: prices.map(([id], i) => ({ id, gid: i % 200 })), past: { all: past } }), list = prices.map(([id, price]) => ({ id, price: Math.round(price * 100) / 100 }));
  const own = Object.entries(files).filter(([f]) => !/all-/.test(f)).map(x => x[1]), t = performance.now(), big = worthOf({ list, files: [files['data/past/all-1.json']], days: 182, today }), ms = performance.now() - t, small = worthOf({ list, files: own, days: 182, today });
  assert.deepEqual(big, small); assert.ok(big.counted > 4900 && big.points.length === 27, `${big.counted} cards, ${big.points.length} points`); assert.ok(ms < 3000, `${ms} ms`);
  const year = [files['data/past/all-1.json'], files['data/past/all-2.json']]; assert.deepEqual(worthOf({ list, files: year, days: 365, today }), worthOf({ list, files: own, days: 365, today }));
});

// ---------- The archive ----------

const archive = (day, n, more = []) => { const dir = folder(); for (const [gid, results] of [[604, Array.from({ length: n }, (_, i) => ({ productId: i + 1, lowPrice: 1, midPrice: 2, highPrice: 900, marketPrice: 1 + i % 50, directLowPrice: null, subTypeName: 'Normal' })).concat(more)], [99999, []]]) put(dir, `${day}/3/${gid}/prices`, JSON.stringify({ success: true, errors: [], results })); put(dir, `${day}/1/3/prices`, '{"results":[{"productId":9999999,"marketPrice":5,"lowPrice":1,"subTypeName":"Normal"}]}'); return dir; };

test('an unpacked archive: only Pokémon, only market prices', () => {
  const t = readDay(archive('2024-02-08', 3, [{ productId: 50, lowPrice: 5, midPrice: 6, highPrice: 7, marketPrice: null, directLowPrice: null, subTypeName: 'Holofoil' }]), '2024-02-08'); assert.deepEqual([...t.of], [['1-n', [100]], ['2-n', [200]], ['3-n', [300]]]);
  assert.throws(() => readDay(archive('2024-02-08', 1, [{ productId: 'x' }]), '2024-02-08'), /not the format/); assert.equal(readDay(folder(), '2024-02-08').of.size, 0);
});

test('the past is fetched once: one archive a week, never one twice, on from where it stopped', async () => {
  const root = folder(), asked = [], N = 16_000, get = async day => { asked.push(day); return day === '2024-02-22' ? null : Buffer.from(day); };
  const unpack = (to, file, day) => { if (day === '2024-03-07') throw new Error('broken'); fs.cpSync(archive(day, day === '2024-02-29' ? 15_500 / 2 : N), to, { recursive: true }); }, run = most => gather({ root, today: '2024-03-20', most, get, unpack, pause: 0, log: quiet, near: 2, month: 8 });
  const first = await run(3); assert.deepEqual([first.done, asked.join()], [false, '2024-03-19,2024-03-18,2024-03-14'], 'the last days, then a day a week, back from the newest'); assert.deepEqual([first.points, first.days].map(l => l.map(p => p.days[0]).join()), ['2024-03-14', '2024-03-18,2024-03-19']);
  await assert.rejects(run(9), /archive of 2024-03-07 can’t be read/); const before = asked.length; assert.deepEqual((await run(5)).points.map(p => p.days[0]), ['2024-02-23', '2024-03-01', '2024-03-08', '2024-03-14'], 'Feb 22 had none, so Feb 23'); const end = await run(9);
  assert.equal(asked.slice(before).includes('2024-03-07'), false, 'it’s still here, and left out the second time');
  assert.equal(end.done, true); assert.deepEqual(end.points.map(p => p.days[0]), ['2024-02-08', '2024-02-15', '2024-02-23', '2024-03-01', '2024-03-08', '2024-03-14'], 'half an archive isn’t taken'); assert.deepEqual(end.days.map(p => p.days[0]), ['2024-03-12', '2024-03-13', '2024-03-14', '2024-03-15', '2024-03-16', '2024-03-17', '2024-03-18', '2024-03-19']); assert.equal(new Set(asked).size, asked.length);
  const n = asked.length; assert.equal((await run(0)).done, true); assert.equal(asked.length, n, 'everything is there, so nothing is asked for');
  const files = yearly(end.points); assert.deepEqual(Object.keys(files), ['site/prices/2024.txt.gz']); assert.equal(read(gunzipSync(files['site/prices/2024.txt.gz']).toString()).of.get('7-n').join(), '700,700,700,700,700,700');
});

test('turned away for being too fast, it waits for the next run, and speaks up when that doesn’t help', async () => {
  const root = folder(), asked = [], unpack = (to, f, day) => fs.cpSync(archive(day, 16_000), to, { recursive: true }); let room = 2;
  const get = async day => { asked.push(day); if (!room--) { room = 0; throw Object.assign(new Error(`${day}: HTTP 429`), { slow: true }); } return Buffer.from(day); }, run = () => gather({ root, today: '2024-03-20', get, unpack, pause: 0, log: quiet, near: 0, month: 0 });
  const one = await run(); assert.deepEqual([one.done, one.points.length, asked.length], [false, 2, 3], 'one “too many” ends the run, without a failure'); await run(); assert.equal(asked.length, 4, 'one question, no more'); await assert.rejects(run(), /HTTP 429/, 'the third time in a row somebody should look');
  room = 1; assert.equal((await run()).points.length, 3, 'it goes on where it was'); assert.equal((await run()).done, false, 'and is patient again'); room = 99; assert.equal((await run()).done, true); const got = asked.filter((d, i) => asked.indexOf(d) === i); assert.equal(got.length, 6);
  await assert.rejects(gather({ root: folder(), today: '2024-03-20', near: 0, get: async day => { throw new Error(`${day}: HTTP 403`); }, unpack, pause: 0, log: quiet }), /HTTP 403/, '“not you” is another matter');
});

test('the backfill gives up early when nothing fits, and believes what two days agree on', async () => {
  const asked = [], day = n => ({ days: ['x'], of: new Map(Array.from({ length: n }, (_, i) => [`${i}-n`, [100]])) });
  await assert.rejects(gather({ root: folder(), today: '2026-01-01', near: 0, get: async d => { asked.push(d); return null; }, pause: 0, log: quiet }), /three weeks in a row/); assert.equal(asked.length, 9);
  assert.equal(wrong(day(20_000), null), null); assert.match(wrong(day(900), null), /only 900/); assert.match(wrong(day(15_500), day(20_000)), /20000 on the day next to it/); const dear = day(20_000); for (const v of dear.of.values()) v[0] = 900; assert.match(wrong(dear, day(20_000)), /far from/);
  const root = folder(), end = await gather({ root, today: '2024-02-24', near: 0, month: 0, get: async d => Buffer.from(d), pause: 0, log: quiet, unpack: (to, f, d) => fs.cpSync(archive(d, d > '2024-02-20' ? 25_000 : 16_000), to, { recursive: true }) }); assert.deepEqual(end.points.map(p => p.days[0]), ['2024-02-08', '2024-02-16', '2024-02-22'], 'Feb 15 has far less than Feb 22, and so has Feb 16'); assert.deepEqual(end.gaps, []);
});

test('while the past is still being fetched, the site shows what’s there: first a week, then more', async () => {
  const root = folder(), dir = path.join(root, 'cache'), one = (day, v) => table([day], { '5-h': [v] }), today = '2026-12-28', put2 = o => { for (const [f, data] of Object.entries(soFar(o))) put(dir, `backfill/${f}`, data); };
  const line = async () => { const past = addToday({ past: await loadPast({ root, dir, log: quiet }), dir, cache: { updated: '2026-12-28T20:05:00.000Z', groups: { a: { asOf: '2026-12-28T20:05:00.000Z', rows: [[5, 'Holofoil', 1, 2, 9]] } } } }), files = pastFiles({ pockets: [{ id: '5-h', gid: 7 }], past }), f = files['data/past/7.json'], points = lineOf({ days: f.days, values: rowsOf(f, new Set(['5-h'])).get('5-h'), today, price: 9 }); return { past, files, points, offered: spansFor((Date.parse(today) - Date.parse(points[0].day)) / 864e5).map(s => s[1]).join(' ') }; };
  assert.equal((await line()).points.length, 1); const days = [20, 21, 22, 23, 24, 25, 26, 27].map(d => one(`2026-12-${d}`, 100 + d));
  put2({ points: [], days }); let now = await line(); assert.deepEqual([now.offered, now.points.length, now.points[1].v], ['1W', 9, 121]);
  put2({ points: ['2026-11-26', '2026-12-03', '2026-12-10', '2026-12-17', '2026-12-24'].map((d, i) => one(d, 200 + i)), days }); now = await line(); assert.equal(now.offered, '1W 1M'); assert.deepEqual(now.points.map(p => p.v), [200, 201, 202, 203, 120, 121, 122, 123, 124, 125, 126, 127, 900], 'one day a week, then every day');
  assert.deepEqual(now.files['data/past/all-0.json'].days.slice(0, 5), ['2026-11-26', '2026-12-03', '2026-12-10', '2026-12-17', '2026-12-20']); assert.deepEqual(now.files['data/past/all-1.json'].days, ['2026-11-26', '2026-12-03', '2026-12-10', '2026-12-17', '2026-12-24'], 'half a year is one day a week');
  // Everything is in the project: nothing twice, and the single days stay.
  put(root, 'site/prices/2026.txt.gz', gzipSync(write(join([one('2026-12-17', 203), one('2026-12-24', 204)])))); fs.rmSync(path.join(dir, 'backfill'), { recursive: true }); now = await line(); assert.deepEqual(now.past.days.days.length, 9); assert.deepEqual(now.past.weeks.days, []); assert.equal(now.offered, '1W');
  assert.deepEqual(join([one('2026-12-24', 1), one('2026-12-25', 2)], byDay).days, ['2026-12-24', '2026-12-25']);
});

test('the files in the project can be read', () => {
  const dir = path.join(import.meta.dirname, '../site/prices');
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) { assert.match(f, /^\d{4}(-\d\d)?\.txt\.gz$/); const { days, of } = read(gunzipSync(fs.readFileSync(path.join(dir, f))).toString()); assert.ok(days.length && of.size > 10_000, `${f}: ${days.length} weeks, ${of.size} printings`); assert.equal(new Set(days.map(weekOf)).size, days.length, `${f}: a week twice`); }
});

test('a row of changes', () => { assert.deepEqual(valuesOf('7328,-12,,x,5'), [7328, 7316, 7316, null, 7321]); assert.deepEqual(valuesOf('x'), [null]); });

test('a slip of a week or two counts as no price, a real rise or fall doesn’t', () => {
  const weeks = n => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2026, 6, 2 + 7 * i)).toISOString().slice(0, 10)), s = v => steady(weeks(v.length), v);
  assert.deepEqual(s([125300, 125300, 1289, 125300]), [125300, 125300, null, 125300]);
  assert.deepEqual(s([59534, 4800, 4900, 59534, 60000]), [59534, null, null, 59534, 60000]);
  assert.deepEqual(s([949, 7360, 949]), [949, null, 949]);
  assert.deepEqual(s([125300, null, 1289, null, 125300]), [125300, null, null, null, 125300]);
  for (const real of [[125300, 1289, 1289, 1289, 125300], [70100, 385000, 212000, 385000], [125300, 1289], [1289, 125300, 125300], [100, 900, 5000, 5100], [12, 99, 12], [125300, 30000, 125300], [5000, 500, 9000]]) { const got = s(real); assert.deepEqual(got, real); assert.equal(got, real); }
  const days = Array.from({ length: 12 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`), v = days.map((_, i) => i > 2 && i < 9 ? 1289 : 125300); // six days running, from the daily prices
  assert.deepEqual(steady(days, v), v.map(x => x === 1289 ? null : x)); assert.equal(v[4], 1289);
});
