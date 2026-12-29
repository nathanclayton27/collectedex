// Which binders every card is in, so the search can say how many of a binder's cards someone has ("6 of 80") without loading the binder. web/seekown.js reads these files and explains how they're counted.
//   data/in/cards.json: { at, sets: [[slug, products, versions, cards]], also: { slug: [pocket] } }. products: their numbers going up, as steps in base 36. versions: a letter for each, see LETTER. cards: how many products back the first one of the same card is, nothing for the first one itself.
//                       also: pockets that are in a second set. A pocket's number is its place among all versions in the file.
//   data/in/p.json, t, artist, kind, c, n: { at, sum, of: [a text for each set], all: [what they stand for] }. For each product the numbers of its binders, with a . between them, and a / between its versions where they differ. p: numbers in the Pokédex, the others count along the list the binders are in.
//                       sum: a mark of that list. at: all files of one build have the same, and only those fit together. all: where few different texts come again and again, they're listed there, and "of" has their places.
import { shardOf } from '../web/names.js';
import { LETTER, markOf } from '../web/seekown.js';

const b36 = n => n.toString(36);
// lists: { t: [{ slug, cards }], artist, c }, each in the order the page gets them. kinds: [{ slug }], a card says itself which it is. titles: what buildTitles made.
export function insideFiles({ sets, pockets, kinds, titles, lists, at }) {
  lists = { ...lists, n: titles.rows.filter(r => r.length > 2).map(r => r[0].slice(2)).map(slug => ({ slug, cards: titles.shards[shardOf(slug)][slug] })) };
  const seen = new Set(), rows = new Map(), also = {}, place = new Map(), take = cards => {
    const by = new Map(); for (const c of cards) if (!seen.has(c.id)) { seen.add(c.id); const k = `${c.pid}|${c.grp}`; by.has(k) ? by.get(k).push(c) : by.set(k, [c]); }
    return [...by.values()].sort((a, b) => a[0].pid - b[0].pid || (a[0].grp < b[0].grp ? -1 : 1));
  };
  // The real sets first, as in everyCard: a card that's also in a collection of promos belongs to its set.
  for (const s of [...sets].sort((a, b) => !!a.mixed - !!b.mixed)) rows.set(s.slug, take(s.cards)); rows.set('', take(pockets));
  const all = [...sets.map(s => s.slug), ''].map(slug => [slug, rows.get(slug)]), first = new Map(); let product = 0, n = 0;
  const cards = all.map(([slug, list]) => { let last = 0; const steps = [], versions = [], back = []; for (const l of list) { steps.push(b36(l[0].pid - last)); last = +l[0].pid; versions.push(l.map(c => { place.set(c.id, n++); return LETTER(c.id.split('-')[1] ?? '', c.tags.includes('prize')); }).join('')); const g = l[0].grp; if (!first.has(g)) first.set(g, product); back.push(product === first.get(g) ? '' : b36(product - first.get(g))); product++; } return [slug, steps.join(' '), versions.join(' '), back.join(' ')]; });
  for (const s of sets) { const mine = new Set(rows.get(s.slug).flat().map(c => c.id)), more = [...new Set(s.cards.map(c => c.id))].filter(id => !mine.has(id)); if (more.length) also[s.slug] = more.map(id => place.get(id)); }
  // One text per set. of: card → the numbers of its binders.
  const column = (of, few, more) => {
    const texts = all.map(([, list]) => list.map(l => { const each = l.map(c => of(c).map(b36).join('.')); return each.every(x => x === each[0]) ? each[0] : each.join('/'); })); if (!few) return { at, ...more, of: texts.map(t => t.join(' ')) };
    const times = new Map(); for (const x of texts.flat()) times.set(x, (times.get(x) ?? 0) + 1); const used = [...times].sort((a, b) => b[1] - a[1]).map(x => x[0]), no = new Map(used.map((x, i) => [x, b36(i)])); return { at, ...more, all: used, of: texts.map(t => t.map(x => no.get(x)).join(' ')) };
  };
  const out = { cards: { at, sets: cards, also } }, nth = new Map(kinds.map((k, i) => [k.slug, i])), whole = all.flatMap(([, l]) => l.flat());
  // cost: of the cards with several Pokémon, one after the other. A Pokédex binder gives such a card to one of them, the dearest first.
  out.p = column(c => c.sp, false, { cost: whole.filter(c => c.sp.length > 1).map(c => c.price ?? 0) });
  // Behind the kinds stands one more number: a golden frame on a card that isn't one of the gold cards (withRims in shelves.js).
  out.kind = column(c => [...c.tags.map(t => nth.get(t)).filter(i => i !== undefined).sort((a, b) => a - b), ...(c.rim && !c.tags.includes('gold') ? [kinds.length] : [])], true, { sum: markOf(kinds) });
  for (const [k, list] of Object.entries(lists)) { const by = new Map(); list.forEach(({ cards }, i) => { for (const id of new Set(cards.map(c => c.id))) by.has(id) ? by.get(id).push(i) : by.set(id, [i]); }); out[k] = column(c => by.get(c.id) ?? [], k === 'c', { sum: markOf(list) }); }
  return out;
}
