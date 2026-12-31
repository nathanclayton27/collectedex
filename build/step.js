// The card of the day, for the front page (web/step.js): a rule picks it, for years ahead, and no card comes twice before all of them have had their day.
// A day that has been on the site keeps its card: api/days.json has all of them since the first one, and a build that has lost its own list reads it from there.
import path from 'node:path';
import { foilOf } from '../web/foil.js';
import { kindOf } from '../web/app/foilkinds.js';
import { placeOf } from '../web/foilrooms.js';
import { lineOf } from '../web/past.js';
import { OWN, filled } from '../web/stepday.js';
import { yearOf } from '../web/stepplan.js';
import { ask, load, save } from './net.js';
import { homeOf } from './sources.js';
import { nameOf } from './written.js';

export const START = '2026-12-29', AHEAD = 31; // AHEAD: how many days after today are fixed and on the site, so it has a card for each of them when no build works for a month
const DAY = 864e5, number = iso => Math.round(Date.parse(`${iso}T00:00Z`) / DAY), iso = n => new Date(n * DAY).toISOString().slice(0, 10);

// The foil room a card's foil belongs to, if we know that foil from a photo or a scan of cards of its kind (site/foils.json). Not when only a text or a name says so.
export function proven(c, { rooms, kinds }) {
  const x = { ...c, name: nameOf(c), area: foilOf(c), rarity: c.type ?? '' }; if (x.area.kind === 'none') return null;
  const kind = kindOf(x), at = placeOf(rooms, kind, x); return at && (at.part.by ?? 'photo') === 'photo' && (kinds[kind[0]] ?? []).some(k => k.sure === 'photo' || k.sure === 'scan') ? at.room : null;
}
// Its picture shows this very version, with nothing drawn on it, and comes in both sizes, so the small one is there at once.
export const pictured = c => !!homeOf(c.img) && !c.like && !c.st;
const PLAIN = /^(Common|Uncommon|Rare)?$/, OUT = new Set(['prize', 'jumbo', 'reverse-holo']);
// → [{ c, room }]: every card that can be the card of the day, one version of each. least: how many pockets the binder of its Pokémon has at least, so there's something to step back to.
export function candidates({ pockets, rooms, kinds, least = 12 }) {
  const many = new Map(), seen = new Set(), out = []; for (const c of pockets) for (const id of c.sp ?? []) many.set(id, (many.get(id) ?? 0) + 1);
  for (const c of [...pockets].sort((a, b) => a.vo - b.vo || a.pid - b.pid)) {
    if (seen.has(c.grp) || c.sp?.length !== 1 || many.get(c.sp[0]) < least || PLAIN.test(c.type ?? '') || c.tags?.some(t => OUT.has(t)) || c.pairStart || /LEGEND/.test(c.name) || c.price == null || c.odd || c.saved || !pictured(c)) continue;
    const room = proven(c, { rooms, kinds }); if (room) { seen.add(c.grp); out.push({ c, room }); }
  }
  return out;
}

// The same number for the same day and card, whatever else there is. So a new set changes a day here and there, never all of them.
const chance = (day, pid) => { let h = Math.imul(day, 2654435761) ^ Math.imul(pid, 1597334677); h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^ h >>> 16) >>> 0; };
const APART = { mon: 90, set: 7, foil: 1 }; // days between two cards of one Pokémon, one set, one foil, as long as there are others
// The product of every day from START to the last one. shown: what's fixed already, from START on. A card that's gone, or isn't right any more, loses its day.
export function plan({ pool, shown = [], days }) {
  const by = new Map(pool.map(x => [+x.c.pid, x])), first = number(START), out = [], last = { mon: new Map(), set: new Map(), foil: new Map() }, keys = x => ({ mon: x.c.sp[0], set: x.c.set, foil: x.room.key });
  let used = new Set(shown.filter(pid => by.has(pid)));
  for (let n = 0; n < days && pool.length; n++) {
    let x = by.get(shown[n]);
    if (!x) {
      if (used.size >= by.size) used = new Set(out.slice(out.length - Math.floor(by.size / 2))); // all have had their day: again from the oldest on
      let best = Infinity; for (const y of pool) { if (used.has(+y.c.pid)) continue; const k = keys(y); let near = 0; for (const w in APART) if (n - (last[w].get(k[w]) ?? -1e4) <= APART[w]) near++; const v = near * 2 ** 32 + chance(first + n, +y.c.pid); if (v < best) { best = v; x = y; } }
    }
    used.add(+x.c.pid); out.push(+x.c.pid); const k = keys(x); for (const w in APART) last[w].set(k[w], n);
  }
  return out;
}

