// Which twelve cards each day of "Not a cent over" has: made ahead, for a year and more (node build/games-cent-plan.js 60 [folder with a build]).
// A good day has cards for every age, some that cost much more than they look and some that cost much less, and is worth thinking about: players that are only made up play each one, and it's taken by how they do.
import fs from 'node:fs';
import path from 'node:path';
import { amount, CARDS, fair, MOST, PARTS, sum, WAYS, weeksIn } from './games-cent.js';
import { load } from './net.js';

// The same numbers for the same words.
function chance(seed) { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; let s = h || 1; return () => { s = s + 0x6D2B79F5 >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gauss = R => Math.sqrt(-2 * Math.log(R() + 1e-12)) * Math.cos(6.2832 * R());
// The times somebody can have grown up with, by a card's month.
const ERAS = [200209, 200307, 200705, 201002, 201104, 201311, 201702, 202002, 202303, 202509], era = d => ERAS.findIndex(x => d < x) < 0 ? ERAS.length : ERAS.findIndex(x => d < x);
// No promos, kits, energies or sets that print older cards again: nobody can tell those by looking.
const OUT = /Promo|McDonald|POP Series|Trainer Kit|Miscell|League|Deck Excl|Battle Academy|Classic|Energies|Celebr|Rumble|Best of|Base Set 2|Legendary Collection|Evolutions$|Stadium|Exclusives|First Battle|Prize Pack|Starter Set|Call of Legends|Dragon Vault|Double Crisis|Detective|Jumbo|World Championship/;

export function pool(dist) {
  const lists = {}; for (const f of fs.readdirSync(path.join(dist, 'data/facts'))) if (/^\d+\.json$/.test(f)) for (const [pid, x] of Object.entries(JSON.parse(fs.readFileSync(path.join(dist, 'data/facts', f), 'utf8')))) lists[pid] = x.lm;
  const seen = new Set(), out = []; for (const f of fs.readdirSync(path.join(dist, 'data/sets')).sort()) for (const c of JSON.parse(fs.readFileSync(path.join(dist, 'data/sets', f), 'utf8')).cards) {
    if (seen.has(c.id) || c.sp?.length !== 1 || !c.img || OUT.test(c.set) || !(c.price >= .2) || c.odd || c.saved || c.stamp || /LEGEND|V-UNION/.test(c.name) || !/^\d+-\w+$/.test(c.id) || !fair(c.price, lists[c.pid]?.[c.id.split('-')[1]])) continue; // LEGEND: half a picture, turned
    const first = c.variant === '1st Edition' && !c.st && !c.like; if (!first && (c.vo || !['', 'Normal', 'Holo', 'Unlimited'].includes(c.variant ?? '') || c.like && !/^The scan is of a 1st/.test(c.like))) continue;
    seen.add(c.id); out.push({ id: c.id, grp: c.grp, p: c.sp[0], name: c.name, set: c.set, e: era(c.d), k: c.type, first, cents: Math.round(c.price * 100) });
  }
  // z: how far its price is from what others of its time and rarity cost
  const by = Map.groupBy(out, c => c.e + c.k); for (const l of by.values()) { const v = l.map(c => Math.log(c.cents)), a = v.reduce((x, y) => x + y) / v.length, s = Math.sqrt(v.reduce((x, y) => x + (y - a) ** 2, 0) / v.length) || 1; l.forEach((c, i) => { c.z = (v[i] - a) / s; }); }
  return out;
}

// Players: how wrong their guess of a card's price is, by its time. They lay down the card they're least sure of first and plan again after each price. → what they got, as a part of the amount; 0: over it
const WHO = { child: e => e === 0 ? .35 : 1, some: e => e >= 6 ? .2 : .55, most: () => .18 };
export function plays({ cents, T }, who, R) {
  const s = cents.map((_, i) => who(i)), kn = cents.map((c, i) => c * Math.exp(gauss(R) * s[i])), on = [], top = T * 100; let now = 0;
  for (let k = 0; k < MOST; k++) {
    let bv = -1, plan = null; for (const w of WAYS) { if (w.length < on.length || !on.every(i => w.includes(i))) continue; let v = 0, u = 0; for (const i of w) { v += kn[i]; if (!on.includes(i)) u += (kn[i] * s[i]) ** 2; } if (v <= top - .45 * Math.sqrt(u) && v > bv) { bv = v; plan = w; } }
    const rest = plan?.filter(i => !on.includes(i)) ?? []; if (!rest.length) break; const i = rest.sort((a, b) => kn[b] * s[b] - kn[a] * s[a])[0]; on.push(i); kn[i] = cents[i]; now += cents[i]; if (now > top) return 0;
  }
  return now / top;
}
// How often a player ends within 5 percent.
export const near = (day, cards, name, R, N = 60) => { let n = 0; for (let i = 0; i < N; i++) if (plays(day, k => WHO[name](cards[k].e), R) > .95) n++; return n / N; };

// From Monday to Sunday: about how much there is to spend, and how often somebody who has collected since 2016 should come within 5 percent.
const DAYS = [[25, .55], [40, .5], [60, .45], [100, .42], [160, .38], [300, .34], [1000, .3]];
export function pick({ dist, count, keep = [], avoid = new Set(), log }) {
  const all = pool(dist).filter(c => !avoid.has(c.id)), days = [], lastCard = new Map(), lastMon = new Map(), told = []; log(`${all.length} cards to choose from`);
  for (let d = 0; d < count; d++) {
    if (keep[d]) { days.push(keep[d]); for (const id of keep[d].cards) { const c = all.find(x => x.id === id); if (c) { lastCard.set(c.grp, d); lastMon.set(c.p, d); } } continue; }
    const [about, want] = DAYS[(d + 1) % 7], R = chance(`not a cent over ${d}`), found = []; // day 0 is a Tuesday
    const fits = (part, T, l, w) => { const c = all.filter(c => Math.abs(Math.log(c.cents / 100 / (part * T))) < w && !(d - lastCard.get(c.grp) < 200) && !(d - lastMon.get(c.p) < 9) && !l.some(x => x.p === c.p || x.set === c.set)); return c[Math.floor(R() * c.length)]; };
    for (let tries = 0; found.length < 9 && tries < 4000; tries++) {
      const T = about * Math.exp((R() - .5) * .5), l = []; for (const part of PARTS) { const c = fits(part, T, l, part * T > 150 ? .2 : .13); if (!c) break; l.push(c); } if (l.length < CARDS) continue;
      if (l.filter(c => c.z > .75).length < 3 || l.filter(c => c.z < -.6).length < (T < 80 ? 1 : 2) || new Set(l.map(c => c.e)).size < 6) continue;
      for (let i = CARDS - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } const cents = l.map(c => c.cents), a = amount(cents); if (!a || sum(cents, a.best) < a.T * 99.5) continue;
      const spare = [.1, .35].map(p => fits(p, T, l, .3)).filter(Boolean); if (spare.length < 2 || spare[0].p === spare[1].p) continue; found.push({ l, spare, a, cents });
    }
    if (!found.length) throw new Error(`no cards for day ${d + 1}`);
    const tried = found.map(f => ({ ...f, some: near({ ...f.a, cents: f.cents }, f.l, 'some', R) })), b = tried.sort((x, y) => Math.abs(x.some - want) - Math.abs(y.some - want))[0];
    for (const c of b.l) { lastCard.set(c.grp, d); lastMon.set(c.p, d); } days.push({ cards: [...b.l, ...b.spare].map(c => c.id) }); told.push({ d, T: b.a.T, n: b.a.best.length, some: b.some });
    if (d % 70 === 69) log(`${d + 1} days`);
  }
  for (let w = 0; w < 7; w++) { const l = told.filter(t => (t.d + 1) % 7 === w); if (l.length) log(`${'Mon Tue Wed Thu Fri Sat Sun'.split(' ')[w]}: $${Math.min(...l.map(t => t.T))} to $${Math.max(...l.map(t => t.T))}, within 5 % for someone who has collected since 2016: ${Math.round(l.reduce((a, t) => a + t.some, 0) / l.length * 100)} % of the games`); }
  return days;
}

if (process.argv[1] === import.meta.filename) {
  const root = path.resolve(import.meta.dirname, '..'), [weeks = 60, dist = path.join(root, 'dist')] = process.argv.slice(2), was = load(path.join(root, 'site/games/cent.json'))?.days ?? [], settled = Object.keys(weeksIn(load(path.join(root, 'site/games/cent-prices.json')))).length * 7;
  const days = pick({ dist, count: weeks * 7, keep: was.slice(0, settled), log: console.log });
  fs.writeFileSync(path.join(root, 'site/games/cent.json'), `{"about":"The cards of “Not a cent over”, one line a day from November 24, 2026 on: twelve, and two more for when one has no price. Made by node build/games-cent-plan.js.","days":[\n${days.map(d => JSON.stringify(d)).join(',\n')}\n]}\n`); console.log(`${days.length} days`);
}
