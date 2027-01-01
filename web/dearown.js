// How much of each binder on "The most expensive …" is someone's own, and what the rest costs (dearest.js brings this in only for someone who has cards).
// data/all.json has every version with its card, its price and its Pokémon. Which Trainer, artist or kind of card it belongs to is in data/in/ (seekown.js).
import { PRIZES } from './names.js';
import { getJson } from './pages.js';
import { unpackCards, unpackColumn } from './seekown.js';

// Every version once: { id, card, price, prize, own, at: its place among the versions of its card }
export function versions(all, ids, order = {}) {
  const mine = new Set(ids), out = new Map(), sets = new Map(), times = new Map(), read = text => (text ? text.split(';') : []).map(x => { const [id, card, price, kin = ''] = x.split('|'), dash = id.indexOf('-'), v = { id, card, price: price === '' ? 0 : +price, prize: kin.endsWith('!'), kin: kin.replace('!', '').split('.').filter(Boolean), own: mine.has(id) || dash > 0 && mine.has(id.slice(0, dash)), at: times.get(card) ?? 0 }; times.set(card, v.at + 1); if (order[card]) v.at = parseInt(order[card][v.at], 36); out.set(id, v); return v; });
  for (const [slug, text] of all.sets) sets.set(slug, read(text)); read(all.rest); return { by: out, sets };
}
// What a binder shows: no prize and staff cards, unless there's nothing else or it's about those (every). → { all: [own, how many, what's missing costs], one: the same with one of each card, which is the first version there is }
export function tallied(l, every) {
  if (!every && l.some(v => !v.prize)) l = l.filter(v => !v.prize); const cards = new Map(); let got = 0, left = 0;
  for (const v of l) { if (v.own) got++; else left += v.price; const c = cards.get(v.card); if (!c) cards.set(v.card, { own: v.own, price: v.price, at: v.at }); else { c.own ||= v.own; if (v.at < c.at) { c.at = v.at; c.price = v.price; } } }
  let has = 0, lacks = 0; for (const c of cards.values()) if (c.own) has++; else lacks += c.price; return { all: [got, l.length, left], one: [has, cards.size, lacks] };
}
// what: 'set', 'p', 't', 'artist' or 'kind'. rows: the page's, each with its key, n, n1 and i, its number among the build's lists. → Map key → what tallied() says. Where the numbers of a page from yesterday and today's files differ, there's nothing for that binder.
export async function ownOf({ what, rows, ids, get = getJson }) {
  const [all, more, inside, cards] = await Promise.all([get('data/all.json'), get('data/outside.json'), ...(what === 'set' || what === 'p' ? [] : [get(`data/in/${what}.json`), get('data/in/cards.json')])]), { by, sets } = versions(all, ids, more.order), lists = new Map(), out = new Map();
  if (what === 'p') for (const v of by.values()) for (const id of v.kin) lists.has(+id) ? lists.get(+id).push(v) : lists.set(+id, [v]);
  if (cards) { const base = await unpackCards(cards), column = await unpackColumn(inside, base), name = i => base.code[i] ? `${base.pid[i]}-${base.code[i]}` : String(base.pid[i]); for (const [i, l] of column) lists.set(i, l.map(x => by.get(name(x))).filter(Boolean)); }
  for (const r of rows) {
    const slug = r.key.slice(what.length + 1), l = what === 'set' ? sets.get(slug) : lists.get(r.i); if (!l?.length) continue; const t = tallied(l, what !== 'set' && PRIZES.has(slug));
    // A set counts its master set, and one of each of all its cards.
    if (what === 'set' && more.not[slug]) { const no = new Set(more.not[slug].split(' ')); t.all = tallied(l.filter(v => !no.has(v.id))).all; }
    if (t.all[1] === r.n && t.one[1] === r.n1) out.set(r.key, { all: [t.all[0], t.all[2]], one: [t.one[0], t.one[2]] });
  }
  return out;
}
