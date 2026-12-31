// Where a card can be found, in the condition someone wants. Links only: what a shop asks for its copies is up to the shop.
import { counted } from './counted.js';
export const CONDITIONS = { nm: 'Near Mint', lp: 'Lightly Played or better', mp: 'Moderately Played or better', any: 'Any condition' };
const PRINTINGS = { n: 'Normal', h: 'Holofoil', r: 'Reverse Holofoil', 1: '1st Edition', u: 'Unlimited', '1h': '1st Edition Holofoil', uh: 'Unlimited Holofoil' };
const TCG = { nm: ['Near Mint'], lp: ['Near Mint', 'Lightly Played'], mp: ['Near Mint', 'Lightly Played', 'Moderately Played'] };
const CARDMARKET = { nm: 2, lp: 3, mp: 4 }; // their steps: Mint, Near Mint, Excellent, Good
const EBAY = { nm: ' (nm,"near mint") -damaged -"heavily played" -"moderately played"', lp: ' -damaged -"heavily played" -"moderately played"', mp: ' -damaged -"heavily played"' };

const plus = s => encodeURIComponent(s).replace(/%20/g, '+');
// A search only finds what has every word of it, so the set is called what sellers call it. Subsets go by the set they came in.
const SELLERS = [[/: (Galarian Gallery|Shiny Vault|Radiant Collection|Classic Collection)$| Trainer Gallery$| Classic Collection$/, ''], [/^SM Base Set$/, 'Sun & Moon'], [/^(XY|Sword & Shield|Scarlet & Violet) Base Set$/, '$1'], [/ Energies$/, ''], [/^McDonald's 25th Anniversary Promos$/, "McDonald's 2021"], [/^McDonald's Promos /, "McDonald's "],
  [/^(Deck Exclusives|League & Championship Cards|Miscellaneous Cards & Products|Prize Pack Series Cards|Southeast Asia Exclusives|Player Placement Trainer Promos)$/, ''], [/^.*Promos$/, 'Promo'], [/^Team Magma vs Team Aqua$/, 'Team Magma Team Aqua'], [/^Pokémon GO$/, 'Go'], [/^Trading Card Game Classic$/, 'TCG Classic']];
// PriceCharting's own names, as in its addresses: pokemon-mcdonalds-2014, pokemon-ex-latias-&-latios, pokemon-fire-red-&-leaf-green.
const CHARTS = [...SELLERS, [/^McDonald's /, 'McDonalds '], [/^EX Trainer Kit \d: /, 'EX '], [/^.* Trainer Kit: /, ''], [/^FireRed & LeafGreen$/, 'Fire Red & Leaf Green']];
const called = (set, names) => names.reduce((s, [from, to]) => s.replace(from, to), set ?? '');
export const query = (c, names = SELLERS) => [c.name.replace(/[★δ◇]/g, '').replace(/\(.*?\)/g, '').trim(), (c.nr ?? c.no).split('/')[0], called(c.set, names)].filter(Boolean).join(' ');

// A page at TCGplayer by way of the partner number, if there is one. from: where someone came from (cameFrom).
export const partner = (url, id, from = '') => id ? `https://partner.tcgplayer.com/c/${id.impact}/${id.ad}/21018?${from ? `subId1=${encodeURIComponent(from)}&` : ''}u=${encodeURIComponent(url)}` : url;
// What such a link says of a binder: its key if everybody has it, as p-charizard, set-base-set or kind-gold--151 (Impact wants letters and numbers there). Of someone's own only the sort, never its name or its cards.
const EVERYBODYS = /^(p|set|t|artist|kind|c|n|foil)=[a-z0-9-]{1,80}(\/[a-z0-9-]{1,60})?$/, OWN = { mine: 'my-collection', wish: 'wish-list', made: 'own-binder', plan: 'shared-binder', cards: 'shared-cards' };
export const cameFrom = key => !key || !counted() ? '' : EVERYBODYS.test(key) ? key.replace('=', '-').replace('/', '--') : OWN[key.split('=')[0]] ?? '';

// A paid link says so to search engines.
export const rel = s => s.paid ? 'sponsored noopener' : 'noopener';
// ids: the partner numbers in site/settings.json, if there are any. usd: how a price is written.
export function shops(c, { cond = 'mp', ids = {}, from = '', usd = String } = {}) {
  const any = cond === 'any', print = PRINTINGS[c.id.split('-')[1]], version = /^(Shadowless|1st Edition|Reverse holo)$/i.test(c.variant ?? '') ? ` ${c.variant}` : '';
  const tcg = c.url + (c.url.includes('/product/') && !c.url.includes('?') ? `?Language=English${any ? '' : `&Condition=${TCG[cond].map(plus).join('|')}`}${print ? `&Printing=${plus(print)}` : ''}` : '');
  const ebay = `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent('Pokemon ' + query(c) + version + ' -proxy -japanese' + (EBAY[cond] ?? ''))}&_sacat=183454`;
  return [
    { name: 'TCGplayer', price: any && c.low ? usd(c.low) : c.kept ? '' : usd(c.price), note: any && c.low ? 'cheapest copy, may be damaged' : c.price == null || c.kept ? 'copies for sale' : 'mostly Near Mint', url: partner(tcg, ids.tcgplayer, from), paid: !!ids.tcgplayer },
    // Cardmarket wants its prices shown elsewhere only with written consent.
    { name: 'Cardmarket', price: '', note: 'European sellers', url: c.facts?.cm?.id ? `https://www.cardmarket.com/en/Pokemon/Products?idProduct=${c.facts.cm.id}&language=1${any ? '' : `&minCondition=${CARDMARKET[cond]}`}${/^1/.test(c.id.split('-')[1] ?? '') ? '&isFirstEd=Y' : ''}${print === 'Reverse Holofoil' ? '&isReverseHolo=Y' : ''}` : `https://www.cardmarket.com/en/Pokemon/Products/Search?searchString=${encodeURIComponent(query(c))}` },
    { name: 'eBay', price: '', note: 'search listings', url: ids.ebay ? `${ebay}&mkevt=1&mkcid=1&mkrid=711-53200-19255-0&campid=${ids.ebay.campaign}&toolid=10001` : ebay, paid: !!ids.ebay },
    { name: 'PriceCharting', price: c.kept ? usd(c.price) : '', note: 'price history', url: `https://www.pricecharting.com/search-products?type=prices&q=${encodeURIComponent(query(c, CHARTS) + version)}` },
  ];
}
