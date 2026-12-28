// Single cards for what someone typed, for pages where a card is chosen (shelf.js, plan.js): those of the first few binders the search finds.
import { binderOf, cardIn, load, loadTitles, needIndex, search, slugOfSet } from './app/data.js';

const once = l => { const seen = new Set(); return l.filter(c => c && !seen.has(c.id) && seen.add(c.id)); };
// Throws when the lists for the search don't load.
export async function findCards(text, most = 4) {
  await loadTitles(); const list = (search(text)?.list ?? []).slice(0, most);
  const got = await Promise.allSettled(list.map(async x => {
    await load(x.b); if (x.card) { const one = cardIn(x.b, slugOfSet(x.card.set), x.card.no); return one ? [one] : []; }
    return x.kind ? x.b.all.filter(c => c.tags.includes(x.kind.slug)) : x.b.all;
  }));
  // Single cards in the order they were found, then the binders' cards, the dearest first.
  const found = got.map((g, i) => ({ one: !!list[i].card, cards: g.value ?? [] })), dear = l => [...l].sort((x, y) => (y.price ?? 0) - (x.price ?? 0));
  const first = found.filter(f => f.one).flatMap(f => f.cards); return Object.assign(once([...first, ...found.filter(f => !f.one).flatMap(f => dear(f.cards))]), { exact: once(first).length }); // exact: how many at the start are the very cards that were typed
}
// The cards with these ids.
export async function cardsWith(ids) { if (!ids.length) return []; await needIndex(); const b = { key: '', slug: 'all', filter: {}, ids: () => ids }; await load(b); return b.all; }
// Cards of a list by itself: "mine=all" or "wish=all".
export async function cardsOf(key) { const b = binderOf(key); await load(b); return [...b.all].sort((x, y) => (y.price ?? 0) - (x.price ?? 0)); }
