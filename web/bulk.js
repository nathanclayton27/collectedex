// A whole list of cards at TCGplayer: a link to its list page (Mass Entry) with every card's product number in it. Condition and printing are chosen there, for the whole list.
// A card, its reverse holo and its 1st Edition are one product there, and a link can't say which is meant: asked for two of it, TCGplayer takes the cheapest printing twice. So each printing gets a list of its own, and printing says what to tick.
// More than 8,192 bytes and that page stays empty, so a long list becomes several links. The one with a partner number has the address in it once more encoded, which counts too.
import { rel } from './shops.js';

const PAGE = 'https://www.tcgplayer.com/massentry?productline=Pokemon&c=', MOST = 8000;
const wrap = (url, id) => id ? `https://partner.tcgplayer.com/c/${id.impact}/${id.ad}/21018?u=${encodeURIComponent(url)}` : url;
const NAMES = { n: 'Normal', h: 'Holofoil', r: 'Reverse Holofoil', 1: '1st Edition', '1h': '1st Edition Holofoil', u: 'Unlimited', uh: 'Unlimited Holofoil' }, REVERSES = 200205; // since then there are reverse holos
const said = hows => [...hows].sort().map(h => NAMES[h]).join(' and ').replace('1st Edition and 1st Edition Holofoil', 'the 1st Editions');
// cards: [{ id, price, d: its month, 202108 }], one entry for each copy wanted, the most important first. known: the ids of all versions that are known of, wanted or not → [{ url, cards, sum, without, printing: 'tick only Reverse Holofoil', paid, rel }]
export function bulk(cards, { ids = {}, known = [] } = {}) {
  const versions = new Map(), split = id => { const [no, ...how] = String(id).split('-'); return [no, how.join('-')]; }; for (const id of [...known, ...cards.map(c => c.id)]) { const [no, how] = split(id); (versions.get(no) ?? versions.set(no, new Set()).get(no)).add(how); }
  // Most are found with everything ticked but the special ones; where a card comes with and without foil, each needs its own list, too.
  const groups = new Map(['', 'n', 'h', '1', 'r'].map(k => [k, { wanted: new Map(), hows: new Set(), not: new Set() }]));
  for (const c of cards) { const [no, how] = split(c.id), v = versions.get(no); if (!/^\d+$/.test(no)) continue; const g = groups.get(how === 'r' ? 'r' : /^1/.test(how) ? '1' : /^[nh]$/.test(how) && v.has('n') && v.has('h') ? how : ''), w = g.wanted.get(no) ?? g.wanted.set(no, { no, n: 0, sum: 0, without: 0 }).get(no);
    g.hows.add(how); w.n++; if (c.price == null) w.without++; else w.sum += c.price; if (v.has('r') || /^[nh]$/.test(how) && c.d >= REVERSES) g.not.add('r'); if (how === 'u' || v.has('1')) g.not.add('1'); if (how === 'uh' || v.has('1h')) g.not.add('1h'); }
  return [...groups].flatMap(([k, g]) => links([...g.wanted.values()], ids, k ? `tick only ${said(g.hows)}` : g.not.size ? `untick ${said(g.not)}` : ''));
}
function links(wanted, ids, printing) {
  const lists = []; let now = null; const shut = () => { if (now) lists.push({ url: wrap(PAGE + now.parts.join('||'), ids.tcgplayer), cards: now.cards, sum: Math.round(now.sum * 100) / 100, without: now.without, printing, paid: !!ids.tcgplayer, rel: rel({ paid: !!ids.tcgplayer }) }); now = null; };
  const empty = wrap(PAGE, ids.tcgplayer).length, bar = ids.tcgplayer ? 6 : 2; // || or %7C%7C
  for (const w of wanted) { const part = `${w.n}-${w.no}`; if (now && now.size + bar + part.length > MOST) shut(); now ??= { parts: [], size: empty - bar, cards: 0, sum: 0, without: 0 }; now.parts.push(part); now.size += bar + part.length; now.cards += w.n; now.sum += w.sum; now.without += w.without; }
  shut(); return lists;
}
