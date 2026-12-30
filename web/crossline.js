// The two lines of Crossroads (cross.js): everything an artist drew, and every card of a Pokémon, both by date. The lists are the ones of their binders.
import { getJson, have } from './pages.js';
import { S } from './app/base.js';
import { index } from './app/data.js';

// A picture can be by two people, and then it's on both their lines. As the build splits them (artistsOf in build/shelves.js).
export const peopleOf = text => [...new Set((text ?? '').split(/ \+ | & |, |\/(?:Direc\. )?/).map(s => s.trim().replace(/\bPokemon\b/, 'Pokémon')).filter(Boolean))];

// The last few files. Someone who goes back and forth has them already, and a long walk doesn't fill the memory.
const files = new Map(), MOST = 10;
const file = url => { let p = files.get(url); if (p) files.delete(url); else p = getJson(url).catch(e => { if (files.get(url) === p) files.delete(url); throw e; }); files.set(url, p); if (files.size > MOST) files.delete(files.keys().next().value); return p; };

// One place on the line for each card, not for each of its versions: the version someone has, else the first one, and one with a picture before one without. It stays in the order of the binder, oldest first.
// Prize and staff cards are left out like everywhere, unless someone wants them, has them or is at that very card (at: its group).
export function lineUp(pockets, { owned = () => false, prizes = false, at = null } = {}) {
  const by = new Map(); for (const p of pockets) { const l = by.get(p.grp); if (l) l.push(p); else by.set(p.grp, [p]); }
  const worth = p => (owned(p) ? 4 : 0) + (p.img ? 2 : 0); return [...by.values()].filter(l => prizes || l[0].grp === at || l.some(p => !p.tags?.includes('prize') || owned(p))).map(l => l.reduce((a, b) => worth(b) > worth(a) || worth(b) === worth(a) && (b.vo ?? 0) < (a.vo ?? 0) ? b : a));
}
export const yearOf = p => Math.floor(p.d / 100);
// How many came out in each year, from the first to the last.
export function perYear(list, from, to) { const n = Array(to - from + 1).fill(0); for (const p of list) { const i = yearOf(p) - from; if (i >= 0 && i < n.length) n[i]++; } return n; }
// The first card of a year, or of the nearest year that has one.
export function firstOf(list, year) { let win = -1, far = Infinity; list.forEach((p, i) => { const d = Math.abs(yearOf(p) - year); if (d < far) { far = d; win = i; } }); return win; }
// From one place on a line to another one far away, nobody wants to see four hundred cards fly by: it leaves with the next ones and arrives with the ones before it. → the places that pass, first and last included
export function hop(from, to, near = 4) { const way = Math.sign(to - from), n = Math.abs(to - from), l = []; for (let i = 0; i <= n; i++) if (n <= near * 2 || i < near || i > n - near) l.push(from + i * way); return l; }

// kind: a, an artist, by the address of the binder; p, a Pokémon, by its number. → { kind, key, name, list, spot(card) }, or null when there's no such binder
export async function lineOf(kind, key, at) {
  const x = kind === 'a' ? index.artists.find(a => a.slug === key) : index.pokemon.find(p => p.id === key); if (!x) return null;
  const { cards } = await file(kind === 'a' ? `data/artists/${key}.json` : `data/lines/${x.line}.json`), list = lineUp(kind === 'a' ? cards : cards.filter(c => c.sp.includes(key)), { owned: have.has, prizes: S.prizes, at }), spots = new Map(list.map((p, i) => [p.grp, i]));
  return { kind, key, name: x.name, list, spot: c => spots.get(c.grp) ?? -1 };
}
// Which line a card is on. stay: the one someone is on already; a card with two artists or two Pokémon doesn't take them off it.
export const artistOf = (text, stay) => { const l = peopleOf(text).map(name => index.artists.find(a => a.name === name)?.slug).filter(Boolean); return l.includes(stay) ? stay : l[0] ?? null; };
export const pokemonOf = (c, stay) => c.sp?.includes(stay) ? stay : c.sp?.find(id => index.pokemon.some(p => p.id === id)) ?? null;
// The binder a card is opened in: its Pokémon's, else its set's.
export function placeOf(c) { const p = index.pokemon.find(x => x.id === c.sp?.[0]), set = index.sets.find(s => !s.mixed && s.groups.includes(c.gid)) ?? index.sets.find(s => s.groups.includes(c.gid)); return `${p ? `pokemon/${p.slug}` : set ? `set/${set.slug}` : './'}?card=${encodeURIComponent(c.id)}`; }
