// The foil room: which cards belong to each entry of site/foilrooms.json, from the same table the site draws its foils with, and the page /foils as text.
// The page, the binder of a foil (?foil=cosmos) and the foil's name on an opened card all read what's made here, so they can't say different things.
import { foilOf } from '../web/foil.js';
import { sortCards } from '../web/calc.js';
import { kindOf } from '../web/app/foilkinds.js';
import { andYears, cardsText, placeOf, yearsText } from '../web/foilrooms.js';
import { size } from './shelves.js';
import { nameOf } from './written.js';

const text = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), list = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`;
// As the app has it (toCard in web/app/data.js): the name without its number.
const kindFor = c => { const x = { ...c, name: nameOf(c), area: foilOf(c), rarity: c.type ?? '' }; return [kindOf(x), x]; };
const HOW = ['photo', 'name', 'text', 'box'];

// What a room lacks before anybody may see it: '' when nothing. kinds: site/foils.json, which says for each kind of foil what we know it from.
export function lacking(r, kinds) {
  const hosts = new Set((r.sources ?? []).filter(s => s.says && /^https:/.test(s.url)).map(s => new URL(s.url).host.replace(/^www\./, '').replace('efour.b-cdn.net', 'elitefourum.com'))), sites = new Set((r.sources ?? []).map(s => s.site));
  if (hosts.size < 2 || sites.size < 2) return 'a second source from another place';
  const parts = r.kinds.map(p => typeof p === 'string' ? { kind: p } : p), sure = p => (kinds[p.kind] ?? []).map(k => k.sure), unknown = parts.find(p => !kinds[p.kind]); if (unknown) return `an entry for ${unknown.kind} in site/foils.json`;
  if (!parts.some(p => sure(p).some(s => s === 'photo' || s === 'scan'))) return 'a photo or scan of any of its cards';
  const bad = parts.find(p => !sure(p).some(s => (p.by === 'text' || p.by === 'box' ? ['text', 'photo', 'scan', 'label'] : p.by === 'name' ? ['label', 'photo', 'scan'] : ['photo', 'scan']).includes(s))); return bad ? `something that shows ${bad.kind} has it` : '';
}

// → the rooms in the order of their first year, each with its cards (list) and how many of them we know from what (proof, in cards; the best we have for one of a card's versions counts).
// A room whose own card is gone from the lists stays shut: without the card a photo was compared with, nobody can check it.
// And one that nobody has proven never opens, whatever the file says.
export function foilRooms({ pockets, rooms: all, kinds, log = () => {} }) {
  const rooms = all.filter(r => { const x = lacking(r, kinds); if (x) log(`the foil room without ${r.name}: it lacks ${x}`); return !x; });
  const got = new Map(rooms.map(r => [r.key, []]));
  for (const c of pockets) { const [kind, x] = kindFor(c), at = placeOf(rooms, kind, x); if (at) got.get(at.room.key).push([c, at.part.by ?? 'photo']); }
  return rooms.map(r => {
    const mine = got.get(r.key), by = new Map(), card = mine.find(([c]) => c.id === r.card)?.[0]; if (!card) { log(`the foil room without ${r.name}: there’s no card ${r.card} with it (site/foilrooms.json)`); return null; }
    for (const [c, how] of mine) if (!by.has(c.grp) || HOW.indexOf(how) < HOW.indexOf(by.get(c.grp))) by.set(c.grp, how);
    const years = mine.map(([c]) => Math.floor(c.d / 100)).filter(y => y >= (r.first ?? 0)), proof = Object.fromEntries(HOW.map(h => [h, [...by.values()].filter(x => x === h).length]).filter(x => x[1]));
    return { ...r, card, list: sortCards(mine.map(m => m[0])).sort((a, b) => a.d - b.d || parseInt(a.grp) - parseInt(b.grp)), years: yearsText(years), first: Math.min(...years), last: Math.max(...years), proof };
  }).filter(Boolean).sort((a, b) => a.first - b.first);
}

// What the page and the app load: everything but the cards and the sources. kinds: how the app finds the room of a card (web/foilrooms.js).
export const foilIndex = (rooms, asOf) => ({ asOf, rooms: rooms.map(({ key, name, also, tell, y, x, years, first, last, kinds, card, list: cards }) => ({ key, name, ...(also.length && { also }), tell, y, ...(x && { x }), years, first, last, ...size(cards, true), kinds, card: { ...card, called: nameOf(card) } })) });
export const foilFiles = (rooms, asOf) => Object.fromEntries(rooms.map(r => [`data/foils/${r.key}.json`, { asOf, name: r.name, cards: r.list }]));

// The page as text, for search engines and for whoever wants to know where it's from. {{{foils}}} in web/foils.html.
export function foilText(rooms) {
  const from = r => list([...new Map(r.sources.map(s => [s.site, s])).values()].map(s => `<a href="${text(s.url)}" rel="noopener nofollow">${text(s.site)}</a>`));
  const known = p => list([p.photo && `photos or scans of cards of the same kind (${cardsText(p.photo)})`, p.name && `the name of the version (${p.name.toLocaleString('en-US')})`, p.text && `descriptions by collectors (${p.text.toLocaleString('en-US')})`, p.box && `another card from the same box or event (${p.box.toLocaleString('en-US')})`].filter(Boolean));
  return rooms.map(r => `<li><h3><a href="#${r.key}">${text(r.name)}</a></h3><p class="when"><a href="./?foil=${r.key}">${cardsText(new Set(r.list.map(c => c.grp)).size)}</a>${andYears(r.years)}</p><p>${text(r.tell)}${r.also.length ? ` Also called ${text(list(r.also))}.` : ''}</p><details><summary>How we know</summary><p>That these cards have it: from ${known(r.proof)}. What it looks like${r.named === false ? '' : ' and its name'}: ${from(r)}.${r.named === false ? ' Collectors have no fixed name for it, so this one only describes it.' : ''}</p></details></li>`).join('\n');
}
