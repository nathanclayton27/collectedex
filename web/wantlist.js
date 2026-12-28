// What the want list (want.js) keeps of a card so it can be shown without internet, and in which order the cards stand.
export const brief = (c, rarity = '') => ({ id: c.id, ...(c.mark && { mark: c.mark }), ...(c.pid && { pid: c.pid }), name: c.name, no: c.no ?? '', set: c.set, d: c.d ?? 0, kind: [c.variant === 'Normal' ? '' : (c.variant ?? '').replace('Reverse Holo', 'Reverse holo'), rarity].filter(Boolean).join(' · '), ...(c.price != null && { price: c.price }), ...(c.img && { img: c.img }) });
const plain = s => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
// Every word has to be somewhere in its name, number or set.
export const fits = (c, text) => { const all = plain(`${c.name} ${c.no} ${c.set} ${c.kind}`); return plain(text).split(/\s+/).every(w => all.includes(w)); };
// By set like the boxes on the tables, the newest first; in a set by number. [{ set, d, cards }]
export function bySet(cards) {
  const order = new Intl.Collator('en', { numeric: true }).compare, sets = new Map();
  for (const c of cards) { const s = sets.get(c.set) ?? { set: c.set, d: c.d, cards: [] }; s.d = Math.max(s.d, c.d); s.cards.push(c); sets.set(c.set, s); }
  for (const s of sets.values()) s.cards.sort((a, b) => order(a.no, b.no) || order(a.name, b.name) || order(a.id, b.id));
  return [...sets.values()].sort((a, b) => b.d - a.d || order(a.set, b.set));
}
