// What cards cost in the past: a market price for every printing on one day of each week, since tcgcsv.com's archive began.
//   site/prices/2024.txt.gz …     the years from the archive, made once (backfill.js)
//   site/prices/2027-01.txt.gz …  the weeks the daily builds have collected, added once a month (keep.js)
// A file there never changes once it's in the project, so the project only grows by what's new.
// Weeks that aren't in one yet are in cache/weeks.txt, and at api/weeks.txt on the site for a build that has lost its cache.
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { cents, valuesOf } from '../web/past.js';
import { codeOf } from './catalog.js';
import { ask, DAY } from './net.js';
import { absurd } from './prices.js';

export const FIRST = '2024-02-08', WEEK = 7 * DAY; // the archive's first day, a Thursday. Weeks count from there.
export const weekOf = day => Math.floor((Date.parse(day.slice(0, 10)) - Date.parse(FIRST)) / WEEK);
export const dayOf = week => new Date(Date.parse(FIRST) + week * WEEK).toISOString().slice(0, 10);
const FRESH = 7, HALF = 27; // days; weekly points that half a year needs
const ABOUT = '# What every printing cost at TCGplayer (market price), in cents, whole dollars from $1,000 on. The first line has the days. Then a line for each printing: its first price,\n# and for each day after that how much it changed. Nothing between two commas: no change. x: no price that day.\n';

// ---------- Tables ---------- { days: ['2024-02-08', …], of: Map of "42346-h" → [cents or null, one for each day] }

// As the site shows a card's price: whole dollars from $1,000 on.
export const nothing = () => ({ days: [], of: new Map() });
const rowOf = values => { let last = 0; return values.map(v => { if (v === null) return 'x'; const step = v - last; last = v; return step || ''; }).join(','); };

// rows: [[product, printing, low, mid, market]]
export function tableOf(day, rows) {
  const of = new Map();
  for (const [pid, subType, low, , market] of rows) if (market > 0 && !absurd({ low, market })) of.set(`${pid}-${codeOf(subType)}`, [Math.max(1, cents(market))]);
  return { days: [day.slice(0, 10)], of };
}

export const write = ({ days, of }) => `${ABOUT}${days.join(',')}\n${[...of].sort((a, b) => parseInt(a[0]) - parseInt(b[0]) || (a[0] < b[0] ? -1 : 1)).map(([id, values]) => `${id} ${rowOf(values)}`).join('\n')}\n`;

// Throws if it isn't what write() makes.
export function read(text) {
  const lines = text.split('\n').filter(l => l && l[0] !== '#'), days = lines.shift()?.split(',') ?? [], of = new Map();
  if (!days.length || days.some((d, i) => !/^\d{4}-\d\d-\d\d$/.test(d) || i && d <= days[i - 1])) throw new Error('no days, or not in order');
  for (const l of lines) {
    const [id, row] = l.split(' '), values = valuesOf(row ?? '');
    if (!/^\d+-\w+$/.test(id) || values.length !== days.length || values.some(v => v !== null && !(v > 0))) throw new Error(`not a line of prices: ${l.slice(0, 60)}`);
    of.set(id, values);
  }
  return { days, of };
}

// Several tables as one. Of two with the same week, the first one counts.
export function join(tables) {
  const from = new Map(); // week → [table, column]
  for (const t of tables) t.days.forEach((d, i) => { if (!from.has(weekOf(d))) from.set(weekOf(d), [t, i]); });
  const columns = [...from].sort((a, b) => a[0] - b[0]).map(x => x[1]), of = new Map();
  columns.forEach(([t, i], at) => { for (const [id, values] of t.of) { const v = values[i]; if (v === null) continue; if (!of.has(id)) of.set(id, Array(columns.length).fill(null)); of.get(id)[at] = v; } });
  return { days: columns.map(([t, i]) => t.days[i]), of };
}

// ---------- Collecting ----------

