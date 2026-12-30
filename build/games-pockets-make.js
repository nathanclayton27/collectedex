// Nine pockets: makes pages ahead and writes them to site/games/pockets.json. Needs a finished build, for the list of cards.
//   node build/games-pockets-make.js <folder of a build> <weeks> <folder for the pages> [levels]      makes the pages (nice -n 19 …), about two hours for a year. With "1,2" behind it only those of these levels, so several can run side by side; with 0 it only puts together what's there
//   node build/games-pockets-make.js <folder of a build> show       every page in a line, the way thrown.txt wants it
//   node build/games-pockets-make.js <folder of a build> check        looks through the pages there are and their examples, with the cards of today
//   node build/games-pockets-make.js <folder of a build> examples     keeps the examples of a build with the pages, so they stay the same (build/games-pockets-examples.js)
// What makes a page good is written down in docs/GAMES-POCKETS.md; faults() below is the same as a program.
import fs from 'node:fs';
import path from 'node:path';
import { AGE, fits, goal, isAll, ONE, open, read, readMoves, REGION, ERA, rel, test, TEXT, WORDS, words } from '../web/games/pockets-rules.js';
import { holds } from './games-pockets-examples.js';
import { dice, measure } from './games-pockets-play.js';

const FILE = path.join(import.meta.dirname, '../site/games/pockets.json');
export const load = dir => { const f = n => JSON.parse(fs.readFileSync(path.join(dir, `data/games/nine-pockets/${n}.json`), 'utf8')); return readMoves(f('moves'), read(f('cards'))); };

// Artists a collector has heard of, the best known first. The others are asked late in the week, from 60 cards on.
const ARTISTS = { 1: ['Mitsuhiro Arita', 'Ken Sugimori', 'Kagemaru Himeno', 'Atsuko Nishida', 'Yuka Morii', 'Tomokazu Komiya', 'Kouki Saitou'], 3: ['Masakazu Fukuda', 'Ryo Ueda', 'Naoki Saito', 'Naoyo Kimura', 'Miki Tanaka', 'Sumiyoshi Kizuki', 'Hajime Kusajima', 'kawayoo', 'Shin Nagasawa', 'Keiji Kinebuchi', 'Saya Tsuruta', 'Aya Kusube', 'sowsow', 'Shibuzoh.', 'AKIRA EGAWA', 'HYOGONOSUKE', 'Midori Harada', 'Hitoshi Ariga', 'Kyoko Umemoto', 'Yusuke Ohmura', 'GIDORA', 'Teeziro', 'Misa Tsutsui', 'Mizue', 'kirisAki', 'Toshinao Aoki'] };
const NOBODY = /^match$|^0313$|^DOM$|5ban|Toyste|CG Works|PLANETA|Studio|Dynamic|N-DESIGN|\+/; // studios, and names that read like a mistake
// Attacks everyone knows from the games, others from the games, and some only the cards have.
const ATTACKS = { 2: 'Surf,Fly,Splash,Thunderbolt,Hyper Beam,Earthquake,Flamethrower,Hydro Pump,Solar Beam,Psychic,Sing,Rest,Hypnosis,Fire Spin,Quick Attack,Vine Whip,Razor Leaf,Bite,Scratch,Tackle,Body Slam,Confuse Ray,Ember,Water Gun,Rollout', 3: 'Thunder,Blizzard,Ice Beam,Fire Blast,Leech Seed,Lick,Cut,Strength,Whirlpool,Waterfall,Mega Punch,Low Kick,Swift,Gust,Peck,Rage,Flail,Psybeam,Poison Sting,Horn Attack,Smokescreen,Amnesia,Growl,Harden,String Shot,Air Slash,Leaf Blade,X-Scissor,Aurora Beam,Bubble,Stun Spore,Sleep Powder,Headbutt,Slash,Take Down,Agility,Metal Claw,Crunch,Dragon Claw,Giga Impact,Outrage,Wing Attack,Thunder Wave,Supersonic,Fury Swipes,Selfdestruct,Yawn,Dragon Pulse,Play Rough,Power Gem,Icy Wind,Drill Peck,Whirlwind,Double Kick,Stomp,Slam,Astonish,Will-O-Wisp,Poltergeist,Rock Slide,Recover,Powder Snow,Fire Fang,Bug Bite', 4: 'Call for Family,Find a Friend,Nap,Flop,Collect,Gnaw,Live Coal,Rain Splash,Gentle Slap,Pound,Double Draw,Energy Assist,Fireworks,Firebreathing,Minor Errand-Running' };
const VALUES = { gen: REGION.map((_, i) => i).filter(Boolean), era: Object.keys(ERA), age: Object.keys(AGE), word: Object.keys(WORDS), text: Object.keys(TEXT), yr: Array.from({ length: 27 }, (_, i) => 1999 + i), rare: [10], crowd: [80], low: [30, 40], high: [300], stage: [2] };
// Every rule there is: { r, k, topic, level, set: the cards that fit }
export function vocabulary(D) {
  if (D.vocabulary) return D.vocabulary; const by = Map.groupBy(D.all.filter(c => c.a), c => c.a), l = [], known = new Map(Object.entries(ARTISTS).flatMap(([n, a]) => a.map(x => [x, +n])));
  for (const [a, cards] of by) if (cards.length >= 60 && !NOBODY.test(a)) l.push([['art', a], known.get(a) ?? (cards.length >= 100 ? 4 : 5)]); for (const [n, a] of Object.entries(ATTACKS)) for (const x of a.split(',')) l.push([['atk', x], +n]);
  for (const k of Object.keys(ONE)) if (k !== 'art' && k !== 'atk') for (const v of VALUES[k] ?? [undefined]) l.push([v === undefined ? [k] : [k, v], (k === 'word' ? WORDS : k === 'text' ? TEXT : {})[v] ?? (k === 'era' ? ERA[v][3] : k === 'age' ? AGE[v][2] : ONE[k].level)]);
  return D.vocabulary = l.map(([r, level]) => ({ r, k: r.join(), topic: ONE[r[0]].topic, level, set: new Set(D.all.filter(c => fits(c, r, D) === true)) })).filter(v => v.set.size >= 12);
}

