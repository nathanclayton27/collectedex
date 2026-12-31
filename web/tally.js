import { REGION } from './names.js';

// What a list of cards amounts to: how many, what they cost, and how far each set and Pokémon is. all: data/all.json (see everyCard in build/shelves.js).
export function collect({ all, sets, eras, pokemon, ids, prizes = false }) {
  const mine = new Set(ids), has = id => mine.has(id) || mine.has(id.slice(0, id.indexOf('-') < 0 ? undefined : id.indexOf('-')));
  const about = new Map(sets.map(s => [s.slug, s])), who = new Map(), rows = [], best = [], inside = new Set(), series = new Map(eras.map(e => [e.slug, { name: e.name, versions: 0, value: 0 }]));
  const lists = new Map(); // key of a binder → its cards, for `few`
  const versions = [], distinct = new Set(), sum = { versions: 0, value: 0, unpriced: 0, cards: 0 };
  const tally = (slug, text) => {
    // One entry per card: whether any version of it is there, and the cheapest one.
    const cards = new Map(); let all = 0, own = 0;
    for (const x of text ? text.split(';') : []) {
      const [id, at, price, kin = ''] = x.split('|'), prize = kin.endsWith('!'), got = has(id), cost = price === '' ? null : +price;
      if (got) { sum.versions++; if (cost === null) sum.unpriced++; else sum.value += cost; best.push({ id, set: slug, price: cost ?? 0 }); versions.push({ id, cost: cost ?? 0, kin: (prize ? kin.slice(0, -1) : kin).split('.').filter(Boolean) }); inside.add(slug); const e = series.get(about.get(slug)?.era); if (e) { e.versions++; e.value += cost ?? 0; } }
      if (prize && !prizes && !got) continue; all++; own += got;
      const c = cards.get(at) ?? { id, got: false, low: null, kin: (prize ? kin.slice(0, -1) : kin).split('.').filter(Boolean) }; cards.set(at, c);
      c.got ||= got; if (cost !== null && (c.low === null || cost < c.low)) { c.low = cost; c.id = id; }
    }
    const list = [...cards.values()]; if (slug && list.some(c => c.got)) lists.set(`set=${slug}`, list); for (const [at, c] of cards) if (c.got) distinct.add(at); sum.cards = distinct.size;
    for (const [at, c] of cards) for (const id of c.kin) { const p = who.get(id) ?? new Map(); who.set(id, p); const e = p.get(at) ?? { id: c.id, got: false, low: null }; p.set(at, e); e.got ||= c.got; if (c.low !== null && (e.low === null || c.low < e.low)) { e.low = c.low; e.id = c.id; } }
    return { own, all, have: list.filter(c => c.got).length, cards: list.length, missing: list.reduce((a, c) => a + (c.got ? 0 : c.low ?? 0), 0) };
  };
  for (const [slug, text] of all.sets) { const r = tally(slug, text), s = about.get(slug); if (r.have && s) rows.push({ key: `set=${slug}`, name: s.name, ...r }); }
  tally('', all.rest);
  for (const [id, m] of who) { const l = [...m.values()]; if (l.some(c => c.got)) lists.set(id, l); who.set(id, { id: l.reduce((a, c) => c.low !== null && (!a || c.low < a.low) ? c : a, null)?.id, have: l.filter(c => c.got).length, cards: l.length, missing: l.reduce((a, c) => a + (c.got ? 0 : c.low ?? 0), 0), low: l.reduce((a, c) => c.low !== null && (a === null || c.low < a) ? c.low : a, null) }); }
  // The Pokédex: how many Pokémon there's a card of, and what the cheapest card of each of the others costs. A card with two Pokémon counts for one, as in the binder (withOwn in app/data.js).
  const alone = new Set(versions.filter(v => v.kin.length === 1).map(v => v.kin[0])), shared = versions.filter(v => v.kin.length > 1).sort((a, b) => b.cost - a.cost);
  const dex = (key, name, list) => { const lacks = [], taken = new Set(), out = { key, name, have: 0, cards: 0, missing: 0 }; for (const p of [...list].sort((a, b) => a.id - b.id)) { const x = who.get(String(p.id)); if (!x) continue; out.cards++; const v = alone.has(String(p.id)) || shared.find(v => v.kin.includes(String(p.id)) && !taken.has(v.id)); if (v) { out.have++; if (v !== true) taken.add(v.id); } else { out.missing += x.low ?? 0; if (x.id) lacks.push({ id: x.id, got: false, low: x.low }); } } lists.set(key, lacks); return out; };
  const regions = [...new Set(pokemon.map(p => p.gen))].filter(g => REGION[g]).sort((a, b) => a - b).map(g => dex(`c=first-cards-${REGION[g].toLowerCase()}`, `${REGION[g]} Pokédex`, pokemon.filter(p => p.gen === g)));
  // The fullest first; of two equally full ones, the larger.
  const full = (a, b) => b.have / b.cards - a.have / a.cards || b.cards - a.cards;
  // Some cards of a binder to show: the dearest that are missing, or once none is, the dearest there are.
  const few = (key, n = 3) => { const who = key.startsWith('p=') && pokemon.find(p => `p=${p.slug}` === key), l = lists.get(who ? String(who.id) : key) ?? [], gone = l.filter(c => !c.got); return { missing: gone.length > 0, ids: [...gone.length ? gone : l].sort((a, b) => (b.low ?? 0) - (a.low ?? 0)).slice(0, n).map(c => c.id) }; };
  return { ...sum, few, dex: [dex('c=first-cards', 'Every Pokémon', pokemon), ...regions], in: [...inside].filter(Boolean), best: best.sort((a, b) => b.price - a.price), eras: [...series.values()], sets: rows.sort(full), pokemon: pokemon.filter(p => who.get(String(p.id))?.have).map(p => ({ key: `p=${p.slug}`, name: p.name, ...who.get(String(p.id)) })).sort(full) };
}
// How the value of the cards has changed. past: what they cost on a few earlier days, [{ at: 'YYYY-MM-DD', of: { id: price } }], the newest last.
// Compared with a day about a week ago, or the first one there is, and only for cards that were there then too, so adding cards isn't a rise.
export function since(past, day, list) {
  const days = at => Math.round((Date.parse(day) - Date.parse(at)) / 864e5), old = (Array.isArray(past) ? past : []).filter(p => /^\d{4}-\d\d-\d\d$/.test(p?.at) && p.of && typeof p.of === 'object' && days(p.at) > 0);
  const from = old.findLast(p => days(p.at) >= 7) ?? old[0]; let change = 0, n = 0;
  if (from) for (const c of list) if (c.price && from.of[c.id] > 0) { change += c.price - from.of[c.id]; n++; }
  const keep = from ? old.slice(old.indexOf(from)) : []; if (!keep.length || days(keep.at(-1).at) >= 2) keep.push({ at: day, of: Object.fromEntries(list.filter(c => c.price).slice(0, 1500).map(c => [c.id, c.price])) });
  return { past: keep, from: n ? from.at : null, change: Math.round(change * 100) / 100 };
}
export const totalsOf = ({ versions, cards, value, unpriced }) => ({ versions, cards, value, unpriced });
