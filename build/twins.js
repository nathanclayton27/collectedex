// Where the same scan as TCGdex's is at Scrydex, so a visitor's browser can take it there when TCGdex is slow or away (web/pictures.js). Every one of them was
// confirmed: same set, number and name in the open card list, and Scrydex really has a picture there. What isn't confirmed has no twin.
// site/twins.json: what's known, as { TCGdex folder: { set at Scrydex: "001-141 TG01-TG30" } }, and not: pictures that agree in all that but show a stamped card. The build adds new sets, a few dozen cards a day, and keeps them in cache/.
// It writes web/second.js of the finished site itself; the one in web/ is for working on the pages, made by: node build/twins.js
import fs from 'node:fs';
import path from 'node:path';
import { sameName } from './facts.js';
import { DAY, load, save } from './net.js';

const TCGDEX = 'https://assets.tcgdex.net/', MOST = 40; // looks at Scrydex a day
const lettered = n => /^[A-Z]/.test(n), bare = n => n.replace(/^0+(?=\d)/, ''), today = () => new Date().toISOString().slice(0, 10);
const picture = (code, n) => `https://images.scrydex.com/pokemon/${code}-${bare(n)}/small`;
// https://assets.tcgdex.net/en/me/me06/001 → ["en/me/me06", "001"]. Only addresses without a size on the end are TCGdex's own scans.
const place = src => { const m = src?.startsWith(TCGDEX) && src.slice(TCGDEX.length).match(/^(\w+\/[\w.-]+\/[\w.-]+)\/([\w!?%-]+)$/); return m ? [m[1], m[2]] : null; };

// "001-003 TG05" ↔ ["001", "002", "003", "TG05"]
const parts = n => { const m = n.match(/^([A-Z]*)(\d+)$/); return m && [m[1], +m[2], m[2].length]; }, whole = (a, n, w) => a + String(n).padStart(w, '0');
export const spread = text => text.split(' ').filter(Boolean).flatMap(x => { const [from, to] = x.split('-').map(parts); return from && to ? Array.from({ length: to[1] - from[1] + 1 }, (_, i) => whole(from[0], from[1] + i, from[2])) : [x]; });
export function gather(numbers) {
  const out = []; let run = null;
  const end = () => { if (run) out.push(run.n === run.first ? whole(run.a, run.n, run.w) : `${whole(run.a, run.first, run.w)}-${whole(run.a, run.n, run.w)}`); run = null; };
  const odd = [], runs = []; for (const n of new Set(numbers)) { const p = parts(n); if (p && whole(...p) === n) runs.push(p); else odd.push(n); }
  for (const [a, n, w] of runs.sort((x, y) => x[0].localeCompare(y[0]) || x[2] - y[2] || x[1] - y[1])) { if (run && run.a === a && run.w === w && n === run.n + 1) run.n = n; else { end(); run = { a, w, first: n, n }; } }
  end();
  return [...out, ...odd.sort()].join(' ');
}

// folder → { code → Set of numbers }, from both files.
function known(...books) {
  const all = new Map();
  for (const book of books) for (const [folder, codes] of Object.entries(book ?? {})) for (const [code, text] of Object.entries(codes)) {
    if (!/^[\w.-]+(\/[\w.-]+){2}$/.test(folder) || !/^\w+$/.test(code)) continue;
    if (!all.has(folder)) all.set(folder, new Map());
    const mine = all.get(folder); if (!mine.has(code)) mine.set(code, new Set());
    for (const n of spread(text)) mine.get(code).add(n);
  }
  return all;
}
const write = all => Object.fromEntries([...all].filter(([, codes]) => codes.size).map(([folder, codes]) => [folder, Object.fromEntries([...codes].map(([code, set]) => [code, gather(set)]))]));
const base = root => load(path.join(root, 'site/twins.json')) ?? {};
// What's under "not" isn't one, whatever was found. "12" and "012" are the same number.
const isNot = (not, folder) => { const l = new Set(spread(not[folder] ?? '').map(bare)); return n => l.has(bare(n)); };
export function readTwins({ root, dir }) {
  const all = known(base(root), dir && load(path.join(dir, 'twins.json'))?.yes), not = base(root).not ?? {};
  for (const [folder, codes] of all) if (not[folder]) { const no = isNot(not, folder); for (const set of codes.values()) for (const n of set) if (no(n)) set.delete(n); }
  return all;
}
// TCGdex folder → its set at Scrydex.
export const codesOf = all => Object.fromEntries([...all].map(([folder, codes]) => [folder, ([...codes].find(([, set]) => [...set].some(n => !lettered(n))) ?? [...codes][0])[0]]));

// The module for the browser. used: every picture on the site; those without a confirmed twin are named in it.
export function secondJs(all, used) {
  const SETS = codesOf(all), GALLERY = {}, none = {};
  // Galleries are sets of their own there: TG, GG and SV numbers.
  for (const [folder, codes] of all) for (const [code, set] of codes) if (code !== SETS[folder] && [...set].every(lettered)) GALLERY[folder] = code;
  for (const src of new Set(used)) { const p = place(src); if (p && all.has(p[0]) && !all.get(p[0]).get(lettered(p[1]) && GALLERY[p[0]] || SETS[p[0]])?.has(p[1])) (none[p[0]] ??= []).push(p[1]); }
  const NONE = Object.fromEntries(Object.entries(none).sort((a, b) => a[0].localeCompare(b[0], 'en', { numeric: true })).map(([folder, list]) => [folder, list.sort().join(' ')]));
  return `// Where a TCGdex picture's twin is at Scrydex: the set's code there, and the pictures without a confirmed twin. Made by build/twins.js.\nexport const SETS = ${JSON.stringify(SETS)};\nexport const GALLERY = ${JSON.stringify(GALLERY)};\nexport const NONE = ${JSON.stringify(NONE)};\n`;
}