// What a page needs of a card (toCard in web/app/data.js), its foil's name with how many cards have it, the pocket it's in and how many its binder has, and a year of its prices. So the card can be there before its binder is.
function brief({ c, room }, { lines, past, today }) {
  const { ask, join, gone, ...p } = c, l = lines.find(f => f.cards.some(x => x.id === c.id))?.cards.filter(x => x.sp.includes(c.sp[0]) && !x.tags.includes('prize')) ?? [], year = past && yearOf(lineOf({ days: past.days, values: past.of.get(c.id), today, price: c.price }));
  return { ...p, room: [room.key, room.name, new Set(room.list.map(x => x.grp)).size], ...(l.length && { n: l.length, at: l.findIndex(x => x.id === c.id) }), ...(year && { year }) };
}
// For every Pokémon the card that somebody comes to from the wall: its best looking one, by the same signs as on the front page (grade in toCard), as long as foil and picture are right.
const FULL = /Full Art|Alt Art|Alternate|Rainbow|Gold|Secret|Illustration|SIR|Gallery|Hyper|Shiny|LEGEND|LV\.X|BREAK|Amazing|VMAX|VSTAR|Ultra/, grade = c => foilOf(c).kind === 'full' || FULL.test(c.type) ? 2 : 1;
export const bestOf = pool => { const best = new Map(), over = (x, y) => grade(x.c) - grade(y.c) || x.c.price - y.c.price; for (const x of pool) { const id = x.c.sp[0], y = best.get(id); if (!y || over(x, y) > 0) best.set(id, x); } return Object.fromEntries([...best].sort((a, b) => a[0] - b[0]).map(([id, x]) => [id, x.c.id])); };

// → the site's files. data/step.json: yesterday's card (it's still yesterday somewhere), today's and the next ones. data/step-best.json: for the wall. api/days.json: all days so far.
// lines: the files of the evolution lines, as they're written. past: prices over time (past.js).
export async function stepFiles({ pockets, rooms, kinds, lines = [], past, dir, online, asOf, today = new Date().toISOString().slice(0, 10), log = () => {} }) {
  const file = path.join(dir, 'days.json'); let kept = load(file);
  if (!kept && online) try { const r = await ask(`${online}api/days.json`, { tries: 2 }); if (r.ok) kept = JSON.parse(r.body); } catch (e) { log(`the cards of the days so far aren’t known, so they’re worked out again: ${e.message}`); }
  const pool = candidates({ pockets, rooms, kinds }), shown = kept?.from === START && Array.isArray(kept.of) ? kept.of : [], now = Math.max(0, number(today) - number(START)), of = plan({ pool, shown, days: Math.max(shown.length, now + AHEAD + 1) }), by = new Map(pool.map(x => [+x.c.pid, x])), from = Math.max(0, now - 1);
  const days = { from: START, of }; if (of.length) save(file, days); log(`card of the day: ${pool.length} cards can be it, today ${by.get(of[now])?.c.name ?? 'none'}`);
  return { 'api/days.json': days, 'data/step.json': { asOf, from: iso(number(START) + from), of: of.slice(from, now + AHEAD + 1).map(pid => brief(by.get(pid), { lines, past, today: asOf.slice(0, 10) })) }, 'data/step-best.json': { asOf, of: bestOf(candidates({ pockets, rooms, kinds, least: 1 })) } };
}

// For the head of the front page: someone who has nothing of their own there starts with this card (web/stepdoor.js), so its files and its picture are asked for before there's a script, instead of the pictures of the first list. As text, to stand in the page's own small script. pictures: of the days from `from` on. A link in one of our posts (?from=…) loses that mark only later (visits in build.js).
export const early = ({ from, pictures, scripts, others }) => `try{const d=document,add=(rel,as,u,high)=>{const l=d.createElement('link');l.rel=rel;if(as)l.as=as;if(as!=='style')l.crossOrigin='anonymous';if(high)l.fetchPriority='high';l.href=u;d.head.append(l)},has=k=>!${filled.toString().match(/\/.*\//)[0]}.test(localStorage.getItem('binder-'+k)??'');if(/^(\\?from=[a-z0-9-]{2,20})?$/.test(location.search)&&!location.hash&&!history.state?.place){if(!d.referrer.startsWith(location.origin+'/')&&!${JSON.stringify(OWN)}.some(has)){const n=new Date,u=${JSON.stringify(pictures)}[Math.round((Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())-Date.parse('${from}T00:00Z'))/864e5)];if(u)add('preload','image',u,1);for(const f of ${JSON.stringify(scripts)})add('modulepreload','',f);add('preload','style','web/step.css');add('preload','fetch','data/step.json')}else if(!has('pins'))for(const u of ${JSON.stringify(others)})add('preload','image',u,1)}}catch{}`.replace(/</g, '\\u003c');
