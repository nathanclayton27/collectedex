// Nine pockets: a card for each rule of a page that shows what it means, and is no answer anywhere on that page. For a column about three cards it's three of them.
// They're kept with the pages in site/games/pockets.json: ex, one list of ids per rule, rows first. A build looks whether they still fit and finds others for those that don't (a sixth card of a Pokémon that had five). `node build/games-pockets-make.js <build> examples` puts them there.
// out: examples that could be put in all the same. The first card of a column about three is nearly always right, and a few rules fit nothing but answers. They're taken out of the page: they can't be put in and aren't counted (pool() and test() in pockets-rules.js).
import { fits, isAll, meets, ONE, open, plain, REGION, rel, STAGES, TYPE, when } from '../web/games/pockets-rules.js';

const none = () => Array(9).fill(null), rulesOf = P => [...P.rows, ...P.cols], TOP = 12, READ = new Set(['attack', 'text', 'power', 'number', 'body', 'artist']); // what's written on a card is easier to find on one with a frame
const seedOf = (day, l) => (day * 7919 + l * 104729 + 17) % 1009;

// Can c be an answer somewhere, or doesn't our data say? Rules about three cards ask the whole column.
function answers(P, D) {
  const sets = []; return c => { for (let i = 0; i < 9; i++) { const row = fits(c, P.rows[Math.floor(i / 3)], D); if (row === false) continue; const col = P.cols[i % 3]; if (!isAll(col)) { if (fits(c, col, D) !== false) return true; } else if (rel(col).gap?.(c) || (row === null ? true : (sets[i] ??= new Set(open(P, D, none(), i))).has(c))) return true; } return false; };
}
// Would a pocket take it, on an empty page? Even where nothing goes with it any more afterwards.
const taken = (P, D, c) => none().some((_, i) => fits(c, P.rows[Math.floor(i / 3)], D) !== false && (r => isAll(r) ? rel(r).gap?.(c) || rel(r).fit([0, 1, 2].map(k => k === Math.floor(i / 3) ? c : null), r[1], D) : fits(c, r, D) !== false)(P.cols[i % 3]));
// All cards of a rule that have a picture, the best known first.
const listOf = (D, r, has) => { const M = D.examples ??= new Map(), k = r.join(); if (!M.has(k)) M.set(k, D.all.filter(c => has(c) && fits(c, r, D) === true).sort((a, b) => b.v - a.v || a.i - b.i)); return M.get(k); };
// One of the best known, and of those one that hasn't been an example as often. uses: how often each has been one so far.
const pick = (l, seed, uses) => { const t = l.slice(0, TOP), least = Math.min(...t.map(c => uses.get(c) ?? 0)), f = t.filter(c => (uses.get(c) ?? 0) === least), c = f[seed % f.length]; return c; };

// Three that go together, from top to bottom, none of them near a rule of the page.
function three(P, D, rule, has, seed, used) {
  const R = rel(rule), v = rule[1], apart = (a, b) => a.s !== b.s && a.n !== b.n && !(a.mon && b.mon && a.sp.some(s => b.sp.includes(s))), free = D.all.filter(c => has(c) && !used.has(c) && !R.gap?.(c) && meets(P, D, c).every(x => x === false)).sort((a, b) => b.v - a.v || a.i - b.i), at = i => free.filter(c => R.fit([0, 1, 2].map(k => k === i ? c : null), v, D)), L = [0, 1, 2].map(at);
  const first = L[0].slice(0, 90), from = seed % Math.max(1, Math.min(30, first.length)); for (const a of [...first.slice(from), ...first.slice(0, from), ...L[0].slice(90, 1500)]) { let n = 0; for (const b of L[1]) { if (!apart(a, b) || !R.fit([a, b, null], v, D)) continue; const c = L[2].find(c => apart(a, c) && apart(b, c) && R.fit([a, b, c], v, D)); if (c) return [a, b, c]; if (++n > 40) break; } } return null;
}
// → { ex: [[card, …], …], out: [card, …] }. kept: what's there already, null where one is needed.
export function examples(P, D, { day = 0, has = () => true, kept = [], uses = new Map() } = {}) {
  const is = answers(P, D), ex = [], used = new Set(kept.flat().filter(Boolean));
  rulesOf(P).forEach((r, l) => {
    if (kept[l]) { ex[l] = kept[l]; return; } const seed = seedOf(day, l); if (isAll(r)) { ex[l] = three(P, D, r, has, seed, used) ?? []; ex[l].forEach(c => used.add(c)); return; }
    const all = listOf(D, r, has).filter(c => !used.has(c)), clear = all.filter(c => !c.full && c.k !== 8), l1 = READ.has(ONE[r[0]].topic) && clear.length >= TOP ? [...clear, ...all.filter(c => !clear.includes(c))] : all, alone = c => meets(P, D, c).filter(x => x !== false).length === 1, few = f => { const o = []; for (const c of l1) if (f(c) && o.push(c) >= TOP) break; return o; };
    for (const f of [c => alone(c) && !is(c), alone, () => true]) { const o = few(f); if (o.length) { ex[l] = [pick(o, seed, uses)]; break; } } (ex[l] ??= []).forEach(c => used.add(c));
  }); for (const c of ex.flat()) uses.set(c, (uses.get(c) ?? 0) + 1); return { ex, out: outOf(P, D, ex) };
}
export const outOf = (P, D, ex) => ex.flatMap((l, i) => isAll(rulesOf(P)[i]) ? [] : l).filter(c => taken(P, D, c) || meets(P, D, c).filter(x => x !== false).length > 1);
// Does an example still do what it's for? Whether it's an answer doesn't matter here, then it's out.
export const holds = (P, D, l, cards) => { const r = rulesOf(P)[l]; return !cards?.length ? false : isAll(r) ? cards.length === 3 && rel(r).fit(cards, r[1], D) && cards.every(c => meets(P, D, c).every(x => x === false)) : fits(cards[0], r, D) === true; };