// Everything there is: { all, weeks, notes }. weeks: only what isn't in the project yet. No file has to be there, and one that can't be read is left out and reported.
export async function loadPast({ root, dir, online = null, log = console.log }) {
  const folder = path.join(root, 'site/prices'), file = path.join(dir, 'weeks.txt'), kept = [], notes = [];
  for (const f of fs.existsSync(folder) ? fs.readdirSync(folder).filter(f => f.endsWith('.txt.gz')).sort() : []) {
    try { kept.push(read(gunzipSync(fs.readFileSync(path.join(folder, f))).toString())); } catch (e) { notes.push(`site/prices/${f} can’t be read, so the lines of past prices have a gap: ${e.message}`); }
  }
  let mine = nothing();
  try {
    if (fs.existsSync(file)) mine = read(fs.readFileSync(file, 'utf8'));
    else if (online) { const res = await ask(`${online}api/weeks.txt`, { tries: 2 }); if (res.ok && res.body) mine = read(res.body); }
  } catch (e) { log(`the newest weeks of past prices are lost: ${e.message}`); }
  const saved = new Set(kept.flatMap(t => t.days.map(weekOf))), weeks = join([mine.days.some(d => saved.has(weekOf(d))) ? without(mine, saved) : mine]);
  return { all: join([...kept, weeks]), weeks, notes };
}
const without = ({ days, of }, gone) => { const stay = days.map((d, i) => i).filter(i => !gone.has(weekOf(days[i]))); return { days: stay.map(i => days[i]), of: new Map([...of].map(([id, v]) => [id, stay.map(i => v[i])])) }; };

// Once a week, today's prices go in with the others: on Thursday, or on the first day after it with a good build. cache: from prices.js.
export function addWeek({ past, cache, dir }) {
  const day = cache.updated?.slice(0, 10), file = path.join(dir, 'weeks.txt');
  if (day && weekOf(day) >= 0 && !past.all.days.some(d => weekOf(d) === weekOf(day))) {
    // Not the prices of a group that hasn't answered for a week.
    const rows = Object.values(cache.groups).filter(g => Date.parse(day) - Date.parse(g.asOf.slice(0, 10)) < FRESH * DAY).flatMap(g => g.rows);
    if (rows.length) { const now = tableOf(day, rows); past = { ...past, weeks: join([past.weeks, now]), all: join([past.all, now]) }; }
  }
  if (past.weeks.days.length) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, write(past.weeks)); } else fs.rmSync(file, { force: true });
  return past;
}

// ---------- For the pages ----------

const lines = (days, rows) => ({ days, of: rows.map(([id, values]) => `${id} ${rowOf(values)}`).join('\n') });

// data/past/<group>.json: what a card's details need, one for every group, also when there's nothing in it yet.
// data/past/all-1.json to all-3.json: every card, for the worth of a large collection: the last half year, the half before it, and every fourth week of the time before that.
// There a week without a price has the last one before it. In the groups' files it's a gap.
export function pastFiles({ pockets, past: { days, of } }) {
  const files = {}, groups = new Map(), every = [], seen = new Set();
  for (const p of pockets) {
    if (!groups.has(p.gid)) groups.set(p.gid, []);
    // A price that isn't TCGplayer's market price has no past here.
    const values = !seen.has(p.id) && !p.saved && of.get(p.id); seen.add(p.id);
    if (values) { groups.get(p.gid).push([p.id, values]); every.push([p.id, values]); }
  }
  for (const [gid, rows] of groups) {
    const first = Math.min(...rows.map(r => r[1].findIndex(v => v !== null)));
    files[`data/past/${gid}.json`] = rows.length ? lines(days.slice(first), rows.map(([id, v]) => [id, v.slice(first)])) : lines([], []);
  }
  const held = every.map(([id, values]) => { let last = null; return [id, values.map(v => last = v ?? last)]; }), all = days.map((_, i) => i);
  const parts = [all.slice(-HALF), all.slice(-2 * HALF, -HALF), all.slice(0, -2 * HALF).filter(i => i % 4 === 0)];
  parts.forEach((at, i) => { files[`data/past/all-${i + 1}.json`] = { ...lines(at.map(k => days[k]), held.map(([id, v]) => [id, at.map(k => v[k])]).filter(r => r[1].some(v => v !== null))), ...(i === 0 && { from: days[0] ?? null }) }; });
  return files;
}
