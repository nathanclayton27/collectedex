// The colors of every card's picture, for pages of cards that go together (web/match.js, web/matchcolor.js). They were read once from the scans and are in site/match.json. Those of new cards are read here, a few a day, and kept in cache/match.json: until then such a card is on nobody's page.
// Twelve fields of a picture and how much of it is one color are 15 bytes, so all cards together are about as much as three photos, and only who opens such a page loads them (data/match.bin).
import path from 'node:path';
import { foilOf } from '../web/foil.js';
import { EDGE, ENERGY, measure, open, pack, POINTS, SIZE, stamp, write } from '../web/matchcolor.js';
import { address } from '../web/pictures.js';
import { load, save } from './net.js';
import { bytes, part, png } from './outlines.js';

// Nobody is on a page twice: a Pokémon by its number, two together, trainers and energies by a number made from their title, energies from ENERGY on.
export const whoOf = c => { if (c.sp?.length === 1 && c.sp[0] < 1500) return c.sp[0]; let h = 0; for (const ch of c.sp?.length ? c.sp.join() : c.name.replace(/ \S*\d\S*$/, '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return !c.sp?.length && / Energy\b/.test(c.name) ? ENERGY + h % (4096 - ENERGY) : 1500 + h % (ENERGY - 1500); };
// Whether the picture fills the card.
const PAINTED = /^(full-art|alt-art|illustration-rare|special-illustration-rare)$/;
export const isOpen = c => !!c.tags?.some(t => PAINTED.test(t)) || foilOf(c).kind === 'full';

// site/match.json keeps them as that very file, without what the catalog says anyway.
export const known = file => { const o = open(Buffer.from(file.colors, 'base64')); return Object.fromEntries(o.pids.map((p, i) => [p, o.bytes.subarray(o.at + i * SIZE, o.at + i * SIZE + SIZE)])); };
const packed = c => c.rgb ? pack(c) : c;
export const keep = colors => Buffer.from(write(Object.fromEntries(Object.entries(colors).map(([p, c]) => [p, packed(c)])))).toString('base64');

// data/match.bin. A card's other printings that have a number of their own (stamps, promos with the same picture) point to the one that stands for it.
export function matchFile({ pockets, colors }) {
  const cards = {}, same = {}, by = new Map(); for (const p of pockets) if (colors[p.pid]) (by.get(p.grp) ?? by.set(p.grp, []).get(p.grp)).push(p);
  for (const l of by.values()) { const c = l.reduce((a, b) => (b.vo ?? 0) < (a.vo ?? 0) ? b : a); if (cards[c.pid]) continue; cards[c.pid] = stamp(packed(colors[c.pid]), { who: whoOf(c), prize: l.every(p => p.tags?.includes('prize')), open: isOpen(c) }); for (const p of l) if (p.pid !== c.pid) same[p.pid] = c.pid; }
  for (const pid of Object.keys(same)) if (cards[pid]) delete same[pid];
  return Buffer.from(write(cards, same));
}
// One picture is enough for everything that's read from it in a build.
export function once(ask = bytes) { const had = new Map(), get = url => { if (!had.has(url)) { get.asked++; had.set(url, ask(url)); } return had.get(url); }; get.asked = 0; get.had = url => had.has(url); return get; }

// → the known colors and those of new cards. picture: from once(), so what the covers (covers.js) have asked for isn't asked for again. most: pictures a day, for both together. What fails is asked for the next day.
export async function findColors({ pockets, known, dir, picture = once(), most = 40, pause = 300, log = console.log }) {
  const file = path.join(dir, 'match.json'), own = load(file) ?? {}, all = { ...own, ...known }, todo = new Map(); let n = 0;
  for (const p of pockets) if (p.img && !all[p.pid] && !todo.has(p.pid)) todo.set(p.pid, p);
  const png_ = p => address(p.img).replace(/\.webp$/, '.png'), list = [...todo.values()].sort((a, b) => picture.had(png_(b)) - picture.had(png_(a)) || b.d - a.d || (b.price ?? 0) - (a.price ?? 0)); // first what's here already
  for (const p of list) {
    const url = png_(p), here = picture.had(url); if (!here && picture.asked >= most) break;
    try { all[p.pid] = own[p.pid] = measure(part(png(await picture(url)), EDGE, ...POINTS)); n++; } catch (e) { log(`match: no colors for ${p.name}: ${e.message}`); }
    if (!here) await new Promise(r => setTimeout(r, pause));
  }
  if (n) { save(file, own); log(`match: colors of ${n} new cards, ${list.length - n} to do`); } return all;
}
