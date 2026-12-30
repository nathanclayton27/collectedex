// Once a month, what the builds have learned goes from the cache, which GitHub can drop, into the project itself:
//   site/facts/        artist, texts and so on of cards that came out at least two months ago
//   site/species.json  new Pokémon
//   site/twins.json    where new scans have a twin at Scrydex
//   site/masks.json    outlines found for the foil of new cards
//   site/history.json  what each set cost at that time
//   site/prices/       what every card cost, one price a week (past.js)
//   site/scan/prints.txt what the camera knows new cards by (scan.js)
//   site/games/cent-prices.json  what the cards of “Not a cent over” cost (games-cent.js)
// daily.js puts the new files together after a build (learned). In a job of its own, which may write to the project, node build/keep.js puts them in their place and the workflow commits them.
// That's also what tells GitHub this project is alive: it switches off the timer of a public project in which nothing has happened for 60 days.
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { text as centText, weeksIn } from './games-cent.js';
import { load, save } from './net.js';
import { read as readPast } from './past.js';
import { printsFile, printsFrom } from './scan.js';
import { twinsFile } from './twins.js';

const FACTS = ['artist', 'flavor', 'hp', 'types', 'sub'];
const month = now => now.toISOString().slice(0, 7);
// One entry per line, so a change is easy to read.
const lines = o => `{\n${Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}`;

export const due = ({ root, now = new Date() }) => !load(path.join(root, 'site/history.json'))?.months?.[month(now)];

// → { files: { 'site/…': text }, said: what's in them, in words }
export function learned({ root, dir = path.join(root, 'cache'), dist = path.join(root, 'dist'), now = new Date() }) {
  const site = f => load(path.join(root, 'site', f)), read = f => JSON.parse(fs.readFileSync(path.join(dist, 'data', f), 'utf8'));
  const { asOf, sets } = read('shelves.json'), files = {}, said = [], write = (f, text) => { files[`site/${f}`] = text; };

  // Every card by the set it's filed under. The newest ones wait: their texts are still being filled in.
  const old = new Date(now); old.setUTCDate(1); old.setUTCMonth(old.getUTCMonth() - 2);
  const before = old.getUTCFullYear() * 100 + old.getUTCMonth() + 1, home = new Map(), facts = new Map(), cm = site('facts/cardmarket.json') ?? {}, linked = new Set(Object.values(cm).filter(x => typeof x === 'number'));
  for (const s of sets) for (const c of read(`sets/${s.slug}.json`).cards) if (c.d <= before) home.set(+c.grp.split('-').at(-1), parseInt(c.grp));
  let cards = 0;
  for (const [pid, { cm: ids, ...card }] of Object.entries(load(path.join(dir, 'facts.json')) ?? {})) {
    const gid = home.get(+pid);
    if (!gid || !card.artist) continue;
    if (!facts.has(gid)) facts.set(gid, site(`facts/${gid}.json`) ?? {});
    const file = facts.get(gid);
    if (file[pid]?.artist) continue;
    file[pid] = { ...Object.fromEntries(FACTS.filter(k => card[k]).map(k => [k, card[k]])), ...file[pid] };
    for (const [product, id] of Object.entries(ids ?? {})) if (!cm[product] && !linked.has(id)) { cm[product] = id; linked.add(id); }
    cards++;
  }
  if (cards) {
    for (const [gid, file] of facts) write(`facts/${gid}.json`, lines(file));
    write('facts/cardmarket.json', lines(cm));
    said.push(`artist and texts of ${cards} cards`);
  }

  const news = load(path.join(dir, 'species.json'))?.news ?? [], all = new Map(site('species.json').map(s => [s.id, s])), had = all.size;
  for (const n of news) { const { id, slug, name, gen, from, line, rank, region } = { ...all.get(n.id), ...n }; if (slug && line) all.set(id, { id, slug, name, gen, ...(from && { from }), line, ...(rank && { rank }), ...(region && { region }) }); }
  if (all.size > had) { write('species.json', `[\n${[...all.values()].sort((a, b) => a.id - b.id).map(s => JSON.stringify(s)).join(',\n')}\n]`); said.push(`${all.size - had} new Pokémon`); }

  const twins = twinsFile({ root, dir });
  if (twins) { write('twins.json', twins); said.push('second addresses of new scans'); }

  const known = site('masks.json') ?? {}, found = Object.entries(load(path.join(dir, 'outlines.json')) ?? {}).filter(([pid, [, text]]) => text && !(pid in known));
  if (found.length) { write('masks.json', lines({ ...known, ...Object.fromEntries(found.map(([pid, [, text]]) => [pid, text])) })); said.push(`outlines of ${found.length} new cards`); }

  const { about, months } = site('history.json') ?? { about: 'What one of each card of a set cost together, in dollars, on one day of each month, by TCGplayer’s number for the set. Written by build/keep.js.', months: {} };
  months[month(now)] = { asOf: asOf.slice(0, 10), sets: Object.fromEntries(sets.filter(s => !s.mixed).map(s => [s.groups[0], Math.round(s.total)])) };
  write('history.json', `{\n"about":${JSON.stringify(about)},\n"months":${lines(months)}\n}`);
  said.push(`what the sets cost in ${month(now)}`);

  // The weeks since the last time, in a file of their own. Written once and never changed, so the project doesn't grow by copies of it.
  const waiting = path.join(dir, 'weeks.txt'), name = `prices/${month(now)}.txt.gz`;
  if (fs.existsSync(waiting) && !fs.existsSync(path.join(root, 'site', name))) {
    const text = fs.readFileSync(waiting, 'utf8'), n = readPast(text).days.length;
    write(name, text); said.push(`card prices of ${n} ${n === 1 ? 'week' : 'weeks'}`);
  }
  // What the cards of the game “Not a cent over” cost, settled for each week (games-cent.js).
  const cent = weeksIn(load(path.join(dir, 'cent.json'))), settled = weeksIn(site('games/cent-prices.json')), more = Object.keys(cent).filter(k => !(k in settled)).length;
  if (more) { write('games/cent-prices.json', centText({ ...cent, ...settled })); said.push(`prices for ${more} ${more === 1 ? 'week' : 'weeks'} of “Not a cent over”`); }
  const prints = printsFile({ root, dir });
  if (prints) { write('scan/prints.txt', prints.text); said.push(`the numbers of ${prints.count} new pictures`); }
  return { files, said: said.join(', ') };
}

if (process.argv[1] === import.meta.filename) {
  const root = path.resolve(import.meta.dirname, '..'), { files, said } = load(path.join(root, 'cache/learned.json'));
  for (const [f, text] of Object.entries(files)) {
    // Only what's meant to change, and only if it can be read back.
    if (/^site\/prices\/\d{4}-\d\d\.txt\.gz$/.test(f) && !fs.existsSync(path.join(root, f))) { readPast(text); fs.mkdirSync(path.join(root, 'site/prices'), { recursive: true }); fs.writeFileSync(path.join(root, f), gzipSync(text, { level: 9 })); continue; }
    if (f === 'site/scan/prints.txt') { printsFrom(text); fs.writeFileSync(path.join(root, f), text); continue; }
    if (!/^site\/(facts\/\w+|species|twins|masks|history|games\/cent-prices)\.json$/.test(f)) throw new Error(`not a file to write: ${f}`);
    JSON.parse(text);
    save(path.join(root, f), `${text}\n`);
  }
  console.log(said);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `said=${said}\n`);
}
