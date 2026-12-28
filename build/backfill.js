// Once and never again: the prices of the past, from tcgcsv.com's archive of daily prices, for site/prices/ (past.js).
// GitHub runs it a few times a day until it has them all, ten at a time, the newest first, and the site shows what's there after every run (.github/workflows/past.yml). It needs 7z, which the machines there have.   node build/backfill.js [the most archives to fetch this time]
// tcgcsv.com gives these away and pays for every download. So: one archive a week and every day of the last month instead of all of them, one at a time with a rest in between, and none of them twice.
// What has been taken out of an archive stays in cache/backfill/ (the workflow keeps that folder between runs), so a run that breaks off goes on where it stopped.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { DAY, load, save } from './net.js';
import { byDay, dayOf, join, read, SO_FAR, tableOf, write } from './past.js';

const AGENT = 'binder-site/1.0 (Pokemon card binder planner; one old price archive a week, each fetched once)', FEED = 'https://tcgcsv.com/archive/tcgplayer', CATEGORY = 3;
const PAUSE = 90_000; // ms between downloads. tcgcsv.com/docs: all archives once is fine, but whoever is too fast gets nothing for ten minutes. It said so after 17 in 80 seconds, and after 12 in three minutes
const PATIENCE = 3; // runs in a row that get "too many" as their first answer, before somebody should look
const LATER = 3; // days to look at when Thursday has no archive, Thursday included
const WEEK_OF = 8, MONTH_OF = 31; // days before today whose prices are fetched one by one: enough for a week's line first, and for a month's
const LEAST = 15_000; // printings with a price on any day since 2024, and by far
const middle = list => list.sort((a, b) => a - b)[list.length >> 1];

// What's wrong with a day's prices beside those of the week after it (or before it): half an archive, or everything many times higher or lower.
export function wrong(table, before) {
  const n = table.of.size, was = before?.of.size;
  if (n < LEAST) return `only ${n} prices`;
  if (was && n < was * 0.8) return `only ${n} prices, and ${was} on the day next to it`;
  const moves = before ? [...table.of].filter(([id]) => before.of.has(id)).map(([id, [v]]) => v / before.of.get(id)[0]) : [];
  return moves.length && !(middle(moves) < 1.5 && middle(moves) > 1 / 1.5) ? 'prices far from those of the day next to it' : null;
}

// The unpacked archive has a file for each group: 2024-02-08/3/604/prices
export function readDay(folder, day) {
  const at = path.join(folder, day, String(CATEGORY)), rows = [];
  for (const gid of fs.existsSync(at) ? fs.readdirSync(at).sort((a, b) => a - b) : []) {
    const { results } = JSON.parse(fs.readFileSync(path.join(at, gid, 'prices'), 'utf8'));
    for (const r of results ?? []) {
      if (!Number.isInteger(r.productId) || typeof r.subTypeName !== 'string' || ![r.lowPrice, r.marketPrice].every(n => n == null || typeof n === 'number')) throw new Error(`${day}/${CATEGORY}/${gid}: not the format it used to be`);
      rows.push([r.productId, r.subTypeName, r.lowPrice || null, r.midPrice || null, r.marketPrice || null]);
    }
  }
  return tableOf(day, rows);
}

// The archive of a day. null: there is none.
async function download(day, { feed = FEED, rest }) {
  for (let attempt = 1; ; attempt++) {
    let status = 0, why;
    try {
      const res = await fetch(`${feed}/prices-${day}.ppmd.7z`, { headers: { 'user-agent': AGENT }, signal: AbortSignal.timeout(120_000) }); status = res.status;
      if (status === 404) return null;
      if (res.ok) return Buffer.from(await res.arrayBuffer());
      why = `HTTP ${status}`;
    } catch (e) { why = e.message; }
    // "Too many" or "not you" is an answer: no more questions in this run.
    if (status === 403 || status === 429 || attempt === 3) throw Object.assign(new Error(`${day}: ${why}`), { slow: status === 429 });
    await rest(attempt * 20_000);
  }
}
const sevenZip = (folder, file, day) => execFileSync('7z', ['x', '-y', `-o${folder}`, file, `${day}/${CATEGORY}/*`], { stdio: ['ignore', 'ignore', 'pipe'] });

