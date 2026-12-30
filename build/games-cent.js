// "Not a cent over" (web/games/cent.js): twelve cards without prices, up to five of them, as close to an amount as possible.
//
// How a day stays the same for everyone and for good, though prices change every morning:
// 1. Which twelve cards a day has is made ahead: site/games/cent.json, 60 weeks. After the last one the same cards come again, with the prices of that time.
// 2. What they cost is settled a whole week at a time, 12 days before it begins, with the market prices of one day (the weekly ones the build keeps anyway, past.js). The amount follows from them: a round one that five cards or fewer can reach to within half a percent.
// 3. What's settled is never worked out again. It goes into cache/cent.json, onto the site (api/cent.json) for a build that has lost its cache, and once a month into the project (site/games/cent-prices.json, keep.js). The first of these that has a week is right.
// 12 days, because a build that finds too little waits a week before it's published anyway. If the prices of that day never came, the last ones before it count.
//
// More weeks: node build/games-cent-plan.js 60 [folder with a build] writes site/games/cent.json new. Weeks that are settled in the project already keep their cards.
import fs from 'node:fs';
import path from 'node:path';
import { load, save } from './net.js';
import { dayOf, weekOf } from './past.js';

const ROOT = path.resolve(import.meta.dirname, '..'), DAY = 864e5, FIRST = '2026-11-24', WEEK = 7;
export const MOST = 5, CARDS = 12, PARTS = [.02, .045, .07, .1, .13, .17, .22, .28, .35, .44, .58, .8]; // what each of the twelve costs, as a part of the amount
const ROUND = [10, 12, 15, 18, 20, 25, 30, 35, 40, 45, 50, 60, 70, 75, 80, 90, 100, 110, 120, 125, 130, 140, 150, 160, 175, 180, 200, 225, 250, 275, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800, 900, 1000, 1100, 1200, 1250, 1300, 1400, 1500, 1750, 2000, 2500, 3000, 4000, 5000];
const mean = l => Math.exp(l.reduce((a, x) => a + Math.log(x), 0) / l.length), MIDDLE = mean(PARTS);

// Every way to lay down one to five of twelve.
export const WAYS = []; (function go(s, at) { if (s.length) WAYS.push(s); if (s.length < MOST) for (let i = at; i < CARDS; i++) go([...s, i], i + 1); })([], 0);
export const sum = (cents, way) => way.reduce((a, i) => a + cents[i], 0);
// cents: what the twelve cost. The best way that isn't over top cents; of two that are equal, the one with fewer cards.
export function best(cents, top) { let b = null, v = 0; for (const w of WAYS) { const s = sum(cents, w); if (s <= top && (s > v || s === v && w.length < b?.length)) { v = s; b = w; } } return { way: b, sum: v }; }
// The amount for these prices, in dollars: the round one nearest to what fits them that can be reached with three cards or more to within half a percent.
export function amount(cents) {
  const fits = mean(cents) / MIDDLE / 100, far = t => Math.abs(Math.log(t / fits)), l = ROUND.map(t => [t, best(cents, t * 100)]).filter(([t, b]) => b.way && far(t) < .5).sort((a, b) => far(a[0]) - far(b[0]));
  const good = l.find(([t, b]) => b.sum >= t * 99.5 && b.way.length > 2) ?? l.sort((a, b) => b[1].sum / b[0] - a[1].sum / a[0])[0]; return good && { T: good[0], best: good[1].way };
}