// How hard a day is, from Tuesday, December 29, 2026 on: easy on Monday, harder every day up to Sunday.
export const LEVELS = [null,
  { name: 'Easy', rule: 3, hard: 1, all: ['newer', 'type', 'regions', 'year', 'artist', 'kin'], count: [1, 1, 0], size: [10, 120], known: .9, first: 170 },
  { name: 'Fair', rule: 3, hard: 2, all: ['year', 'artist', 'kin', 'newer', 'type'], count: [1, 1, 0], size: [8, 100], known: .87, first: 160 },
  { name: 'Tricky', rule: 4, hard: 3, all: ['artist', 'kin', 'move', 'move', 'year', 'sum', 'newer'], count: [1, 1, 1, 0], size: [7, 80], known: .85, first: 150 },
  { name: 'Hard', rule: 4, hard: 5, all: ['line', 'line', 'move', 'move', 'kin', 'artist', 'artist', 'step', 'sum'], count: [1, 2], size: [5, 65], known: .8, first: 140 },
  { name: 'Very hard', rule: 5, hard: 5, all: ['line', 'line', 'move', 'move', 'kin', 'artist', 'artist', 'step', 'sum'], count: [2], size: [4, 55], known: .72, first: 130 }];
export const WEEK = [2, 2, 3, 3, 4, 5, 1]; // Tuesday to Monday
// How often a topic comes up, next to the others: more about who drew it, what it can do and who it is, less about numbers.
const OFTEN = { artist: 2.5, attack: 2.5, family: 3, kind: 2.5, time: 2, owner: 1.5, look: 1.5, print: 1.5, text: .8, story: 1.5, power: 1, trainer: .5, number: .4, body: .4 }, DRY = new Set(['number', 'body', 'all-sum', 'all-step']), DAYS = 7, drier = P => [...P.rows, ...P.cols].filter(r => isAll(r) ? DRY.has(r[0]) : DRY.has(ONE[r[0]].topic) || r[0] === 'yr').length;
// Two rules crossed. n: how many cards fit both. odd: how much rarer that is than if the two had nothing to do with each other; low means they hardly ever meet. top: how well known the best known one is. inside: how much of the smaller rule lies in the bigger one.
export function crossing(D, a, b) {
  const M = D.crossings ??= new Map(), k = a.k < b.k ? `${a.k}|${b.k}` : `${b.k}|${a.k}`; if (M.has(k)) return M.get(k);
  const [s, t] = a.set.size < b.set.size ? [a.set, b.set] : [b.set, a.set], l = [...s].filter(c => t.has(c)), all = D.size ??= D.all.filter(c => c.mon).length;
  const x = { n: l.length, sets: new Set(l.map(c => c.s)).size, mons: new Set(l.map(c => c.sp[0] ?? c.n)).size, odd: l.length * all / (s.size * t.size), top: l.length ? Math.max(...l.map(c => c.v)) : 0, inside: l.length / s.size }; M.set(k, x); return x;
}
// Two rules that nearly say the same can't be on one page, neither crossed nor side by side.
const alike = (D, a, b) => crossing(D, a, b).inside > .4 || sameWord(a.r, b.r);
// Two that mean something else but read the same: “sleep” in the text and an attack that puts someone to sleep, “Legend” in the set's name and a Legendary Pokémon.
const SAME = [['text sleep', 'sleep'], ['word Legend', 'legendary'], ['word Dragon', 'dragon'], ['word Star', 'star'], ['word Rocket', 'rocket']], sameWord = (a, b) => { const l = [a.join(' '), b.join(' ')]; return SAME.some(w => w.every(x => l.includes(x))); };
const fine = (L, x) => x.n >= L.size[0] && x.n <= L.size[1] && x.sets >= Math.min(5, L.size[0]) && x.mons >= Math.min(5, L.size[0]) && x.top >= L.known && x.inside <= .4;
export const surprising = x => x.odd <= .6; // clearly rarer than one would think
const ruleOf = (D, r) => (D.byKey ??= new Map(vocabulary(D).map(v => [v.k, v]))).get(r.join()), empty = () => Array(9).fill(null);

