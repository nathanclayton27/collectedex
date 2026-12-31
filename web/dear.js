// "The most expensive …" (web/dearest.html): what the build and the page's own script both need, so the list is the same in the page itself and after a choice.
// A row's numbers: [value, cards, cards without a price] of the whole binder, then [value, cards] with one of each card, then the year for sets.
export const packed = r => [r.sum.toFixed(2), r.n, r.none, r.one.toFixed(2), r.n1, r.y ?? ''].join(' ');
export const unpacked = s => { const [sum, n, none, one, n1, y] = s.split(' '); return { sum: +sum, n: +n, none: +none, one: +one, n1: +n1, y }; };
// The most valuable first. The same value to the cent is the same place, and then it goes by name. → [{ …row, value, cards, place, share: of the first one's value }]
export function placed(rows, one = false) {
  const cents = r => Math.round((one ? r.one : r.sum) * 100), l = [...rows].sort((a, b) => cents(b) - cents(a) || a.name.localeCompare(b.name, 'en', { numeric: true })), top = l.length ? cents(l[0]) : 0; let place = 0, was = -1;
  return l.map((r, i) => { const v = cents(r); if (v !== was) { place = i + 1; was = v; } return { ...r, value: v / 100, cards: one ? r.n1 : r.n, place, share: top ? v / top : 0 }; });
}
const count = n => n.toLocaleString('en-US');
export const worth = n => n >= 100 ? '$' + count(Math.round(n)) : '$' + n.toFixed(2);
// "332 cards, 2003, 33 without a price": the last only where it's more than a few.
export const facts = (r, one = false) => { const n = one ? r.n1 : r.n; return [`${count(n)} card${n === 1 ? '' : 's'}`, r.y, !one && r.none / r.n > .02 && `${count(r.none)}\u00a0without a price`].filter(Boolean).join(', '); };
// Someone's own: "46 of 220, $35,729 to go". got: how many they have, left: what the others cost.
export const owned = (r, got, left, one = false, short = false) => { const n = one ? r.n1 : r.n; return got >= n ? 'You have them all' : got && !short ? `${count(got)} of ${count(n)}, ${worth(left)} to go` : `${count(got)} of ${count(n)}`; };

// The five lists: key of their binders, page, tab, heading, heading with one of each card, what counts.
export const LISTS = [
  { what: 'set', page: 'most-expensive-master-sets', tab: 'Sets', title: 'The most expensive Pokémon master sets', one: 'The most expensive Pokémon sets', all: 'Master set' },
  { what: 'p', page: 'most-expensive-pokemon', tab: 'Pokémon', title: 'The most expensive Pokémon to collect', all: 'Every version' },
  { what: 't', page: 'most-expensive-trainer-cards', tab: 'Trainers', title: 'The most expensive Trainer binders', all: 'Every version' },
  { what: 'artist', page: 'most-expensive-artists', tab: 'Artists', title: 'The most expensive artist binders', all: 'Every version' },
  { what: 'kind', page: 'most-expensive-kinds-of-card', tab: 'Kinds of card', title: 'The most expensive kinds of card', all: 'Every version' },
];
// Where the button "Compare binders" leads from a list of binders: the page of that sort. Collections have none, so they get the charts.
export const pageOf = what => LISTS.find(l => l.what === what)?.page ?? `${LISTS[0].page}?of=${what}`;
// 1st, 2nd, 3rd, 11th, 1,022nd: a binder's place, said on the front page.
export const nth = n => `${count(n)}${/1\d$/.test(n) ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th'}`;