// Whether people who know the card would believe its market price. list: [the cheapest copy for sale, a typical one]. Cards that rarely sell can have a price from long ago.
export const fair = (dollars, [low, mid] = []) => !(low && dollars < low * .7) && !(mid && (dollars < mid * .25 || dollars > mid * 1.8 && dollars > (low || 0) * 2.2));
// One day: ids are its twelve cards and a few more, for when one has no price, or one that's hard to believe. → what the page gets
export function settle(ids, cost, sure = () => true) {
  const there = ids.filter(id => cost(id) > 0), take = new Set([...there.filter(sure), ...there.filter(id => !sure(id))].slice(0, CARDS)), cards = there.filter(id => take.has(id)); if (cards.length < CARDS) return null; const cents = cards.map(cost), a = amount(cents); return a && { T: a.T, best: a.best, cards, cents };
}
const firstOf = week => new Date(Date.parse(FIRST) + week * WEEK * DAY).toISOString().slice(0, 10);
// plan: the days of cent.json. known: { "<week>": { from, days } }. all: the weekly prices, { days, of }. asOf: the day of the newest prices. → known, with every week that can be settled by now
export function settled({ plan, known = {}, all, asOf, sure, log = () => {} }) {
  const out = { ...known }; if (plan.length < WEEK) return out;
  for (let k = 0; ; k++) {
    if (out[k]) continue; const first = firstOf(k), want = weekOf(first) - 1; let at = all.days.findIndex(d => weekOf(d) === want);
    if (at < 0) { const late = all.days.some(d => weekOf(d) > want) || asOf >= dayOf(want + 1); if (!late) break; at = all.days.findLastIndex(d => weekOf(d) < want); if (at < 0) at = all.days.findIndex(d => weekOf(d) > want); if (at < 0) break; }
    const cost = id => { const v = all.of.get(id); if (!v) return null; for (let i = at; i >= 0; i--) if (v[i] != null) return v[i]; return null; }, days = [];
    for (let i = 0; i < WEEK; i++) { const n = (k * WEEK + i) % plan.length, day = settle(plan[n], cost, sure && (id => sure(id, cost(id) / 100))); if (day) days.push(day); else { log(`Not a cent over: a card of day ${k * WEEK + i + 1} has no price`); const spare = days.at(-1) ?? out[k - 1]?.days[i]; if (spare) days.push(spare); } }
    if (days.length < WEEK) break; out[k] = { from: all.days[at], days };
  }
  return out;
}
const whole = x => Array.isArray(x?.days) && x.days.length === WEEK && x.days.every(d => d.T > 0 && d.cards?.length === CARDS && d.cents?.length === CARDS && d.cents.every(c => c > 0) && Array.isArray(d.best));
export const weeksIn = o => Object.fromEntries(Object.entries(o?.weeks ?? {}).filter(([k, w]) => /^\d+$/.test(k) && whole(w)));
export const ABOUT = 'What the cards of “Not a cent over” cost, settled once for each week and never changed (build/games-cent.js). cents: the twelve prices. best: which of the cards come closest to the amount T, in dollars.';
export const text = weeks => `{\n"about":${JSON.stringify(ABOUT)},\n"weeks":{\n${Object.entries(weeks).map(([k, w]) => `${JSON.stringify(k)}:${JSON.stringify(w)}`).join(',\n')}\n}}`;

export const games = { 'not-a-cent-over': {
  async days({ stored, past, dir, online, root = ROOT, asOf, facts, log }) {
    const file = path.join(dir, 'cent.json'), mine = load(file); let there = null; if (!mine && online) try { const r = await fetch(`${online}api/cent.json`, { signal: AbortSignal.timeout(30_000) }); if (r.ok) there = await r.json(); } catch (e) { log?.(`Not a cent over: the settled weeks on the site can’t be read: ${e.message}`); }
    const lists = new Map(Object.values(facts ?? {}).flatMap(set => Object.entries(set).map(([pid, x]) => [pid, x.lm]))), known = { ...weeksIn(there), ...weeksIn(mine), ...weeksIn(load(path.join(root, 'site/games/cent-prices.json'))) }, weeks = settled({ plan: stored.map(d => d.cards), known, all: past.all, asOf: asOf ?? past.days.days.at(-1) ?? past.all.days.at(-1), sure: (id, dollars) => { const [pid, v] = id.split('-'); return fair(dollars, lists.get(pid)?.[v]); }, log }); save(file, { weeks });
    const out = []; for (let k = 0; weeks[k]; k++) out.push(...weeks[k].days); return out;
  },
  files: ({ dir }) => ({ 'api/cent.json': load(path.join(dir, 'cent.json')) }),
} };