// What fits each pocket, from the cards that fit its row: the same as pool() finds in all cards, fifty times as fast.
function ready(P, D) {
  if (P.pools) return; const row = P.rows.map(r => [...ruleOf(D, r).set]), pools = Array.from({ length: 9 }, (_, i) => { const r = Math.floor(i / 3), c = P.cols[i % 3]; if (!isAll(c)) { const s = ruleOf(D, c).set; return row[r].filter(x => s.has(x)); } return row[r].filter(x => !rel(c).gap?.(x) && rel(c).fit([0, 1, 2].map(k => k === r ? x : null), c[1], D)); });
  Object.defineProperty(P, 'pools', { value: pools });
}

// A full page that fits, by trying: always the pocket with the fewest cards left, a card at random. null after enough tries.
export function solve(P, D, roll, tries = 30) {
  for (let t = 0; t < tries; t++) { const at = empty(); let ok = true; while (ok && at.includes(null)) { const l = at.map((x, i) => x ? null : [i, open(P, D, at, i, 24, Math.floor(roll() * 1e4))]).filter(Boolean).sort((a, b) => a[1].length - b[1].length), [i, o] = l[0]; if (!o.length) ok = false; else at[i] = o[Math.floor(roll() * o.length)]; } if (ok) return at; } return null;
}

// Everything that's wrong with a page. first: only the first thing, that's quicker. loose: for the pages of the site with the cards of a later day, when a new set may have changed a few numbers.
export function faults(P, D, { loose = false, first = false } = {}) {
  const L = LEVELS[P.level], out = [], one = [...P.rows, ...P.cols].filter(r => !isAll(r)), v = one.map(r => ruleOf(D, r)), min = loose ? 3 : L.size[0], max = loose ? L.size[1] * 1.5 : L.size[1]; if (v.some(x => !x)) return ['a rule nobody knows']; ready(P, D);
  if (new Set(v.map(x => x.topic)).size < v.length) out.push('two rules of one topic'); for (let i = 0; i < v.length; i++) for (let j = 0; j < i; j++) if (crossing(D, v[i], v[j]).inside > (loose ? .5 : .4) || sameWord(v[i].r, v[j].r)) out.push(`${words(v[i].r)} and ${words(v[j].r)} are nearly the same`);
  const all = P.cols.filter(isAll).map(r => r[0]); if (new Set(all).size < all.length) out.push('the same rule for two columns'); if (all.includes('all-artist') && one.some(r => r[0] === 'art')) out.push('two rules about artists'); if (all.includes('all-move') && v.some(x => x.topic === 'attack')) out.push('two rules about attacks'); if (drier(P) > 1) out.push('more than one rule that’s only a number');
  if (P.rows.some(isAll)) out.push('a row for three cards'); let odd = 0; const e = empty();
  for (let i = 0; i < 9; i++) {
    if (first && out.length) return out; const a = P.rows[Math.floor(i / 3)], b = P.cols[i % 3], n = open(P, D, e, i), here = `pocket ${i + 1}`; if (!isAll(b)) { const x = crossing(D, ruleOf(D, a), ruleOf(D, b)); if (loose ? x.odd <= .7 : surprising(x)) odd++; if (x.n !== n.length) out.push(`${here}: counted twice, ${x.n} and ${n.length}`); }
    if (n.length < min) out.push(`${here}: only ${n.length} cards`); if (n.length > (isAll(b) ? L.first * (loose ? 1.5 : 1) : max)) out.push(`${here}: ${n.length} cards`); if (!n.some(c => c.v >= L.known - (loose ? .06 : 0))) out.push(`${here}: no well-known card`);
  }
  if (!odd) out.push('no surprising pocket'); if (first && out.length) return out; if (!solve(P, D, dice(P.rows.join().length * 31 + P.cols.join().length), loose ? 60 : 30)) out.push('can’t be filled'); if (goal(P, D).need < 2) out.push('nothing for the last card'); return out;
}

