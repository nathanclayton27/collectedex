// What cards cost in the past: a market price for every printing on one day of each week, since tcgcsv.com's archive began, and on every day of the last month.
//   site/prices/2024.txt.gz …     the years from the archive, made once (backfill.js)
//   site/prices/2027-01.txt.gz …  the weeks the daily builds have collected, added once a month (keep.js)
// A file there never changes once it's in the project, so the project only grows by what's new.
// Weeks that aren't in one yet are in cache/weeks.txt, and at api/weeks.txt on the site for a build that has lost its cache. The single days are only there: cache/days.txt and api/days.txt.
// While the archive is still being fetched, what's there so far is in cache/backfill/ (backfill.js).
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
const FRESH = 7, HALF = 27, MONTH = 31, RECENT = 38; // days; weekly points that half a year needs; days that are kept one by one; days in the file for a week and a month: one weekly point more than a month, at any time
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

// Several tables as one. Of two with the same week, the first one counts, or with same = byDay of two with the same day.
export const byDay = day => day;
export function join(tables, same = weekOf) {
  const from = new Map(); // week or day → [table, column]
  for (const t of tables) t.days.forEach((d, i) => { if (!from.has(same(d))) from.set(same(d), [t, i]); });
  const columns = [...from.values()].sort(([t, i], [u, k]) => t.days[i] < u.days[k] ? -1 : 1), of = new Map();
  columns.forEach(([t, i], at) => { for (const [id, values] of t.of) { const v = values[i]; if (v === null) continue; if (!of.has(id)) of.set(id, Array(columns.length).fill(null)); of.get(id)[at] = v; } });
  return { days: columns.map(([t, i]) => t.days[i]), of };
}

// ---------- Collecting ----------

// Everything there is: { all, weeks, days, notes }. all: one day a week. weeks: only what isn't in the project yet. days: the last month, day by day. No file has to be there, and one that can't be read is left out and reported.
export async function loadPast({ root, dir, online = null, log = console.log }) {
  const folder = path.join(root, 'site/prices'), kept = [], notes = [];
  for (const f of fs.existsSync(folder) ? fs.readdirSync(folder).filter(f => f.endsWith('.txt.gz')).sort() : []) {
    try { kept.push(read(gunzipSync(fs.readFileSync(path.join(folder, f))).toString())); } catch (e) { notes.push(`site/prices/${f} can’t be read, so the lines of past prices have a gap: ${e.message}`); }
  }
  const newest = async f => {
    try {
      const file = path.join(dir, f); if (fs.existsSync(file)) return read(fs.readFileSync(file, 'utf8'));
      if (online) { const res = await ask(`${online}api/${f}`, { tries: 2 }); if (res.ok && res.body) return read(res.body); }
    } catch (e) { log(`the newest past prices are lost (${f}): ${e.message}`); }
    return nothing();
  };
  const soFar = f => { const file = path.join(dir, 'backfill', f); try { return fs.existsSync(file) ? read(gunzipSync(fs.readFileSync(file)).toString()) : nothing(); } catch (e) { log(`${f} from the archive can’t be read: ${e.message}`); return nothing(); } };
  const mine = await newest('weeks.txt'), days = join([await newest('days.txt'), soFar(SO_FAR.days)], byDay);
  const saved = new Set(kept.flatMap(t => t.days.map(weekOf))), weeks = only(mine, d => !saved.has(weekOf(d)));
  return { all: join([...kept, soFar(SO_FAR.weeks), weeks]), weeks, days, notes };
}
export const SO_FAR = { weeks: 'weeks-so-far.txt.gz', days: 'days-so-far.txt.gz' };
// Some of a table's days, and the printings that had a price on one of them.
const only = ({ days, of }, fits) => { const stay = days.map((d, i) => i).filter(i => fits(days[i])); return stay.length === days.length ? { days, of } : { days: stay.map(i => days[i]), of: new Map([...of].map(([id, v]) => [id, stay.map(i => v[i])]).filter(r => r[1].some(v => v !== null))) }; };
const since = (table, days) => { const from = Date.parse(table.days.at(-1)) - days * DAY; return only(table, d => Date.parse(d) > from); };

