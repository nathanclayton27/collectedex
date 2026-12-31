// "The most cards" (web/most-cards.html): every Pokémon by how many cards it has, as a list in the page itself, and those who were ever among the first ones as a race through the years.
// A card counts once, however many versions it has, in the year it first came out. Prize cards don't count, as in the binders.
import { cover } from '../web/crop.js';
import { windowOf } from './artists.js';
import { num, ones, others, short, text, yearOf } from './lists.js';
import { open } from './shelves.js';

export const FRONT = 12, START = 1999; // how many run at a time
const ODD = ['break', 'legend', 'v-union', 'metal-card', 'full-art', 'alt-art', 'gold'];
// → [{ p, y: cards by the end of each year, n: all of them, c: a card to show its face, type }], in the order of the Pokédex
export function growth({ pokemon, pockets, last }) {
  const by = new Map(); for (const c of pockets) for (const id of c.sp ?? []) by.has(id) ? by.get(id).push(c) : by.set(id, [c]);
  return pokemon.map(p => {
    const l = open(by.get(p.id) ?? []), y = Array(last - START + 1).fill(0), types = new Map(); let n = 0; for (const o of ones(l)) { y[Math.max(0, yearOf(Math.min(...o.map(c => c.d))) - START)]++; const t = o[0].tags?.find(t => t.endsWith('-type')); if (t) types.set(t, (types.get(t) ?? 0) + 1); }
    return { p, y: y.map(v => n += v), n, l, type: [...types].sort((a, b) => b[1] - a[1])[0]?.[0].slice(0, -5) ?? '' };
  });
}
// Everyone who was among the first twelve at the end of some year, those with the most cards today first.
export function runners(all, front = FRONT) { const l = new Set(); for (let i = 0; i < (all[0]?.y.length ?? 0); i++) for (const g of [...all].sort((a, b) => b.y[i] - a.y[i] || a.p.id - b.p.id).slice(0, front)) if (g.y[i]) l.add(g); return [...l].sort((a, b) => b.n - a.n || a.p.id - b.p.id); }
const face = (g, faces) => { const l = g.l.filter(c => c.img && c.sp.length === 1 && !ODD.some(t => c.tags.includes(t))); return l.find(c => faces[c.pid]) ?? l[0] ?? g.l.find(c => c.img); };

export function racePage({ pokemon = [], pockets = [], faces = {}, last }) {
  last ??= pockets.reduce((y, c) => Math.max(y, yearOf(c.d)), START); const all = growth({ pokemon, pockets, last }), order = [...all].filter(g => g.n).sort((a, b) => b.n - a.n || a.p.id - b.p.id), places = new Map(); let place = 0, was = -1;
  order.forEach((g, i) => { if (g.n !== was) { place = i + 1; was = g.n; } places.set(g.p.slug, place); });
  const run = runners(all).map(g => { const c = face(g, faces), at = c && cover(windowOf(c, faces[c.pid]), 1).map(Math.round); if (at) { const w = Math.min(at[2], 380); at[0] += Math.round((at[2] - w) / 2); at[1] += Math.round((at[2] - w) / 2 * 63 / 88); if (faces[c.pid]) { const [l, t, r, b, x, y] = windowOf(c, faces[c.pid]), h = w * 63 / 88; at[0] = Math.round(Math.min(r - w, Math.max(l, x - w / 2))); at[1] = Math.round(Math.min(b - h, Math.max(t, y - h / 2))); } at[2] = w; } return [g.p.name, g.p.slug, g.type, g.y, c ? short(c.img) : '', at ?? []]; });
  const [a, b, c] = order; return { places, run: JSON.stringify(run).replaceAll('<', '\\u003c'), count: num(order.length), last: String(last), more: others('most-cards'),
    lead: a ? `<b class="foil">${text(a.p.name)}</b> leads with ${num(a.n)} cards` : '', about: c ? text(`${a.p.name} has the most Pokémon cards, ${num(a.n)} of them, before ${b.p.name} with ${num(b.n)} and ${c.p.name} with ${num(c.n)}. All ${num(order.length)} Pokémon in order, and how it went since ${START}.`) : '',
    html: order.map(g => `<li id="${g.p.slug}"><span>${places.get(g.p.slug)}</span><a href="pokemon/${g.p.slug}">${text(g.p.name)}</a> <b>${num(g.n)}</b></li>`).join('\n') };
}