// Looks for the twins of pictures that have none yet. cards: the open card list. → everything that's known now.
export async function addTwins({ pockets, cards, loads, root, dir, most = MOST, log = console.log }) {
  const all = readTwins({ root, dir }), not = base(root).not ?? {}, file = path.join(dir, 'twins.json'), book = load(file) ?? {}, no = book.no ?? {}, mine = known(book.yes), named = new Map(), dates = new Map();
  for (const p of pockets) {
    const at = place(p.img); if (!at) continue;
    const [folder, n] = at, number = p.no?.split('/')[0], title = number && p.name.endsWith(` ${number}`) ? p.name.slice(0, -number.length - 1) : p.name;
    if ([...all.get(folder)?.values() ?? []].some(set => set.has(n)) || isNot(not, folder)(n)) continue;
    if (!named.has(folder)) named.set(folder, new Map());
    named.get(folder).set(n, title); dates.set(folder, Math.max(dates.get(folder) ?? 0, p.d));
  }
  const bySet = Map.groupBy(cards, c => c.set), listed = new Map([...bySet].map(([set, l]) => [set, new Map(l.map(c => [bare(c.no), c.name]))]));
  let left = most, found = 0, away = false;
  // Newest sets first.
  for (const [folder, open] of [...named].sort((a, b) => dates.get(b[0]) - dates.get(a[0]))) for (const letters of [false, true]) {
    const numbers = [...open].filter(([n]) => lettered(n) === letters); if (!numbers.length || away) continue;
    const agree = set => numbers.filter(([n, title]) => { const name = listed.get(set)?.get(bare(n)); return name && sameName(title, name); });
    // Its set there: settled, or the one that has most of these cards.
    const settled = [...all.get(folder) ?? []].filter(([, set]) => [...set].some(n => lettered(n) === letters)).map(([code]) => code)[0];
    const best = settled ?? [...listed.keys()].map(set => [set, agree(set).length]).filter(([, n]) => n >= Math.max(3, numbers.length * 0.6)).sort((a, b) => b[1] - a[1])[0]?.[0];
    if (!best) continue;
    // One that wasn't there is asked for again after three days, and after three months only once a month.
    const due = agree(best).map(([n]) => n).filter(n => { const asked = no[`${best}-${bare(n)}`]; return !asked || Date.now() - Date.parse(asked.last) > (Date.parse(asked.last) - Date.parse(asked.first) > 90 * DAY ? 30 : 3) * DAY; });
    // A few from all over the set first. If Scrydex has none of them, the rest can wait.
    const few = settled ? [] : [0, 0.5, 1].map(x => due[Math.round(x * (due.length - 1))]), queue = [...new Set([...few, ...due])].filter(Boolean);
    let there = 0, asked = 0;
    for (const n of queue) {
      if (few.length && asked === 3 && !there) break;
      const src = picture(best, n), free = loads.known(src);
      if (!free && left <= 0) continue;
      if (!free) left--;
      const answer = await loads.look(src);
      // Scrydex is away. That says nothing about the picture.
      if (answer === null) { away = true; break; }
      asked++;
      const id = `${best}-${bare(n)}`;
      if (!answer) { no[id] = { first: no[id]?.first ?? today(), last: today() }; continue; }
      delete no[id]; there++; found++;
      for (const to of [all, mine]) { if (!to.has(folder)) to.set(folder, new Map()); const codes = to.get(folder); if (!codes.has(best)) codes.set(best, new Set()); codes.get(best).add(n); }
    }
  }
  save(file, { yes: write(mine), no });
  if (found || named.size) log(`twins at Scrydex: ${found} new, ${[...named.values()].reduce((a, m) => a + m.size, 0) - found} pictures without one${away ? '; it isn’t answering' : ''}`);
  return all;
}

// What the builds have found goes into site/twins.json once a month (keep.js). → its new text, or null if there's nothing new.
export function twinsFile({ root, dir }) {
  const { about, not } = base(root), old = write(readTwins({ root })), now = write(readTwins({ root, dir }));
  return JSON.stringify(old) === JSON.stringify(now) ? null : `{\n${Object.entries({ ...(about && { about }), ...(not && { not }), ...now }).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}`;
}

// For the working copy: web/second.js from site/twins.json and the pictures of the last build in dist/.
if (process.argv[1] === import.meta.filename) {
  const root = path.resolve(import.meta.dirname, '..'), sets = path.join(root, 'dist/data/sets');
  const used = fs.readdirSync(sets).flatMap(f => load(path.join(sets, f)).cards.map(c => c.img));
  fs.writeFileSync(path.join(root, 'web/second.js'), secondJs(readTwins({ root }), used));
  console.log('written: web/second.js');
}
