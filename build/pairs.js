// One kind of card in one set, as a binder and a page of its own: /kind/illustration-rare/paldea-evolved. Only kinds people fill pages with, only with enough cards, and none that shows the same cards as another one.
// A new set gets its pages by itself. An address that has no page here still opens (404.html).
import { dearest, open, size } from './shelves.js';
import { pairName } from '../web/share.js';

// The order is also which one stays when two of a set are nearly the same: Black Bolt's full arts are its illustration rares and a few more.
export const KINDS = ['illustration-rare', 'special-illustration-rare', 'alt-art', 'gallery', 'classic-collection', 'rainbow', 'gold', 'shiny', 'poke-ball-pattern', 'master-ball-pattern', 'energy-pattern', 'full-art', 'tag-team', 'vmax', 'vstar', 'gx', 'ex', 'mega', 'delta-species', 'holo-rare', 'owned', 'team-rocket', 'dark'];
// A page of nine pockets has to be full. Holo rares: until reverse holos came, they were what people collected of a set.
export const LEAST = 9, HOLO_UNTIL = 200307, SAME = .8;

const ids = l => new Set(l.map(c => c.id)), alike = (a, b) => { let n = 0; for (const x of a) if (b.has(x)) n++; return n / (a.size + b.size - n); };
// → [{ slug: 'illustration-rare/paldea-evolved', kind, set, name, cards }], the kinds in their order here, the sets from old to new.
export function pairsOf({ sets, kinds }) {
  const by = new Map(kinds.map(k => [k.slug, k])), out = [];
  for (const set of sets) {
    if (set.mixed || set.soon || /promos?($|-)/.test(set.slug)) continue; const all = open(set.cards), whole = new Set(all.map(c => c.grp)).size, got = [];
    for (const slug of KINDS) {
      const kind = by.get(slug); if (!kind || kind.name === set.name || slug === 'holo-rare' && set.d >= HOLO_UNTIL) continue;
      const cards = set.cards.filter(c => c.tags.includes(slug)), shown = open(cards), n = new Set(shown.map(c => c.grp)).size; if (n < LEAST || n > whole * .75) continue; // nearly the whole set is the set
      const its = ids(shown); if (got.some(g => alike(g, its) >= SAME)) continue; got.push(its); out.push({ slug: `${slug}/${set.slug}`, kind, set, name: pairName(kind, set), cards });
    }
  }
  return out.sort((a, b) => KINDS.indexOf(a.kind.slug) - KINDS.indexOf(b.kind.slug));
}
// As the pages need them, like the rows of roomsOf (doors.js).
export const pairRooms = pairs => pairs.map(p => { const s = size(p.cards), pics = dearest(open(p.cards)); return { key: `kind=${p.slug}`, name: p.name, cards: s.cards, versions: s.pockets, total: s.total, all: s.all, lack: s.lack?.[0], picture: pics[0] ?? null, data: `data/sets/${p.set.slug}.json` }; });
