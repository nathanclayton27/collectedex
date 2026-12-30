// A whole list of cards at TCGplayer: a link to its list page (Mass Entry) with every card's product number in it. Condition and printing are chosen there.
// More than 8,192 bytes and that page stays empty, so a long list becomes several links. The one with a partner number has the address in it once more encoded, which counts too.
import { rel } from './shops.js';

const PAGE = 'https://www.tcgplayer.com/massentry?productline=Pokemon&c=', MOST = 8000;
const wrap = (url, id) => id ? `https://partner.tcgplayer.com/c/${id.impact}/${id.ad}/21018?u=${encodeURIComponent(url)}` : url;
// cards: [{ id, price }], one entry for each copy wanted, the most important first. Two versions of one card can be the same product there: two copies then.
export function bulk(cards, { ids = {} } = {}) {
  const wanted = new Map(), lists = []; for (const c of cards) { const no = String(c.id).split('-')[0]; if (!/^\d+$/.test(no)) continue; const w = wanted.get(no) ?? wanted.set(no, { no, n: 0, sum: 0, without: 0 }).get(no); w.n++; if (c.price == null) w.without++; else w.sum += c.price; }
  let now = null; const shut = () => { if (now) lists.push({ url: wrap(PAGE + now.parts.join('||'), ids.tcgplayer), cards: now.cards, sum: Math.round(now.sum * 100) / 100, without: now.without, paid: !!ids.tcgplayer, rel: rel({ paid: !!ids.tcgplayer }) }); now = null; };
  const empty = wrap(PAGE, ids.tcgplayer).length, bar = ids.tcgplayer ? 6 : 2; // || or %7C%7C
  for (const w of wanted.values()) { const part = `${w.n}-${w.no}`; if (now && now.size + bar + part.length > MOST) shut(); now ??= { parts: [], size: empty - bar, cards: 0, sum: 0, without: 0 }; now.parts.push(part); now.size += bar + part.length; now.cards += w.n; now.sum += w.sum; now.without += w.without; }
  shut(); return lists;
}