// What to say about a card, where its name, its set and its number don't show it already. flavor: the small text of the card.
const near = (s, word) => { const at = s.search(new RegExp(`\\b${word}`, 'i')), l = s.match(/[^.!?]+[.!?]*\s*/g) ?? [s]; let n = 0; const one = (l.find(x => (n += x.length) > at) ?? s).trim(); return `“${one.length > 170 ? `${one.slice(0, 166).replace(/\s+\S*$/, '')} …` : one}”`; };
const types = c => [...c.t].map(x => TYPE[x]).join(' and '), regionOf = c => REGION.find(g => c.sp[0] >= g[1] && c.sp[0] <= g[2])[0];
const SAY = {
  text: (c, v, D, flavor) => flavor ? near(flavor, v) : '', gen: c => c.sp.length === 1 ? `Number ${c.sp[0]} in the Pokédex.` : '', low: c => `${c.h} HP.`, high: c => `${c.h} HP.`, yr: c => `${when(c)}.`, age: c => `${when(c)}.`, first: c => `${when(c)}.`, duo: c => `${types(c)}.`,
  crowd: (c, v, D) => `There are ${Math.max(...c.sp.map(s => D.every.get(s)))} cards of it.`, rare: (c, v, D) => { const n = D.every.get(c.sp[0]); return n === 1 ? 'There’s only this one.' : `There are ${n} cards of it.`; }, lone: c => `The only one in ${c.y}.`, other: (c, v, D) => `It’s ${types(c)}. The first one was ${TYPE[D.first.get(c.sp[0]).t[0]]}.`,
};
const EACH = { type: types, year: c => `${c.y}`, newer: c => `${c.y}`, regions: regionOf, line: c => STAGES[c.k], sum: c => `${c.h} HP`, step: c => `Number ${c.num}` };
const ALL = { artist: l => `${l[0].a} drew all three.`, move: (l, D) => { const m = l[0].m.filter(x => l.every(c => c.m.includes(x))); return `All three know ${D.moves[m[0]]}.`; }, kin: (l, D) => { const s = Math.min(...l.map(c => c.sp[0])); return `The family of ${plain(l.find(c => c.sp[0] === s))}.`; }, sum: l => `${l.map(c => c.h).join(' + ')} = ${l.reduce((a, c) => a + c.h, 0)}` };
// → { s: a few words per card, w: one line for all three }, only what there is.
export function said(r, cards, D, flavorOf) { if (!isAll(r)) { const s = SAY[r[0]]?.(cards[0], r[1], D, r[0] === 'text' ? flavorOf(cards[0]) : ''); return s ? { s: [s] } : {}; } const k = r[0].slice(4); return { ...(EACH[k] && { s: cards.map(EACH[k]) }), ...(ALL[k] && { w: ALL[k](cards, D) }) }; }
