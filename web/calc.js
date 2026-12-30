// Everything that turns a card list into pockets, pages and totals.
// The binder pages, the landing page, the comparison page and the regression check all use this one file.

export const TAX = 0.0975;
export const SHIP = 0.65;

const group = c => String(c.grp ?? c.id);
const sum = (list, f) => list.reduce((a, c) => a + f(c), 0);

export const sortCards = cards => cards.slice().sort((a, b) =>
  (a.gd ?? a.d) - (b.gd ?? b.d) ||
  group(a).localeCompare(group(b), undefined, { numeric: true }) ||
  (a.vo ?? 0) - (b.vo ?? 0));

// Puts api/prices answers on the cards. Without one, a card keeps its reference price.
export const withPrices = (cards, prices) => cards.map(c => {
  const p = prices?.[c.id];
  return { ...c, ref: +c.price, price: p ? p.price : +c.price, status: p?.status ?? 'failed', review: p?.review, low: p?.low, mid: p?.mid, asOf: p?.asOf };
});

// Where a page's prices came from, and the sentence that says so.
export function priceState(cards) {
  const live = cards.filter(c => c.status === 'live');
  const asOf = live.reduce((a, c) => c.asOf > a ? c.asOf : a, '');
  return {
    mode: live.length ? 'live' : cards.some(c => c.status === 'off') ? 'off' : 'failed',
    asOf, older: live.filter(c => c.asOf < asOf).length, saved: cards.length - live.length, review: cards.filter(c => c.review).length,
  };
}

// The day the hand-checked binders were priced. TCGplayer has no usable price for some of those cards; theirs is from PriceCharting.
export const REF = 'Dec 26, 2026';
export const day = iso => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const pockets = n => n === 1 ? '1 pocket' : `${n.toLocaleString('en-US')} pockets`;

export function asOfText({ mode, asOf, older, saved, review }, where = '') {
  if (mode === 'off') return `Live prices are switched off. These are the reference prices from ${REF}.`;
  if (mode === 'failed') return `Live prices didn't load, so these are the reference prices from ${REF}.`;
  let text = `Prices as of ${day(asOf)}, from TCGplayer.`;
  if (saved) text += ` ${pockets(saved)} with no usable live price ${saved === 1 ? 'keeps its' : 'keep their'} ${REF} price.`;
  if (older) text += ` ${pockets(older)} couldn't be refreshed today and ${older === 1 ? 'shows' : 'show'} an earlier day's price.`;
  if (review) text += ` ${pockets(review)} marked !${where} ${review === 1 ? 'has a price' : 'have prices'} that may be wrong, so check before buying.`;
  return text;
}

// What to say next to one card's price, if anything.
export function priceLabel(c) {
  if (c.review === 'low') return `check this: the cheapest copy listed is ${money(c.low)}`;
  if (c.review === 'high') return `check this: copies are listed around ${money(c.mid)}`;
  if (c.review) return `check this: it was ${money(c.ref)} on ${REF}`;
  return {
    'no-sales': `no recent sales, ${REF} price`,
    listing: `listing price, no sales, ${REF}`,
    pinned: `${REF} price, not live`,
    doubtful: `${REF} price: today's doesn't match the copies for sale`,
    'not-listed': `not in today's feed, ${REF} price`,
    unpriced: 'no recent sales',
  }[c.status] ?? '';
}

// One pocket per card art: the owned one if there is one, otherwise the first printing.
export function onePerCard(cards) {
  const best = new Map();
  for (const c of cards) {
    const cur = best.get(group(c));
    if (!cur || (c.owned && !cur.owned) || (!cur.owned && !c.owned && (c.vo ?? 0) < (cur.vo ?? 0))) best.set(group(c), c);
  }
  return cards.filter(c => best.get(group(c)) === c);
}

// The comparison page's "one per card" total: always the first printing, even where another one is already owned.
const firstPrintings = cards => onePerCard(cards.map(c => ({ ...c, owned: false })));

export const hasPrintings = cards => new Set(cards.map(group)).size < cards.length;

