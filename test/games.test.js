// The games: what's saved of them, days and their dates, the pages, and "Not a cent over" with its prices.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import test from 'node:test';
import { pages } from '../build/build.js'; import { addresses, gameFiles, games } from '../build/games.js'; import { amount, best, CARDS, fair, MOST, settle, settled, sum, text, WAYS, weeksIn } from '../build/games-cent.js'; import { weekOf } from '../build/past.js';
import { GAMES } from '../web/games/list.js'; import { left } from '../web/games/results.js'; import { dateOf, dayAt, dayOf, gamesIn, mergeGames, OLD, placeOf, read, record, withRead, withResult, withState } from '../web/games/record.js';
const root = path.join(import.meta.dirname, '..'), file = f => fs.readFileSync(path.join(root, f), 'utf8'), DAY = 864e5, FIRST = Date.UTC(2026, 10, 24);

test('a day is the player’s own, and never below the first', () => {
  assert.equal(dayAt(FIRST, 0), 0); assert.equal(dayAt(FIRST - 1, 0), 0); assert.equal(dayAt(FIRST + DAY - 1, 0), 0); assert.equal(dayAt(FIRST + DAY, 0), 1);
  assert.equal(dayAt(FIRST + DAY, 480), 0, 'in Los Angeles it’s still the evening before'); assert.equal(dayAt(FIRST + 11 * 36e5, -780), 1, 'in Auckland the next day has begun'); assert.equal(dateOf(0).toISOString().slice(0, 10), '2026-11-24'); assert.equal(dayAt(Date.UTC(2026, 11, 29), 0), 35, 'five weeks of earlier rounds on the day the games came'); assert.equal(dateOf(0).getUTCDay(), 2, 'a Tuesday');
});
test('the rounds from before the first day: numbers of their own, kept and merged like any other, and not told to the database', () => {
  assert.equal(dayOf(-1), OLD + 1); assert.equal(dayOf(0), 0); for (const p of [-30, -1, 0, 1, 37]) assert.equal(placeOf(dayOf(p)), p); assert.equal(dateOf(dayOf(-1)).toISOString().slice(0, 10), '2026-11-23'); assert.equal(dateOf(dayOf(-30)).toISOString().slice(0, 10), '2026-10-25');
  const all = withResult(read(''), 'lights-off', dayOf(-12), { points: 4, tries: 2, won: true }, 38), back = read(JSON.stringify(all)); assert.deepEqual(back['lights-off'].r, { 10012: [4, 2, 2] }); assert.equal(record(back['lights-off'], 38).row, 0); assert.equal(record(back['lights-off'], 38).played, 1);
  assert.deepEqual(mergeGames(null, all, withResult(read(''), 'lights-off', 3, { points: 5, tries: 1, won: true }, 38))['lights-off'].r, { 3: [5, 1, 2], 10012: [4, 2, 2] }); withResult(all, 'lights-off', 3, { points: 5, tries: 1, won: true }, 38); assert.deepEqual(left(all, { person: true, count: true }).map(x => x.day), [3]);
  for (const g of GAMES) if (g.before) { const n = g.ends; assert.ok(n <= JSON.parse(file(`site/games/${g.file}.json`)).days.length, 'they’re all there'); assert.ok(g.before < n - 200, 'not the ones that come soon'); assert.ok(Date.now() < Date.UTC(2026, 10, 24) + (n - g.before - 30) * DAY, `${g.name}: its earlier rounds come again in a month, put new ones behind them`); }
});
test('two devices’ games come together', async () => {
  const of = (r, k, h) => ({ first: 20781, 'lights-off': { r, k, ...(h && { h: 1 }) } }), won = [5, 2, 3], lost = [0, 5, 1];
  assert.deepEqual(gamesIn(null), {}); assert.deepEqual(gamesIn('{"first":20781}'), {}); assert.deepEqual(mergeGames(undefined, undefined, undefined), {}); assert.deepEqual(mergeGames(null, {}, of({ 1: won }, {})), of({ 1: won }, {}));
  assert.deepEqual(mergeGames(null, of({ 1: won }, { 3: { t: [1] } }), of({ 2: lost }, { 4: { t: [2] } }, true)), of({ 1: won, 2: lost }, { 3: { t: [1] }, 4: { t: [2] } }, true), 'different days: all of them');
  assert.deepEqual(mergeGames(null, of({ 1: won }, {}), of({ 1: lost }, {})), of({ 1: lost }, {}), 'the result the account has counts');
  const was = of({}, { 3: { t: [1] } }), on = of({}, { 3: { t: [1, 2] } }), other = of({}, { 3: { t: [9] } });
  assert.deepEqual(mergeGames(was, on, was), on, 'went on here'); assert.deepEqual(mergeGames(was, was, on), on, 'went on there'); assert.deepEqual(mergeGames(was, on, other), on, 'on both: the one that went further'); assert.deepEqual(mergeGames(was, other, on), on);
  assert.deepEqual(mergeGames(null, of({ 3: won }, { 3: { t: [7] } }), on), of({ 3: won }, { 3: { t: [7] } }), 'the finished one before one that isn’t'); assert.deepEqual(mergeGames(null, on, of({ 3: won }, { 3: { t: [7] } })), of({ 3: won }, { 3: { t: [7] } }));
  assert.deepEqual(mergeGames(of({ 1: won }, {}), of({ 1: won }, {}), {}), of({}, {}), 'taken out of the account, untouched here'); 
  const many = from => of({}, Object.fromEntries(Array.from({ length: 30 }, (_, i) => [from + i, { t: [i] }]))), all = mergeGames(null, many(0), many(30)); assert.deepEqual(Object.keys(all['lights-off'].k).map(Number), Array.from({ length: 40 }, (_, i) => i + 20), 'the last 40'); assert.deepEqual(mergeGames(many(30), all, all), all);
  const { differs, merge } = await import('../web/sync.js'), none = { cards: [], wishes: [], pins: [], settings: {}, own: [], copies: {}, since: {} }, m = merge(null, { ...none, games: on }, { ...none, games: {} }); assert.deepEqual(m.games, on); assert.deepEqual(differs(m, none), ['games']); assert.deepEqual(differs(m, none, ['since', 'games']), []); assert.deepEqual(differs(none, { ...none, games: {} }), []);
});
test('what’s saved survives everything that isn’t', () => {
  for (const t of [null, '', 'null', '[]', '7', '{', '{"a":1}', '{"not-a-cent-over":[]}', '{"<b>":{"r":{}}}']) assert.deepEqual(Object.entries(read(t)).filter(([k]) => k !== 'first').flatMap(([, g]) => [...Object.keys(g.r), ...Object.keys(g.k)]), [], t);
  assert.deepEqual(read('{"first":20781,"lights-off":{"r":{"0":[5,2,3],"1":[5,2],"x":[1,1,1],"2":["5",2,1],"3":[1,1,9]},"k":{"4":{"a":1},"5":"no","6":[1]},"h":1,"z":4}}'), { first: 20781, 'lights-off': { r: { 0: [5, 2, 3] }, k: { 4: { a: 1 }, 6: [1] }, h: 1 } });
});
test('what was saved on the first evening, when that was day 0, is on the same day afterwards', () => {
  assert.deepEqual(read('{"not-a-cent-over":{"r":{"0":[97,1,3]},"k":{"0":{"a":1}},"h":1}}'), { first: 20781, 'not-a-cent-over': { r: { 35: [97, 1, 3] }, k: { 35: { a: 1 } }, h: 1 } }); const all = read(''); withResult(all, 'g-g', 35, { points: 9 }, 35); assert.deepEqual(read(JSON.stringify(all)), all, 'and only once');
});
test('the first result of a day counts, and only days played on time make a row', () => {
  let all = {}; withResult(all, 'g', 5, { points: 80.456, tries: 3, won: true }, 5); withResult(all, 'g', 5, { points: 100, tries: 1, won: true }, 5); assert.deepEqual(all.g.r[5], [80.46, 3, 3]);
  withResult(all, 'g', 4, { points: 10, tries: 5 }, 5); assert.deepEqual(all.g.r[4], [10, 5, 0], 'later than its day'); assert.deepEqual(record(all.g, 5), { played: 2, best: 80.46, row: 1 });
  all = { g: { r: { 1: [1, 1, 1], 2: [1, 1, 1], 3: [1, 1, 3] }, k: {} } }; assert.equal(record(all.g, 4).row, 3, 'today’s is still open'); assert.equal(record(all.g, 5).row, 0); assert.equal(record(all.g, 3).row, 3); assert.deepEqual(record(undefined, 3), { played: 0, best: null, row: 0 });
  withResult(all, 'g', 9, {}, 9); assert.deepEqual(all.g.r[9], [0, 0, 1]); withResult(all, 'g', 8, { points: NaN, tries: 'x' }, 9); assert.deepEqual(all.g.r[8], [0, 0, 0]);
});
test('games as they stand: only the last ones, and never the one that’s open now', () => {
  const all = read(null); for (let d = 0; d < 60; d++) { withState(all, 'lights-off', d, { l: [d] }); if (d % 2) withResult(all, 'lights-off', d, { points: 1 }, d); } assert.equal(Object.keys(all['lights-off'].k).length, 40); assert.deepEqual(all['lights-off'].k[59], { l: [59] }); for (let d = 0; d < 60; d += 2) assert.ok(all['lights-off'].k[d], `day ${d} isn’t finished, so it stays`);
  withState(all, 'lights-off', 3, { l: 1 }); assert.ok(all['lights-off'].k[3], 'one from long ago that’s open now'); withState(all, 'lights-off', 3, null); assert.ok(!all['lights-off'].k[3]); withState(all, 'lights-off', 3, { x: 'x'.repeat(7000) }); assert.ok(!all['lights-off'].k[3], 'too long to keep'); assert.equal(withRead(all, 'nine-pockets')['nine-pockets'].h, 1); assert.deepEqual(read(JSON.stringify(all)), all, 'and it reads back as it was');
});