// The examples as a build gives them: is each rule true for its card, and is none of them a card that could be put in? Q: the page in the build's own file.
export function wrongExamples(P, Q, D) {
  const out = [], card = id => D.by.get(parseInt(id)), page = { rows: P.rows, cols: P.cols, out: new Set((Q?.out ?? []).map(card)) };
  [...P.rows, ...P.cols].forEach((r, l) => { const c = Q?.ex?.[l]?.c.map(card) ?? []; if (!holds(page, D, l, c)) out.push(`no example for “${words(r)}”`); else for (const x of c) if (empty().some((_, i) => test(page, D, empty(), i, x).ok !== false)) out.push(`${x.n} for “${words(r)}” could be put in`); }); for (let i = 0; i < 9; i++) if (page.out.size && !open(page, D, empty(), i, 3).length) out.push(`pocket ${i + 1}: nothing fits next to the examples`); return out;
}

// For a level: which rules can be crossed with which, and the pairs that hardly ever meet.
function graph(D, level) {
  const G = (D.graphs ??= [])[level]; if (G) return G; const L = LEVELS[level], V = vocabulary(D).filter(v => v.level <= L.rule), near = new Map(V.map(v => [v, new Set()])), rare = [];
  for (let i = 0; i < V.length; i++) for (let j = 0; j < i; j++) { const [a, b] = [V[i], V[j]]; if (a.topic === b.topic) continue; const x = crossing(D, a, b); if (!fine(L, x)) continue; near.get(a).add(b); near.get(b).add(a); if (surprising(x)) rare.push([a, b], [b, a]); } return D.graphs[level] = { near, rare };
}
// One page of a level, or null. It starts with a crossing that surprises and looks for the other rules around it. uses: how many pages each rule has been on, most: how many are enough; used: how often each pocket has been asked, two times are enough, bad: how many pages each rule and each pocket has been on that didn't work out, so it doesn't try the same thing over and over.
export function make(level, D, roll, { uses = new Map(), used = new Map(), bad = new Map(), most = Infinity, stats } = {}) {
  const L = LEVELS[level], { near, rare } = graph(D, level), any = l => l[Math.floor(roll() * l.length)], fresh = v => 1 / (1 + (uses.get(v.k) ?? 0) + (bad.get(v.k) ?? 0) / 2) ** 2, by = (l, w) => { const k = l.map(w); let at = roll() * k.reduce((a, x) => a + x, 0); return l[k.findIndex(x => (at -= x) <= 0)] ?? l[0]; };
  const times = (a, b) => (used.get(`${a.k}|${b.k}`) ?? 0) + (used.get(`${b.k}|${a.k}`) ?? 0), asked = (a, b) => times(a, b) > 1, often = v => (uses.get(v.k) ?? 0) >= most, start = rare.filter(([a, b]) => !asked(a, b) && !often(a) && !often(b) && !((bad.get(`${a.k}|${b.k}`) ?? 0) + (bad.get(`${b.k}|${a.k}`) ?? 0) > 2)); if (!start.length) return null;
  const stop = why => { if (stats) stats[why] = (stats[why] ?? 0) + 1; return true; };
  for (let round = 0; round < 8000; round++) {
    const all = [], n = any(L.count); while (all.length < n) { const a = any(L.all); if (!all.includes(a)) all.push(a); } if (all.includes('sum') && all.includes('step')) continue;
    // Not with these columns about three cards, or often enough already.
    // Every other page goes without an artist and every third without an attack, or each day would look the same.
    const skip = [roll() < .5 && 'artist', roll() < .35 && 'attack', roll() < .5 && 'text'], no = v => often(v) || skip.includes(v.topic) || (all.includes('artist') && v.topic === 'artist') || (all.includes('move') && v.topic === 'attack') || (all.includes('newer') && v.topic === 'time') || (all.includes('year') && v.r[0] === 'yr') || (all.includes('type') && v.topic === 'trainer') || (/^(kin|line|regions)$/.test(all.join()) && v.topic === 'trainer') || (all.includes('sum') && v.topic === 'body');
    // A topic by chance, then one of its rules, so the many artists and attacks don't crowd out the rest. Rules of the level itself come sooner than easy ones.
    const draw = o => { if (!o.length) return null; const l = by([...Map.groupBy(o, v => v.topic)], ([t, l]) => OFTEN[t] * Math.max(...l.map(fresh)))[1], hard = l.filter(v => v.level >= level); return by(hard.length && roll() < .6 ? hard : l, fresh); };
    const wide = n ? 420 : 900, first = by(start, ([a, b]) => skip.includes(a.topic) || skip.includes(b.topic) ? 0 :  a.set.size > wide || no(a) || no(b) ? 0 : (times(a, b) ? .1 : 1) * OFTEN[a.topic] * OFTEN[b.topic] * fresh(a) * fresh(b)); if (!first || no(first[0]) || no(first[1]) || first[0].set.size > wide) { stop('first'); continue; }
    const rows = [first[0]], cols = [first[1]], pick = () => [...rows, ...cols], goes = v => !no(v) && !pick().some(p => p.topic === v.topic || alike(D, p, v));
    const goesOver = (w, v) => near.get(v).has(w) && !asked(v, w), need = 2 - n; let over = [...near.get(rows[0])].filter(w => goes(w) && !asked(rows[0], w)); // the columns that could still come next to the first one
    while (rows.length < 3) { const v = draw([...near.get(cols[0])].filter(v => v.set.size <= wide && goes(v) && !asked(cols[0], v) && (need < 1 || new Set(over.filter(w => w.topic !== v.topic && goesOver(w, v)).map(w => w.topic)).size >= need))); if (!v) break; rows.push(v); over = over.filter(w => goesOver(w, v)); } if (rows.length < 3) { stop('rows'); continue; }
    while (cols.length < 3 - n) { const v = draw(over.filter(goes)); if (!v) break; cols.push(v); } if (cols.length < 3 - n && stop('cols')) continue; if (pick().filter(v => v.level > 2).length > L.hard + (n < 1 ? 1 : 0) && stop('hard')) continue;
    // The one that surprises isn't always at the top left.
    const mix = l => l.map(v => [roll(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1].r), P = { level, rows: mix(rows), cols: [...mix(cols), ...all.map(a => a === 'sum' ? ['all-sum', 10 * (15 + Math.floor(roll() * 40))] : [`all-${a}`])] };
    if (drier(P) > 1 && stop('dry')) continue; const wrong = faults(P, D, { first: true }); if (wrong.length && stop(wrong[0].replace(/\d+/g, ''))) continue; return P;
  }
  return null;
}

// ── a year of them ── More pages than needed for each level, each one played by the made-up people; then every week gets one of each, in the order of how hard they turned out.
const pockets = P => P.rows.flatMap(a => P.cols.filter(b => !isAll(b)).map(b => `${a.join()}|${b.join()}`)), keys = P => [...P.rows, ...P.cols].filter(r => !isAll(r)).map(r => r.join());
// How many pockets a collector since 2016 fills, for each level. A page outside of that is thrown away, and so is one that even the one who knows most sets can't get far on. On an easy day someone who had cards as a child fills three.
export const BAND = [null, [7.5, 9], [6.6, 8.2], [5.6, 7.3], [4.2, 6.3], [2.7, 5.2]];
export const inBand = (level, m) => m.since.filled >= BAND[level][0] && m.since.filled <= BAND[level][1] && m.expert.filled >= 6.5 && m.expert.points > m.since.points && (level > 1 || m.child.filled >= 3);

// folder: where the pages that have been played are kept, a file for each process, so several can work side by side and a long run can go on after a stop. levels: the ones this process makes.
const ALLOF = [1, 2, 3, 4, 5], readAll = folder => fs.readdirSync(folder).filter(f => /^pages-.*\.json$/.test(f)).flatMap(f => { try { return JSON.parse(fs.readFileSync(path.join(folder, f), 'utf8')); } catch { return []; } });
const same = k => k.split('|').sort().join('|'), good = pages => { const taken = new Map(), n = k => taken.get(same(k)) ?? 0; return pages.filter(p => { if (!p.rows.length || !inBand(p.level, p.played) || pockets(p).some(k => n(k) > 1) || pockets(p).filter(k => n(k)).length > 3) return false; for (const k of pockets(p)) taken.set(same(k), n(k) + 1); return true; }); };
function many(D, weeks, folder, levels) {
  fs.mkdirSync(folder, { recursive: true }); const own = path.join(folder, `pages-${levels.join('')}.json`), mine = fs.existsSync(own) ? JSON.parse(fs.readFileSync(own, 'utf8')) : [], t0 = Date.now(), seed = +levels.join('') * 1e5 + mine.length * 7; let none = 0;
  const need = L => Math.ceil(weeks * WEEK.filter(x => x === L).length * 1.15);
  for (let turn = mine.at(-1)?.turn + 1 || 0; ; turn++) {
    const pages = readAll(folder), fit = good(pages), got = L => fit.filter(p => p.level === L).length, open = levels.filter(L => got(L) < need(L)); if (!open.length) break; const L = open.sort((a, b) => got(a) / need(a) - got(b) / need(b))[0], uses = new Map(), used = new Map(), bad = new Map(), more = (m, k) => m.set(k, (m.get(k) ?? 0) + 1); for (const P of pages) if (!fit.includes(P)) for (const k of [...keys(P), ...pockets(P)]) more(bad, k);
    for (const P of fit) { for (const k of keys(P)) more(uses, k); for (const k of pockets(P)) more(used, k); }
    const P = make(L, D, dice(seed + turn * 1009 + 5), { used, uses, bad, most: 8 + fit.length / 13 }); if (!P) { none++; if (none > 60) throw new Error('too few rules for so many pages'); continue; }
    // One that turns out harder or easier than it was meant to be goes to the day it suits, if it keeps the bounds of that day.
    P.turn = turn; P.played = measure(P, D, 12); if (!inBand(L, P.played)) { const to = ALLOF.find(l => l !== L && inBand(l, P.played) && !faults({ ...P, level: l }, D).length); if (to) P.level = to; }
    mine.push(P); fs.writeFileSync(own + '~', JSON.stringify(mine)); fs.renameSync(own + '~', own); console.log(turn, LEVELS[L].name, inBand(P.level, P.played) ? LEVELS[P.level].name : 'no', P.played.child.filled, P.played.since.filled, P.played.expert.filled, `${((Date.now() - t0) / 1000).toFixed(0)}s`, P.rows.map(words).join(' / '), '||', P.cols.map(words).join(' / '));
  }
}
// thrown: pages somebody looked at and didn't like, as "row,row,row|col,col,col" (shown by look()).
export const nameOf = P => `${P.rows.map(r => r.join(' ')).join(', ')} | ${P.cols.map(r => r.join(' ')).join(', ')}`;
function finish(D, weeks, folder) {
  const out = path.join(folder, 'thrown.txt'), seen = new Set(), thrown = new Set(fs.existsSync(out) ? fs.readFileSync(out, 'utf8').split('\n').map(l => l.split(' # ')[0].trim()) : []), pool = readAll(folder).filter(p => p.rows.length && inBand(p.level, p.played) && !thrown.has(nameOf(p)) && ![...p.rows, ...p.cols].some((r, i, l) => l.some(q => sameWord(r, q))) && [...p.rows, ...p.cols].every(r => isAll(r) || ruleOf(D, r)) && !seen.has(nameOf(p)) && seen.add(nameOf(p)));
  const ahead = path.join(folder, 'first.txt'), order = fs.existsSync(ahead) ? fs.readFileSync(ahead, 'utf8').trimEnd().split('\n').map(l => l.split(' # ')[0].trim()) : [], first = new Map(order.map((name, day) => [name, WEEK[day % DAYS]]).filter(([name]) => name));
  // The pages that are out already stay what they are, also when the ones they were chosen from are long gone.
  if (fs.existsSync(FILE)) for (const p of JSON.parse(fs.readFileSync(FILE, 'utf8')).days) if (first.has(nameOf(p)) && !seen.has(nameOf(p))) { seen.add(nameOf(p)); pool.push({ ...p, played: { since: { points: p.par } } }); }
  // Of all there are the ones that repeat the least: two that share four rules don't both come in, and a page with a pocket or a rule that's been on many others comes last.
  const uses = new Map(), used = new Map(), chosen = [], n = (m, k) => m.get(k) ?? 0, about = new Map(), topics = p => [...p.rows, ...p.cols].filter(r => !isAll(r)).map(r => ONE[r[0]].topic), MOST = { artist: .6, attack: .6, text: .3 }, twins = new Map(pool.map(p => { const k = new Set([...p.rows, ...p.cols].map(r => isAll(r) ? r[0] : r.join())); return [p, pool.filter(q => q !== p && [...q.rows, ...q.cols].filter(r => k.has(isAll(r) ? r[0] : r.join())).length > 3)]; })), taken = new Set(), price = p => { let c = 0; for (const q of twins.get(p)) if (taken.has(q)) c += 60; for (const t of topics(p)) if (n(about, t) > (MOST[t] ?? 1) * chosen.length) c += 25; for (const k of pockets(p)) { const x = n(used, same(k)); if (x > 1) return Infinity; c += x * 12; } for (const k of keys(p)) c += (n(uses, k) / 7) ** 3; return c; };
  const want = L => weeks * WEEK.filter(x => x === L).length, count = L => chosen.filter(p => p.level === L).length, left = new Set(pool), room = new Map(ALLOF.map(L => [L, pool.filter(p => p.level === L).length]));
  const mark = (p, by) => { by > 0 ? taken.add(p) : taken.delete(p); for (const t of topics(p)) about.set(t, n(about, t) + by); for (const k of keys(p)) uses.set(k, n(uses, k) + by); for (const k of pockets(p)) used.set(same(k), n(used, same(k)) + by); };
  const goesTo = new Map(), suits = (p, L) => { const k = p.level * 10 + L, m = goesTo.get(p) ?? goesTo.set(p, new Map()).get(p); if (!m.has(k)) m.set(k, !faults({ ...p, level: L }, D, { first: true }).length); return m.get(k); };
  while (true) {
    const L = ALLOF.filter(l => count(l) < want(l) && room.get(l) > 0).sort((a, b) => count(a) / want(a) - count(b) / want(b))[0]; if (!L) break; let best = null, c = Infinity;
    for (const p of left) if (p.level === L || (p.level < L + 2 && p.level > L - 2 && inBand(L, p.played))) { const x = first.has(nameOf(p)) ? (first.get(nameOf(p)) === L ? -1 : Infinity) : price(p) + (p.level === L ? 0 : 1); if (x < c && (p.level === L || suits(p, L))) { c = x; best = p; } } if (!best) { room.set(L, 0); continue; }
    left.delete(best); best.level = L; chosen.push(best); mark(best, 1);
  }
  // Then one after the other is taken out again, and what repeats the least by now comes in for it.
  const roll = dice(11); for (let t = 0; t < 3000; t++) { const at = Math.floor(roll() * chosen.length), p = chosen[at]; if (first.has(nameOf(p))) continue; mark(p, -1); let best = p, c = price(p); for (const q of left) if (q.level === p.level) { const x = price(q); if (x < c) { c = x; best = q; } } if (best !== p) { left.delete(best); left.add(p); chosen[at] = best; } mark(best, 1); }
  const most = Math.min(weeks, ...ALLOF.map(L => Math.floor(count(L) / WEEK.filter(x => x === L).length))); let days = [], wrong = Infinity;
  // Chance decides where it gets stuck, so it's done again until every rule and every pocket has its rest; what may be left is two columns of a kind on days in a row.
  for (let again = 0; most && again < 6 && wrong > 20; again++) { const d = plan(chosen, most, order, dice(29 + again)); if (plan.left < wrong) { wrong = plan.left; days = d; } }
  console.log(pool.length, 'pages,', ALLOF.map(L => `${LEVELS[L].name} ${count(L)}`).join(', '), '→', most, 'weeks,', [...used.values()].filter(x => x > 1).length, 'pockets twice, most often', JSON.stringify([...uses].sort((a, b) => b[1] - a[1]).slice(0, 6)), JSON.stringify(Object.fromEntries(about)), wrong > 20 ? `NOT ALL REST LONG ENOUGH: ${wrong.toFixed(1)}` : ''); if (most) fs.writeFileSync(FILE, JSON.stringify({ days }).replaceAll('{"level"', '\n{"level"').replace(/\]\}$/, '\n]}\n'));
}
// Which page on which day: a rule comes back after 6 days at the earliest, a pocket after 30, and a column about three cards not the day after. First by chance, then two pages of a level change places when that makes it better, and in the beginning now and then when it doesn't, so it doesn't get stuck.
// first: the names of the pages for the first days, where somebody chose them.
export function plan(pages, weeks, first = [], roll = dice(29)) {
  const days = weeks * DAYS, by = [1, 2, 3, 4, 5].map(L => pages.filter(p => p.level === L)), order = []; for (let day = 0; day < days; day++) { const p = by[WEEK[day % DAYS] - 1].shift(); if (!p) throw new Error(`no page left for day ${day}`); order.push(p); } const spare = by.flat(), held = new Set();
  first.forEach((name, day) => { if (!name) return; const at = order.findIndex(p => nameOf(p) === name), other = spare.findIndex(p => nameOf(p) === name), was = order[day]; if (at < 0 && other < 0) throw new Error(`day ${day + 1}: no page ${name}`); if ((order[at] ?? spare[other]).level !== was.level) throw new Error(`day ${day + 1}: ${name} is for another weekday`); if (at >= 0) { order[day] = order[at]; order[at] = was; } else { order[day] = spare[other]; spare[other] = was; } held.add(day); });
  const marks = new Map(), of = P => marks.get(P) ?? marks.set(P, [...keys(P).map(k => [k, 6, 9]), ...pockets(P).map(k => [same(k), 30, 20]), ...P.cols.filter(isAll).map(r => [r[0], 2, 1])]).get(P);
  // What's wrong with the page of a day: for each of its marks the nearest other day with it, forwards and backwards, also over the end, where it starts over.
  const where = new Map(), put = (P, day, on) => { for (const [k] of of(P)) { const s = where.get(k) ?? where.set(k, new Set()).get(k); on ? s.add(day) : s.delete(day); } }, gap = (x, y) => { const d = Math.abs(x - y); return Math.min(d, days - d); };
  const cost = (P, day) => { let c = 0; for (const [k, rest, w] of of(P)) for (const d of where.get(k) ?? []) if (d !== day && gap(d, day) < rest) c += w * (1 + (rest - gap(d, day)) / rest); return c; };
  order.forEach((P, day) => put(P, day, true)); const total = () => order.reduce((a, P, day) => a + cost(P, day), 0);
  const TRIES = 3e6; let heat = 0; const fine = by => by <= 0 || (heat > .01 && roll() < Math.exp(-by / heat)); for (let t = 0; t < TRIES; t++) {
    heat = 12 * (1 - t / TRIES / .8) ** 2 * (t < TRIES * .8);
    const x = Math.floor(roll() * days); if (held.has(x)) continue; const was = cost(order[x], x); if (!was) { if (roll() < .002 && !total()) break; if (roll() < .7) continue; } const P = order[x], y = Math.floor(roll() * (days + spare.length));
    if (y >= days) { const Q = spare[y - days]; if (Q.level !== P.level) continue; put(P, x, false); put(Q, x, true); if (fine(cost(Q, x) - was)) { order[x] = Q; spare[y - days] = P; } else { put(Q, x, false); put(P, x, true); } continue; }
    const Q = order[y]; if (x === y || held.has(y) || Q.level !== P.level) continue; const before = was + cost(Q, y); put(P, x, false); put(Q, y, false); put(Q, x, true); put(P, y, true); if (fine(cost(Q, x) + cost(P, y) - before)) { order[x] = Q; order[y] = P; } else { put(Q, x, false); put(P, y, false); put(P, x, true); put(Q, y, true); }
  }
  plan.left = total(); return order.map(p => ({ level: p.level, par: Math.round(p.played.since.points), rows: p.rows, cols: p.cols }));
}