// → { done, points, days, gaps, fetched }. points: one day a week, without a hole up to the newest. days: the last month's. today: only the days before it have an archive for sure. most: how many may be fetched.
export async function gather({ root, work = path.join(root, 'cache/backfill'), most = Infinity, today = new Date().toISOString().slice(0, 10), get = download, unpack = sevenZip, feed, pause = PAUSE, near = WEEK_OF, month = MONTH_OF, log = console.log }) {
  const rest = ms => new Promise(ok => setTimeout(ok, pause && ms)), slow = path.join(work, 'slow.json'), missing = path.join(work, 'none.json'), none = load(missing) ?? {}, points = [], days = [], gaps = [];
  let fetched = 0, row = 0;
  fs.mkdirSync(work, { recursive: true });

  // The prices of a day: from an earlier run, or from its archive. null: there is no archive. undefined: it would be one too many for this run.
  async function pricesOf(day) {
    const kept = path.join(work, `${day}.txt.gz`), file = path.join(work, `${day}.7z`);
    if (fs.existsSync(kept)) return read(gunzipSync(fs.readFileSync(kept)).toString());
    const again = fs.existsSync(file);
    if (!again) {
      if (fetched >= most) return undefined;
      if (fetched) await rest(pause);
      let data; try { data = await get(day, { feed, rest }); } catch (e) {
        // Too fast: what's there is kept, and the next run goes on. Turned away again and again without getting anything isn't that anymore.
        const row = fetched ? 1 : (load(slow)?.row ?? 0) + 1; if (e.slow) save(slow, { row }); if (!e.slow || row >= PATIENCE) throw e;
        log(`${e.message}, so the rest has to wait for the next run`); return undefined;
      }
      fetched++; fs.rmSync(slow, { force: true });
      if (!data) { none[day] = 'no archive'; save(missing, none); log(`${day}: no archive`); return null; }
      fs.writeFileSync(file, data);
    }
    // An archive that can't be read stays and the run stops, because something is probably wrong here. If it can't be read the next time either, that day is left out.
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'past-'));
    try {
      unpack(folder, file, day); const table = readDay(folder, day); if (!table.of.size) throw new Error('nothing in it');
      fs.writeFileSync(kept, gzipSync(write(table))); fs.rmSync(file); log(`${day}: ${table.of.size} prices`); return table;
    } catch (e) {
      if (!again) throw new Error(`the archive of ${day} can’t be read: ${(e.stderr?.toString().match(/ERROR.*/)?.[0] ?? e.message).split('\n')[0]}`);
      none[day] = 'can’t be read'; save(missing, none); fs.rmSync(file); log(`${day}: can’t be read, left out`); return null;
    } finally { fs.rmSync(folder, { recursive: true, force: true }); }
  }

  // A day's prices, if they fit the ones next to them. undefined: not in this run. null: there are none that can be used.
  let beside = null, odd = null;
  async function fitting(day) {
    if (none[day]) return null;
    const table = await pricesOf(day); if (!table) return table;
    // Two days in a row that look the same are right, however odd they are.
    const why = wrong(table, beside); if (why && !(odd && !wrong(table, odd))) { odd = table; log(`${day}: left out, ${why}`); return null; }
    odd = null; return beside = table;
  }
  const back = n => new Date(Date.parse(today) - n * DAY).toISOString().slice(0, 10), result = done => ({ done, points, days, gaps, fetched });
  // The last days before the others, from … to days ago. false: not all of them in this run.
  async function single(from, to) { for (let n = from; n <= to; n++) { const table = await fitting(back(n)); if (table === undefined) return false; if (table) days.unshift(table); } return true; }

  // The newest first: the site shows a week, then a month and so on, as soon as they're there.
  if (!await single(1, near)) return result(false);
  const closest = beside, list = []; beside = odd = null; for (let week = 0; dayOf(week) < today; week++) list.unshift(week);
  weeks: for (const week of list) {
    for (let i = 0; i < LATER; i++) {
      const day = new Date(Date.parse(dayOf(week)) + i * DAY).toISOString().slice(0, 10); if (day >= today) continue weeks; // this week isn't over
      const table = await fitting(day); if (table === undefined) return result(false);
      if (table) { points.unshift(table); row = 0; continue weeks; }
    }
    gaps.unshift(dayOf(week)); if (++row === 3) throw new Error(`nothing usable for three weeks in a row, back to ${dayOf(week)}`);
  }
  // And the rest of the last month, for which one day a week had to do until now.
  beside = closest; odd = null; return result(await single(near + 1, month));
}