// Today's prices go in with the last month's, and once a week with all the others: on Thursday, or on the first day after it with a good build. cache: from prices.js.
export function addToday({ past, cache, dir }) {
  const day = cache.updated?.slice(0, 10), week = day && weekOf(day) >= 0 && !past.all.days.some(d => weekOf(d) === weekOf(day));
  if (week || day && !past.days.days.includes(day)) {
    // Not the prices of a group that hasn't answered for a week.
    const rows = Object.values(cache.groups).filter(g => Date.parse(day) - Date.parse(g.asOf.slice(0, 10)) < FRESH * DAY).flatMap(g => g.rows);
    if (rows.length) { const now = tableOf(day, rows); past = { ...past, days: join([past.days, now], byDay), ...(week && { weeks: join([past.weeks, now]), all: join([past.all, now]) }) }; }
  }
  past = { ...past, days: since(past.days, MONTH) }; fs.mkdirSync(dir, { recursive: true });
  for (const f of ['weeks', 'days']) { const file = path.join(dir, `${f}.txt`); if (past[f].days.length) fs.writeFileSync(file, write(past[f])); else fs.rmSync(file, { force: true }); }
  return past;
}

// ---------- For the pages ----------

const lines = (days, rows) => ({ days, of: rows.map(([id, values]) => `${id} ${rowOf(values)}`).join('\n') });

// data/past/<group>.json: what a card's details need, one for every group, also when there's nothing in it yet. The last month has every day, the time before it one day a week.
// data/past/all-0.json to all-3.json: every card, for the worth of a large collection: the last month day by day, the last half year, the half before it, and every fourth week of the time before that.
// There a week without a price has the last one before it. In the groups' files it's a gap.
// A slip at TCGplayer: a price five times off for a week or two, with the same one before and after. It counts as no price, or it would be the lowest ever, and a dip in someone's whole collection.
// The archive (api/, site/history) keeps it. values in cents, null for none. The newest price is never a slip: nobody knows yet what comes after it.
const OFF = 5, SAME = 1.25, SLIP = 10 * DAY, SMALL = 500;
export function steady(days, values) {
  const at = values.flatMap((v, i) => v > 0 ? [i] : []); let out = values;
  for (let k = 1; k < at.length - 1; k++) {
    const before = values[at[k - 1]], off = i => values[i] < before / OFF || values[i] > before * OFF; let j = k;
    while (j < at.length && off(at[j]) && Date.parse(days[at[j]]) - Date.parse(days[at[k]]) <= SLIP) j++;
    const after = values[at[j]]; if (j === k || !after || off(at[j]) || Math.max(before, after) > SAME * Math.min(before, after) || Math.max(before, values[at[k]]) < SMALL) continue;
    if (out === values) out = [...values]; for (; k < j; k++) out[at[k]] = null;
  }
  return out;
}
export function pastFiles({ pockets, past: { all: weeks, days: single = nothing() } }) {
  const { days, of } = join([single, weeks], byDay), files = {}, groups = new Map(), every = [], seen = new Set();
  for (const p of pockets) {
    if (!groups.has(p.gid)) groups.set(p.gid, []);
    // A price that isn't TCGplayer's market price has no past here.
    const found = !seen.has(p.id) && !p.saved && of.get(p.id), values = found && steady(days, found); seen.add(p.id);
    if (values) { groups.get(p.gid).push([p.id, values]); every.push([p.id, values]); }
  }
  for (const [gid, rows] of groups) {
    const first = Math.min(...rows.map(r => r[1].findIndex(v => v !== null)));
    files[`data/past/${gid}.json`] = rows.length ? lines(days.slice(first), rows.map(([id, v]) => [id, v.slice(first)])) : lines([], []);
  }
  const held = every.map(([id, values]) => { let last = null; return [id, values.map(v => last = v ?? last)]; }), weekly = new Set(weeks.days), all = days.map((_, i) => i).filter(i => weekly.has(days[i])), recent = Date.parse(days.at(-1)) - RECENT * DAY;
  const parts = [days.map((_, i) => i).filter(i => Date.parse(days[i]) > recent), all.slice(-HALF), all.slice(-2 * HALF, -HALF), all.slice(0, -2 * HALF).filter((_, i) => i % 4 === 0)];
  parts.forEach((at, i) => { files[`data/past/all-${i}.json`] = { ...lines(at.map(k => days[k]), held.map(([id, v]) => [id, at.map(k => v[k])]).filter(r => r[1].some(v => v !== null))), ...(i === 1 && { from: days[0] ?? null }) }; });
  return files;
}
