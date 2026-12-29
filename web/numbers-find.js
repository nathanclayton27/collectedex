// Which cards have a number, from all that's printed in the corner: 52/102, 003/017, TG05/TG30, SWSH123, SVP 046, A/28. For Add cards from any set (numbers-any.js).
// It works without a page, for the tests. all: data/numbers.json, every card once, by its set and number.
const plain = n => n.replace(/^0+(?=\d)/, '');
// "TG05/TG30" → what's in front of the slash and behind it, each as letters, number and the letter after it. of: null without a slash. "ONE", "B/RGB" and "226/S-P" have letters where others have a number.
export function parts(no) {
  const [a, b] = String(no ?? '').toUpperCase().replace(/\s+/g, '').split('/'), cut = s => { const m = /^(\D*)(\d+)(\D*)$/.exec(s); return m ? { pre: m[1], n: plain(m[2]), suf: m[3] } : { pre: s, n: '', suf: '' }; };
  return { ...cut(a), of: b === undefined ? null : cut(b.replace(/-/g, '')) };
}
// all → every card by its bare number, so one that's typed is found at once: { "52": [{ set, no, pre, n, suf, of }] }. Letters alone are under "".
export function shelve({ sets, cards }) {
  const by = new Map(); for (const row of cards) for (const x of row.split(',')) { const dot = x.indexOf('.'), no = x.slice(dot + 1); if (dot < 1 || !no) continue; const e = { set: sets[+x.slice(0, dot)], no, ...parts(no) }; by.has(e.n) ? by.get(e.n).push(e) : by.set(e.n, [e]); }
  return by;
}
// What someone typed so far → { hits, bare, more }. hits: the cards with this number. Letters may be left out, since a phone's keys here have none: 5/30 finds TG05/TG30 too.
// bare: without a slash and letters there's more to come, unless the card has no slash: those cards are here. more: whether something can still come behind it.
// codes: a promo's letters aren't in the list, they're its set's: Map of SVP → its sets.
export function find(text, by, codes = new Map()) {
  const t = String(text).toUpperCase().replace(/\s+/g, ''), slash = t.includes('/'), q = parts(t), none = { hits: [], bare: [], more: !t }; if (!t || t === '/' || t.split('/').length > 2) return none;
  const EN = q.pre.replace(/EN$/, ''), of = codes.get(q.pre) ?? codes.get(EN), front = e => (!q.pre || e.pre === q.pre || !e.pre && !!of?.has(e.set)) && (!q.suf || e.suf === q.suf), end = q.of;
  const back = e => !slash || !!e.of && (!end.pre || e.of.pre === end.pre) && (end.n ? e.of.n === end.n : !!end.pre), l = (by.get(q.n) ?? []).filter(front);
  const hits = !slash && !q.pre ? [] : l.filter(back), bare = !slash && !q.pre ? l.filter(e => !e.of?.n) : [];
  // Can it still become a number? 52/1 can, 52/199 can't. A zero in front may be all there is so far.
  const starts = (a, b) => a.startsWith(b === '0' ? '' : b), more = slash ? l.some(e => e.of && (end.n ? starts(e.of.n, end.n) && e.of.n !== end.n && !end.suf : !end.pre || starts(e.of.pre, end.pre))) : !q.n && [...codes.keys()].some(c => starts(`${c}EN`, q.pre)) || [...by].some(([n, x]) => starts(n, q.n) && x.some(e => n === q.n ? starts(e.pre, q.pre) || !!of : !q.suf && (!q.pre || starts(e.pre, q.pre) || !!of)));
  return { hits, bare, more };
}
// The likely ones first: from a set someone added cards from in the last minutes, then the newest. date: a set's address → when it came out.
export const order = (l, date, recent = lately()) => [...l].sort((a, b) => (recent[b.set] ?? 0) - (recent[a.set] ?? 0) || (date(b.set) ?? 0) - (date(a.set) ?? 0) || a.set.localeCompare(b.set) || a.no.localeCompare(b.no, 'en', { numeric: true }));
// The sets someone added cards from in the last twenty minutes, in this tab: { set: when }.
const KEY = 'binder-lately', SOON = 20 * 6e4;
export function lately(now = Date.now()) { try { return Object.fromEntries(Object.entries(JSON.parse(sessionStorage.getItem(KEY)) ?? {}).filter(([, t]) => now - t < SOON)); } catch { return {}; } }
export function addedFrom(set, now = Date.now()) { try { sessionStorage.setItem(KEY, JSON.stringify({ ...lately(now), [set]: now })); } catch {} }