// How many cards from i on are the pieces of one card: 2 for a LEGEND or a Stadium in two parts, 4 for a V-UNION, else 1. pairStart: how many rows they take.
// While only some cards are shown, a piece may be missing, or another version of the same one comes first.
export const piecesAt = (cards, i) => { const a = cards[i]; if (!a.pairStart) return 1; const n = a.pairStart === 2 ? 4 : 2, l = cards.slice(i, i + n); return l.length === n && l.every(c => c.join === a.join) && new Set(l.map(group)).size === n ? n : 1; };

// Binder pages: 2×2, 3×3 or other sizes. The pieces of one card lie together: two side by side, four as a block. Where they don't fit anymore, pockets stay empty (null).
export function layout(cards, across = 2, down = across) {
  const pages = [], size = across * down; let page = [], from = 0; // from: nothing goes back in front of the card before
  const turn = () => { for (let i = 0; i < size; i++) page[i] ??= null; pages.push(page); page = []; from = 0; };
  for (let i = 0; i < cards.length;) {
    let n = piecesAt(cards, i); if (n === 4 && down < 2) n = 2; if (across < 2) n = 1;
    const spots = [0, 1, across, across + 1].slice(0, n), fits = at => (n === 1 || at % across < across - 1) && spots.every(s => at + s < size && !page[at + s]);
    let at = from; while (at < size && !fits(at)) at++;
    if (at >= size) { turn(); continue; }
    spots.forEach((s, k) => { page[at + s] = cards[i + k]; }); from = at + 1; i += n;
  }
  if (page.length) { for (let i = 0; i < page.length; i++) page[i] ??= null; pages.push(page); }
  return pages;
}

// What the cards still missing cost: at market (sub), and with tax and shipping (all).
export function totals(cards) {
  const owned = cards.filter(c => c.owned), missing = cards.filter(c => !c.owned);
  const sub = sum(missing, c => c.price), tax = sub * TAX, ship = missing.filter(c => c.price !== null).length * SHIP;
  return { owned, missing, market: sum(cards, c => c.price), sub, tax, ship, all: sub + tax + ship };
}

export const payUpTo = p => Math.max(Math.ceil(p * 1.15), Math.ceil(p + 2));

export const money = n => '$' + n.toFixed(2);
export const shortMoney = n => n >= 100 ? '$' + Math.round(n).toLocaleString('en-US') : money(n);
export const dollars = n => '$' + Math.round(n).toLocaleString('en-US');
const about = n => n < 1 ? money(n) : dollars(n);

// Fills {p:<pocket id>}, {p2:<pocket id>} and {top3} in page text with current prices.
export function fillText(text, cards) {
  const price = id => cards.find(c => c.id === id).price;
  return text
    .replace(/\{p:([^}]+)\}/g, (_, id) => about(price(id)))
    .replace(/\{p2:([^}]+)\}/g, (_, id) => '$' + (Math.round(price(id) * 20) / 20).toFixed(2))
    .replace('{top3}', () => cards.slice().sort((a, b) => b.price - a.price).slice(0, 3)
      .map(c => `${c.name} (${c.stamp ? `${c.set}, ${c.variant}` : c.set}, ~${dollars(c.price)})`).join(', '));
}

const median = list => {
  const s = list.slice().sort((a, b) => a - b), h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};

export const BANDS = [1, 10, 100, 1000];

// One comparison row for a binder.
export function summarize(binder, cards) {
  const one = onePerCard(sortCards(cards)), t = totals(cards), years = cards.map(c => +c.date.slice(-4));
  const top = cards.reduce((a, c) => c.price > a.price ? c : a);
  const bands = [0, 0, 0, 0, 0];
  for (const c of cards) bands[BANDS.filter(b => c.price >= b).length]++;
  return {
    key: binder.key, name: binder.collection,
    cards: cards.length, cardsOne: one.length, pages: Object.fromEntries([2, 3].map(across => [across, layout(sortCards(cards), across).length])),
    market: t.market, marketOne: sum(firstPrintings(sortCards(cards)), c => c.price),
    allIn: t.market * (1 + TAX) + cards.length * SHIP,
    left: t.sub, leftAllIn: t.all, leftOneAllIn: totals(one).all, owned: t.owned.length, ownedOne: totals(one).owned.length,
    median: median(cards.map(c => c.price)), top: { name: top.name, set: top.set, variant: top.variant }, topPrice: top.price, rest: t.market - top.price,
    bands, firstYear: Math.min(...years), lastYear: Math.max(...years), state: priceState(cards),
  };
}
