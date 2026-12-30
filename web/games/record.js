// What's kept of the games in this browser, and in the account of someone who's signed in (sync.js), all of it under one key: { first: FIRST, "<slug>": { r: { "<day>": [points, tries, flags] }, k: { "<day>": state }, h: 1 } }
// r: the results, flags 1: played on its own day, 2: won. k: games as they stand, the last ones only. h: "How it works" has been read. Whatever else is in there is left out: an older or a newer version of the site, or somebody's own hand.
export const FIRST = 20781, KEY = 'binder-games'; // November 24, 2026, as days since 1970: day 0. The games came online on December 29, so everybody has five weeks of earlier rounds.
const BEFORE = 20816; // day 0 in what was saved on the first evening, without a "first"
const STATES = 40, LONG = 6000;

// The player's own day, by the clock on their wall.
export const dayAt = (ms, behind) => Math.max(0, Math.floor((ms - behind * 6e4) / 864e5) - FIRST);
export const today = () => { const d = new Date(); return dayAt(d.getTime(), d.getTimezoneOffset()); };
export const dateOf = day => new Date((FIRST + day) * 864e5); // read it as UTC

const plain = x => x && typeof x === 'object' && !Array.isArray(x), days = (o, fits, by) => Object.fromEntries(plain(o) ? Object.entries(o).filter(([d, v]) => /^\d{1,5}$/.test(d) && +d + by >= 0 && fits(v)).map(([d, v]) => [+d + by, v]) : []);
const result = v => Array.isArray(v) && v.length === 3 && v.every(n => Number.isFinite(n)) && v[2] >= 0 && v[2] < 4;
export function read(text) {
  let o; try { o = JSON.parse(text); } catch {} const out = { first: FIRST }; if (!plain(o)) return out; const by = (Number.isInteger(o.first) ? o.first : BEFORE) - FIRST;
  for (const [slug, g] of Object.entries(o)) if (/^[a-z][a-z-]{1,40}$/.test(slug) && plain(g)) out[slug] = { r: days(g.r, result, by), k: days(g.k, v => plain(v) || Array.isArray(v), by), ...(g.h && { h: 1 }) };
  return out;
}
const of = (all, slug) => all[slug] ??= { r: {}, k: {} };
// A state is kept for the last games someone had open. The ones of days that aren't finished go last.
export function withState(all, slug, day, state) {
  const g = of(all, slug); delete g.k[day]; if (state == null || JSON.stringify(state).length > LONG) return all; g.k[day] = state;
  trim(g, day); return all;
}
function trim(g, day) { const l = Object.keys(g.k).filter(d => +d !== day).sort((a, b) => (b in g.r) - (a in g.r) || a - b); while (Object.keys(g.k).length > STATES) delete g.k[l.shift()]; }
// The first result of a day counts.
export function withResult(all, slug, day, { points = 0, tries = 0, won = false }, now) { const g = of(all, slug); g.r[day] ??= [+(+points).toFixed(2) || 0, Math.round(tries) || 0, (day === now ? 1 : 0) + (won ? 2 : 0)]; return all; }
export const withRead = (all, slug) => { of(all, slug).h = 1; return all; };

// Two devices' games as one (sync.js). last: what the account had when they matched before, mine: this browser's, theirs: the account's. What's on one side only and wasn't there before is new; what was there before has been taken out on the other.
// A result never changes, so the one the account already has counts. Where both sides went on with the same round, the one that's finished does, else the one that went further.
export const gamesIn = text => { const o = read(text); return Object.keys(o).length > 1 ? o : {}; };
export function mergeGames(last, mine, theirs) {
  const L = plain(last) ? last : null, M = plain(mine) ? mine : {}, T = plain(theirs) ? theirs : {}, same = (a, b) => JSON.stringify(a) === JSON.stringify(b), out = {};
  for (const slug of new Set([...Object.keys(M), ...Object.keys(T)])) {
    if (slug === 'first') continue; const m = M[slug] ?? {}, t = T[slug] ?? {}, l = L?.[slug] ?? {}, both = (k, which) => { const a = m[k] ?? {}, b = t[k] ?? {}, was = l[k] ?? {}, o = {}; for (const d of new Set([...Object.keys(a), ...Object.keys(b)])) { const v = !(d in b) ? same(a[d], was[d]) ? null : a[d] : !(d in a) ? same(b[d], was[d]) ? null : b[d] : same(a[d], b[d]) ? b[d] : which(a[d], b[d], was[d], d); if (v !== null) o[d] = v; } return o; };
    const g = out[slug] = { r: both('r', (a, b) => b), k: both('k', (a, b, was, d) => same(a, was) ? b : same(b, was) ? a : (d in (m.r ?? {})) !== (d in (t.r ?? {})) ? d in (m.r ?? {}) ? a : b : JSON.stringify(a).length > JSON.stringify(b).length ? a : b), ...((m.h || t.h) && { h: 1 }) }; trim(g);
  }
  return Object.keys(out).length ? { first: FIRST, ...out } : {};
}

// How many, the best, and how many days in a row up to today, or to yesterday while today's is still open. Days that were played later don't count for the row.
export function record(g, now) {
  const r = g?.r ?? {}, l = Object.entries(r), on = d => (r[d]?.[2] ?? 0) & 1; let row = 0; for (let d = on(now) ? now : now - 1; on(d); d--) row++;
  return { played: l.length, best: l.length ? Math.max(...l.map(([, v]) => v[0])) : null, row };
}
