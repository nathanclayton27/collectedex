// Nine pockets, played by made-up people, to see how hard a page is before anybody gets it. Each knows some of the cards, the better known ones sooner, and remembers artists, attacks, HP and years with mistakes.
import { fits, isAll, ONE, open, points, pool, rel, test } from '../web/games/pockets-rules.js';

export const dice = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// knows: how likely they know a card (v: how well known it is, 0 to 1). sees: how often they're right that a card fits a rule of a topic. false: how often they think so of one that doesn't.
const SURE = { time: .95, kind: .95, owner: .95, look: .85, family: .9, trainer: .97, number: .5, print: .4, artist: .4, attack: .35, power: .5, text: .3, story: .5, body: .6 };
export const PEOPLE = {
  child: { knows: c => c.y <= 2003 ? .06 + .5 * c.v ** 3 : .3 * c.v ** 8, sees: .72, artist: .12, hp: .4, year: .6, move: .25, seeks: 0 }, // had cards as a child
  since: { knows: c => c.y >= 2016 ? .1 + .45 * c.v ** 2 : .02 + .4 * c.v ** 4, sees: 1, artist: .35, hp: .5, year: .85, move: .35, seeks: .5 }, // collects since 2016
  expert: { knows: c => .25 + .6 * c.v, sees: 1.45, artist: .8, hp: .75, year: .97, move: .6, seeks: 1 }, // knows most sets
};
const LEAK = { artist: .0015, attack: .002, text: .0025, power: .004, print: .002, story: .012, number: .001, body: .02, look: .002, family: .002 };
const right = (who, topic) => Math.min(.98, (SURE[topic] ?? .6) * who.sees);

function mind(P, D, who, roll, truth) {
  const singles = [...P.rows, ...P.cols].map((r, i) => isAll(r) ? null : { set: truth[i], ok: right(who, ONE[r[0]].topic), leak: (LEAK[ONE[r[0]].topic] ?? 0) / who.sees }), moves = P.cols.some(r => isAll(r) && rel(r).moves), all = [];
  for (const c of D.all) {
    if (roll() >= who.knows(c)) continue; const yes = singles.map(s => !s ? true : roll() < (s.set.has(c) ? s.ok : s.leak)); if (!yes[0] && !yes[1] && !yes[2]) continue; const b = { ...c, was: c, yes };
    if (roll() > who.artist) b.a = null; if (b.h && roll() > who.hp) b.h = Math.max(30, b.h + [-20, -10, 10, 20][Math.floor(roll() * 4)]); if (roll() > who.year) b.y += roll() < .5 ? -1 : 1; if (moves && b.m?.length) { b.m = b.m.filter(() => roll() < who.move); } if (b.k < 3 && roll() < .06) b.k = (b.k + 1) % 3; all.push(b);
  }
  return all;
}

const truthOf = (P, D) => [...P.rows, ...P.cols].map(r => isAll(r) ? null : new Set(D.all.filter(c => fits(c, r, D) === true)));
// One game. → { filled, points, wrong, left, blocked: how often the best known card for a pocket couldn't go there any more }
export function play(P0, D, who, roll, { hand = 12, truth = truthOf(P0, D) } = {}) {
  const P = { rows: P0.rows, cols: P0.cols }, B = { ...D, all: mind(P, D, who, roll, truth) }, at = Array(9).fill(null), pt = Array(9).fill(0), tried = new Set(); let used = 0, wrong = 0, asked = 0, blocked = 0;
  Object.defineProperty(P, 'pools', { value: [], configurable: true });
  for (let i = 0; i < 9; i++) { const r = Math.floor(i / 3), j = i % 3, rule = P.cols[j]; P.pools[i] = B.all.filter(b => b.yes[r] && b.yes[3 + j] && (!isAll(rule) || (!rel(rule).gap?.(b) && rel(rule).fit([0, 1, 2].map(k => k === r ? b : null), rule[1], D)))); }
  while (used < hand && at.includes(null)) {
    // The pocket they see the fewest cards for comes first.
    let best = null; for (let i = 0; i < 9; i++) if (!at[i]) { const o = open(P, B, at, i).filter(b => !tried.has(`${i}:${b.i}`)); if (o.length && (!best || o.length < best.o.length)) best = { i, o }; }
    if (!best) break;
    best.o.sort((a, b) => roll() < .5 ? (who.seeks > roll() ? a.v - b.v : b.v - a.v) : roll() - .5); const b = best.o[0], c = b.was, top = P.pools[best.i].reduce((a, x) => x.v > a.v ? x : a, P.pools[best.i][0]);
    asked++; if (top && !open(P, B, at, best.i).includes(top)) blocked++;
    used++; tried.add(`${best.i}:${c.i}`); const real = at.map(x => x?.was ?? null), t = test(P, D, real, best.i, c);
    if (t.ok) { at[best.i] = Object.assign(b, { a: c.a, h: c.h, y: c.y, m: c.m, k: c.k }); pt[best.i] = points(P0, D, best.i, c); } else if (t.free) used--; else { wrong++; Object.assign(b, { a: c.a, h: c.h, y: c.y, m: c.m, k: c.k }); }
  }
  return { filled: at.filter(Boolean).length, points: pt.reduce((a, b) => a + b, 0), wrong, left: hand - used, blocked: blocked / Math.max(1, asked) };
}
// The average of many games of each of them.
export function measure(P, D, runs = 12, who = Object.keys(PEOPLE)) {
  const truth = truthOf(P, D); for (let i = 0; i < 9; i++) pool(P, D, i);
  return Object.fromEntries(who.map(n => { const l = Array.from({ length: runs }, (_, k) => play(P, D, PEOPLE[n], dice(k * 7919 + 17), { truth })), mean = f => +(l.reduce((a, x) => a + f(x), 0) / runs).toFixed(2); return [n, { filled: mean(x => x.filled), points: mean(x => x.points), wrong: mean(x => x.wrong), blocked: mean(x => x.blocked) }]; }));
}