const html = pages({ cloud: {} });
test('every game has a page of its own, and the list has them all', () => {
  assert.ok(games().some(g => g.slug === 'not-a-cent-over')); const taken = new Set(GAMES.map(g => g.slug)); assert.equal(taken.size, GAMES.length); assert.deepEqual(addresses(), ['games', ...games().map(g => `games/${g.slug}`)]);
  for (const g of games()) {
    const t = html[`games/${g.slug}.html`]; assert.ok(t, g.slug); assert.ok(t.includes(`<title>${g.name} · `), g.slug); assert.ok(t.includes(`data-game="${g.slug}"`)); assert.ok(html['games.html'].includes(`href="games/${g.slug}"`)); assert.ok(html['games.html'].includes(g.say)); assert.match(t, new RegExp(`rel="canonical" href="https://[^"]+/games/${g.slug}"`)); assert.ok(t.includes(`og:title" content="${g.name}"`));
    assert.ok(t.includes(`name="description" content="${g.about}"`)); assert.ok(t.indexOf('<base href="../">') < t.indexOf('rel="canonical"'), 'where the files are is said before the first of them'); assert.doesNotMatch(t, /\{\{/); assert.match(t, /modulepreload" href="web\/games\/record\.js"/); assert.ok(g.about.length > 60 && g.about.length < 165, `${g.slug}: ${g.about.length}`);
  }
  assert.doesNotMatch(html['games.html'], /\{\{/); assert.match(file('web/404.html'), /\|games\|/); for (const f of ['index.html', 'collection.html', 'games.html']) assert.match(html[f], /<a href="games"[^>]* data-place="games"/, `${f}: Games in the bar`); assert.doesNotMatch(html['collection.html'], /data-k="games"/, 'no tile for it: it stands in the bar');
});
test('every game has puzzles for more than half a year, in whole weeks', () => { for (const g of games()) { const n = JSON.parse(file(`site/games/${g.file}.json`)).days.length; assert.ok(n >= 200 && n % 7 === 0, `${g.name}: ${n} days`); } });
test('no dates and no small talk in the page itself: dates are made only by the calendar, and for sharing a round that has no number', () => { assert.equal(file('web/games/frame.js').split('toLocaleDateString').length, 4); for (const f of ['web/games/cent.js', 'web/games.js', 'web/games/doors.js']) assert.doesNotMatch(file(f), /toLocaleDateString|dateOf/, f); });

test('the cards of a week come with its puzzles, and a game with half a week is an error', async () => {
  const card = id => ({ id, name: `Card ${id}`, price: 5, set: 'Base Set', d: 199901 }), stored = JSON.parse(file('site/games/cent.json')).days, frozen = JSON.parse(file('site/games/cent-prices.json')), ids = new Set(Object.values(frozen.weeks).flatMap(w => w.days.flatMap(d => d.cards))), dir = fs.mkdtempSync(path.join(import.meta.dirname, '../.games-')), told = [];
  try {
    const out = await gameFiles({ pockets: [...ids].slice(1).map(card), past: { all: { days: [], of: new Map() }, days: { days: ['2026-12-29'], of: new Map() } }, dir, online: null, log: t => told.push(t) }), a = out['data/games/not-a-cent-over/0.json'];
    assert.equal(a.days.length, 7); assert.equal(out['data/games/days.json']['not-a-cent-over'], Object.keys(frozen.weeks).length * 7); assert.ok(a.days.every(d => d.cards.length === CARDS && d.cents.length === CARDS)); assert.equal(Object.keys(a.cards).length, 7 * CARDS - 1); assert.ok(Object.values(a.cards).every(c => !('price' in c)), 'today’s price would give a hint, or say something else'); assert.ok(told.some(t => t.includes([...ids][0])), 'a card that’s gone is told');
    assert.deepEqual(Object.keys(out['api/cent.json'].weeks), Object.keys(frozen.weeks)); assert.ok(stored.length % 7 === 0 && stored.length >= 200);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

// ── Not a cent over ──
const plan = JSON.parse(file('site/games/cent.json')).days.map(d => d.cards), frozen = weeksIn(JSON.parse(file('site/games/cent-prices.json')));
test('the plan: twelve cards a day and two more, no card twice on a day or within half a year', () => {
  const last = new Map(); plan.forEach((d, i) => { assert.equal(d.length, 14); assert.equal(new Set(d.map(id => id.split('-')[0])).size, 14, `day ${i + 1}`); d.slice(0, CARDS).forEach(id => { assert.match(id, /^\d+-\w+$/); assert.ok(!(i - last.get(id) < 180), `${id} on day ${i + 1}`); last.set(id, i); }); });
});
test('every way to lay down cards is looked at, and the best is the best', () => {
  assert.equal(WAYS.length, 1585); assert.equal(Math.max(...WAYS.map(w => w.length)), MOST); const cents = [100, 250, 400, 800, 1600, 3200, 6400, 12800, 90, 70, 60, 50]; assert.deepEqual(best(cents, 350), { way: [0, 1], sum: 350 }); assert.equal(best(cents, 40).way, null); assert.equal(best(cents, 6400).way.length, 1, 'with as few cards as it takes');
});
test('the days that are settled: a round amount, reached to within half a percent by the cards it says', () => {
  assert.ok(Object.keys(frozen).length >= 7 && frozen[0], 'the first weeks have their prices'); for (const [k, w] of Object.entries(frozen)) w.days.forEach((d, i) => { const s = sum(d.cents, d.best), b = best(d.cents, d.T * 100); assert.equal(s, b.sum); assert.ok(s <= d.T * 100 && s >= d.T * 99.5, `week ${k}, day ${i + 1}`); assert.deepEqual(d.cards, plan[+k * 7 + i].filter(id => d.cards.includes(id)), 'the cards of the plan'); assert.ok(d.best.length > 2); });
});
// Made-up prices: every card of the plan, on Thursdays.
const thursdays = (n, from = '2026-12-10') => Array.from({ length: n }, (_, i) => new Date(Date.parse(from) + i * 7 * DAY).toISOString().slice(0, 10)), ids = [...new Set(plan.flat())], priced = n => ({ days: thursdays(n), of: new Map(ids.map((id, i) => [id, Array.from({ length: n }, (_, k) => 40 + (i * 7919 + k * 104729) % 9000)])) });
test('a week is settled twelve days before it begins, with the prices of one day, and never again', () => {
  const a = settled({ plan, all: priced(3), asOf: '2026-12-24' }); assert.deepEqual(Object.keys(a), [...'0123456']); assert.equal(a[5].from, '2026-12-17'); assert.equal(a[6].from, '2026-12-24'); assert.equal(a[0].from, '2026-12-10', 'a week from before the first prices gets those'); assert.equal(weekOf('2027-01-12') - 1, weekOf('2026-12-31'));
  const b = settled({ plan, known: a, all: priced(4), asOf: '2026-12-31' }); assert.deepEqual(Object.keys(b), [...'01234567']); assert.equal(b[7].from, '2026-12-31'); assert.equal(JSON.stringify([b[5], b[6]]), JSON.stringify([a[5], a[6]]));
  const other = priced(4); for (const v of other.of.values()) v.reverse(); assert.equal(JSON.stringify(settled({ plan, known: b, all: other, asOf: '2026-12-31' })), JSON.stringify(b), 'other prices later change nothing'); assert.equal(JSON.stringify(settled({ plan, all: priced(4), asOf: '2026-12-31' })), JSON.stringify(b), 'and without what’s known the same comes out again');
});
test('prices that never came: the last ones before count, but only once it’s too late for them', () => {
  const gap = priced(3); gap.days.pop(); for (const v of gap.of.values()) v.pop(); assert.deepEqual(Object.keys(settled({ plan, all: gap, asOf: '2026-12-26' })), [...'012345'], 'they may still come'); const late = settled({ plan, all: gap, asOf: '2026-12-31' }); assert.equal(late[6].from, '2026-12-17'); assert.ok(!late[7]);
});
test('a card without a price is replaced, and the plan starts over with new prices', () => {
  const cost = id => id === 'b' ? null : 100 + id.charCodeAt(0) * 37, d = settle([...'abcdefghijklmn'], cost); assert.equal(d.cards.length, 12); assert.ok(!d.cards.includes('b') && d.cards.includes('m') && !d.cards.includes('n')); assert.equal(settle([...'abcdefghijkl'], cost), null);
  const n = plan.length / 7 + 3, all = settled({ plan, all: priced(n), asOf: '2028-06-01' }), again = plan.length / 7; assert.ok(all[again]); assert.deepEqual(all[again].days[0].cards, all[0].days[0].cards); assert.notDeepEqual(all[again].days[0].cents, all[0].days[0].cents); for (const w of Object.values(all)) for (const d of w.days) assert.ok(sum(d.cents, d.best) <= d.T * 100);
});
test('a price nobody would believe: the card makes room for a spare one, as long as there are spares', () => {
  assert.ok(fair(20, [18, 30])); assert.ok(fair(20)); assert.ok(fair(20, [null, null])); assert.ok(!fair(20, [50, 60]), 'the cheapest copy costs much more'); assert.ok(!fair(20, [18, 130]), 'most cost many times as much'); assert.ok(!fair(20, [2, 5]), 'and the other way around');
  const cost = id => 100 + id.charCodeAt(0) * 37, ids = [...'abcdefghijklmn']; assert.deepEqual(settle(ids, cost, id => id !== 'c').cards, [...'abdefghijklm']); assert.equal(settle(ids, cost, () => false).cards.length, 12, 'better one of those than no game');
});
test('the file with the settled weeks reads back, and a broken week in it is left out', () => { assert.deepEqual(weeksIn(JSON.parse(text(frozen))), frozen); const bad = JSON.parse(text(frozen)); bad.weeks[1].days.pop(); assert.deepEqual(Object.keys(weeksIn(bad)), Object.keys(frozen).filter(k => k !== '1')); assert.deepEqual(weeksIn(null), {}); assert.ok(amount(frozen[0].days[0].cents).T > 0); });

// ── what's shared ──
test('a result as signs: a color for every card, black for what’s missing, red for what’s too much, and no names', async () => {
  globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} }); globalThis.document ??= { querySelector: () => null, addEventListener() {}, baseURI: 'https://x.test/' }; const src = file('web/games/cent.js').replace(/^import .*$/gm, '').replace(/export function start[\s\S]*$/, '').replace(/^export /gm, ''), { resultOf } = new Function(`const usd=n=>'$'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});${src};return{resultOf}`)();
  const P = { cents: [2500, 4600, 1200, 3640, 9000, 60, 30000], T: 120, best: [0, 1, 2, 3] }, of = (laid, done = 'stop') => { const r = resultOf({ laid, done }, P); return `${r.row} ${r.line}`; };
  assert.equal(of([0, 1, 2, 3]), '🟦🟦🟪🟪🟪🟪🟨🟩🟩🟩 $119.40 of $120 🎯'); assert.equal(of([0, 1]), '🟦🟦🟪🟪🟪🟪⬛⬛⬛⬛ $71 of $120'.replace('$71 ', '$71.00 ')); assert.equal(of([4, 1], 'over'), '🟦🟦🟦🟦🟦🟦🟦🟦🟪🟪🟥 Over $120 by $16.00'); assert.equal(of([6], 'over'), '🟦🟦🟦🟦🟦🟦🟦🟦🟦🟦🟥🟥🟥 Over $120 by $180.00'); assert.equal(of([5]), '⬛⬛⬛⬛⬛⬛⬛⬛⬛⬛ $0.60 of $120');
});
test('links: every game has its sign and a picture of its own', () => {
  for (const g of games()) { assert.match(g.sign ?? '', /^\p{Extended_Pictographic}\uFE0F?$/u, g.slug); const f = `web/icons/games/${g.slug}.jpg`; assert.ok(fs.existsSync(path.join(root, f)), f); assert.match(html[`games/${g.slug}.html`], new RegExp(`property="og:image" content="https://collectedex\\.com/${f.replace('.', '\\.')}\\?[0-9a-f]{6}"`), g.slug); }
  assert.match(html['games.html'], /\/web\/icons\/games\/all\.jpg\?[0-9a-f]{6}"/); assert.ok(html['about.html'].includes('/web/icons/preview.jpg"')); const f = file('web/games/frame.js'); assert.doesNotMatch(f, /navigator\.share/, 'copied at once'); assert.ok(f.includes('BEFORE = 35'), '#no-1 from the first evening is still December 29');
});