if (process.argv[1] === import.meta.filename) {
  const [dir, what] = process.argv.slice(2), D = load(dir);
  const made = n => fs.readdirSync(path.join(dir, 'data/games/nine-pockets')).filter(f => /^\d+\.json$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b)).flatMap(f => JSON.parse(fs.readFileSync(path.join(dir, 'data/games/nine-pockets', f), 'utf8')).days)[n];
  if (what === 'check') { const { days } = JSON.parse(fs.readFileSync(FILE, 'utf8')); let bad = 0; days.forEach((P, i) => { const l = [...faults(P, D, { loose: true }), ...wrongExamples(P, made(i), D)]; if (l.length) { bad++; console.log(i, l.join('; ')); } }); console.log(`${days.length} pages, ${bad} with something wrong`); process.exit(bad ? 1 : 0); }
  if (what === 'examples') { const { days } = JSON.parse(fs.readFileSync(FILE, 'utf8')); fs.writeFileSync(FILE, `{"days":[\n${days.map((P, i) => JSON.stringify({ ...P, ex: made(i).ex.map(x => x?.c.map(id => parseInt(id)) ?? []) })).join(',\n')}\n]}\n`); console.log(`${days.length} pages have their examples`); process.exit(); }
  if (what === 'show') { JSON.parse(fs.readFileSync(FILE, 'utf8')).days.forEach((P, i) => console.log(i + 1, LEVELS[P.level].name, P.par, nameOf(P))); process.exit(); }
  const folder = process.argv[4] ?? 'pockets-pages', levels = process.argv[5]?.split(',').map(Number); if (levels?.[0] !== 0) many(D, +what || 40, folder, levels ?? ALLOF); if (!levels || levels[0] === 0) finish(D, +what || 40, folder);
}
export { keys, pockets };
