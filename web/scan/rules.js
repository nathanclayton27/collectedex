// What a row of answers from the camera means: when a card counts, which of several it is, and when it's still the same card lying there.
// cards: cardsOf(…) in cards.js. now: milliseconds. Nothing of a page is in here, for the tests.
// So long, and in so many looks, nothing may be seen until a card counts as taken away: the same one after that is another copy. In 227 made-up films of a card that only lies there, pushed, blurred, in glare or with a phone that jerks, it was out of sight for 370 ms at most (once for longer, under a hand); one that's changed for the next mostly for 500 to 900.
export const AWAY = 500, BLANK = 3;
const ASK = 5, DOUBT = 8, WAIT = 2500; // undecided looks until it's asked, and looks and time without an idea

// Each card once, the likely ones first
const choice = (cards, l) => { const out = []; for (const i of l) if (!out.some(o => cards.equal(o, i))) out.push(i); return out.slice(0, 12); };
// It's one of these. Cards of one name are the same card from several sets: the usual one counts, and the others are offered → { add: i, of: [i, …] }. Cards of different names are only shown → { ask: [i, …], sure: true }
export function settle(cards, l, list = []) {
  const of = choice(cards, l); if (!cards.energy(of[0]) && of.some(i => cards.name(i) !== cards.name(of[0]))) return { ask: of, sure: true };
  return { add: cards.usual(of.map(i => ({ i, score: Math.max(0, ...list.filter(x => cards.equal(x.i, i)).map(x => x.score ?? 0)) }))), of };
}

export function watcher(cards) {
  let lying = null, before = null, looks = 0, doubt = 0, since = 0, empty = 0, blank = 0, seen = []; // lying: { i, asked: [cards that were asked about] }
  const like = (a, b) => cards.equal(a, b) || cards.twins(a).includes(b), fresh = () => { before = null; looks = 0; doubt = 0; seen = []; };
  const there = i => lying && ((lying.i != null && like(lying.i, i)) || lying.asked.some(a => cards.equal(a, i)));
  const which = (l, list) => { fresh(); const r = settle(cards, l, list); if (r.of) lying = { i: r.add, asked: r.of }; return r; };
  return {
    get lying() { return lying; },
    // r: { state, list: [{ i, score }] } → { add: i }, with of: [i, …] when it could be one of those, too; { ask: [i, …], sure: whether it’s one of them }; { hint: 'still' } while it can't tell for a while; or null
    see(r, now) {
      if (r.state === 'none') { empty ||= now; if (++blank >= BLANK && now - empty >= AWAY) lying = null; fresh(); return null; }
      empty = blank = 0; const l = r.list.map(x => x.i);
      if (r.state === 'unsure') {
        before = null; if (!doubt++) since = now; if (l.some(there)) { doubt = 0; return null; }
        if (lying && now - since < WAIT) return null; // a hand in front of the card that's lying there
        return doubt >= DOUBT && now - since >= WAIT && l.length ? (fresh(), { ask: choice(cards, l), sure: false }) : now - since > 1000 ? { hint: 'still' } : null;
      }
      doubt = 0; const i = l[0]; if (r.state === 'which' ? l.some(there) : there(i)) { before = null; looks = 0; seen = []; return null; }
      // Basic Energies look alike in every set, so the others that look the same are always offered.
      const energy = cards.energy(i), sure = r.state === 'sure' && !energy, all = energy ? [...l.filter(x => cards.energy(x)), ...cards.twins(i)] : sure ? [i] : l; seen.push(...all); looks++;
      const same = before && before.sure === sure && (sure ? cards.equal(before.i, i) : cards.name(before.i) === cards.name(i) || before.l.some(x => cards.equal(x, i))); before = { i, sure, l: all };
      if (same && sure) { fresh(); lying = { i, asked: [] }; return { add: i }; }
      if (same || looks >= ASK) return which(same ? all : seen, r.list);
      return null;
    },
    // Somebody chose i, or none of them (null). The camera doesn't argue as long as this card lies there.
    chose(i, asked) { fresh(); empty = blank = 0; lying = { i, asked }; },
    // The camera was off
    forget() { fresh(); empty = blank = 0; lying = null; },
  };
}