// What's there so far, for the builds of the site until it's all in the project (past.js).
export function soFar({ points, days }) {
  return Object.fromEntries([[SO_FAR.weeks, points], [SO_FAR.days, days, byDay]].filter(x => x[1].length).map(([f, tables, same]) => [f, gzipSync(write(join(tables, same)))]));
}

// One file for each year. → { 'site/prices/2024.txt.gz': Buffer }
export function yearly(points) {
  const all = join(points), years = Map.groupBy(all.days.map((d, i) => i), i => all.days[i].slice(0, 4));
  return Object.fromEntries([...years].map(([year, at]) => [`site/prices/${year}.txt.gz`, gzipSync(write({ days: at.map(i => all.days[i]), of: new Map([...all.of].map(([id, v]) => [id, at.map(i => v[i])]).filter(r => r[1].some(v => v !== null))) }), { level: 9 })]));
}

if (process.argv[1] === import.meta.filename) {
  const root = path.resolve(import.meta.dirname, '..'), tell = (file, text) => process.env[file] && fs.appendFileSync(process.env[file], `${text}\n`), there = path.join(root, 'site/prices'), today = process.env.DAY || new Date().toISOString().slice(0, 10);
  if (fs.existsSync(there) && fs.readdirSync(there).some(f => /^\d{4}\.txt\.gz$/.test(f))) { console.log('The past is in the project already. There’s nothing to do.'); process.exit(); }
  try {
    const { done, points, days, gaps, fetched } = await gather({ root, today, most: +(process.argv[2] || Infinity), feed: process.env.FEED }), said = [`${fetched} archives asked for in this run, ${points.length} weeks${points.length ? ` back to ${points[0].days[0]}` : ''} and ${days.length} single days are there${gaps.length ? `. Without prices: ${gaps.join(', ')}` : ''}.`];
    for (const [f, data] of Object.entries(soFar({ points, days }))) fs.writeFileSync(path.join(root, 'cache/backfill', f), data);
    if (fetched || done) tell('GITHUB_OUTPUT', 'news=true');
    if (done && points.length) {
      for (const [f, data] of Object.entries(yearly(points))) { fs.mkdirSync(there, { recursive: true }); fs.writeFileSync(path.join(root, f), data); said.push(`- ${f}: ${(data.length / 1e6).toFixed(1)} MB`); }
      const last = points.at(-1).of, first = points[0].of; said.push(`${first.size.toLocaleString('en-US')} prices on ${points[0].days[0]}, ${last.size.toLocaleString('en-US')} on ${points.at(-1).days[0]}.`);
      tell('GITHUB_OUTPUT', `done=true\nday=${today}`);
    } else said.push('Not all of them yet: the next run goes on.');
    console.log(said.join('\n')); tell('GITHUB_STEP_SUMMARY', said.join('\n'));
  } catch (e) { tell('GITHUB_STEP_SUMMARY', `Stopped: ${e.message}\n\nWhat was fetched is kept. Look at the reason first, then run it again.`); console.error(e.message); process.exitCode = 1; }
}
