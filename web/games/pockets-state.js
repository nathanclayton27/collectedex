// Nine pockets: what's saved of a page, what it's worth, the signs to share, and the search. No screen in here either.
export const HAND = 12, LAST = 10;
export const flat = s => s.normalize('NFD').replace(/[\u0300-\u036f’'.]/g, '').toLowerCase().replace(/[^a-z0-9/&♀♂δ]+/g, ' ').trim();
const EMPTY = () => Array(9).fill(null), plainNo = w => w.replace(/(^|\/)([a-z]*)0+(?=\d)/g, '$1$2'), NUMBER = /^[a-z]{0,5}\d+[a-z]?(\/[a-z]*\d*)?$/;

// What was saved, or a new game. Only what can be true: known cards, each once, and never more used than there are.
export function stateOf(kept, by) {
  const s = { at: EMPTY(), pt: Array(9).fill(0), used: 0, wrong: [], six: {}, last: null, tries: [], done: false }; if (!kept || typeof kept !== 'object' || !Array.isArray(kept.a)) return s; const seen = new Set(), num = x => Number.isInteger(x) ? x : 0;
  kept.a.slice(0, 9).forEach((id, i) => { if (by.has(id) && !seen.has(id)) { seen.add(id); s.at[i] = by.get(id); s.pt[i] = Math.min(10, Math.max(1, num(kept.p?.[i]))); } });
  if (Array.isArray(kept.w)) s.wrong = kept.w.filter(w => Array.isArray(w) && w[0] >= 0 && w[0] < 9 && by.has(w[1])).slice(0, HAND).map(([i, id, why]) => ({ i, c: by.get(id), why: String(why ?? '').slice(0, 300) }));
  if (Array.isArray(kept.t)) s.tries = kept.t.filter(id => by.has(id)).slice(0, HAND).map(id => by.get(id)); if (kept.x && typeof kept.x === 'object') for (const [i, l] of Object.entries(kept.x)) if (i >= 0 && i < 9 && Array.isArray(l) && l.length === 6 && l.every(id => by.has(id))) s.six[i] = l.map(id => by.get(id));
  if (by.has(kept.l) && s.at.every(Boolean)) s.last = by.get(kept.l); s.used = Math.min(HAND, Math.max(num(kept.u), s.at.filter(Boolean).length)); s.done = !!kept.d || s.used >= HAND || s.last !== null; return s;
}
export const packed = s => ({ a: s.at.map(c => c?.id ?? 0), p: s.pt, u: s.used, w: s.wrong.map(w => [w.i, w.c.id, w.why]), t: s.tries.map(c => c.id), x: Object.fromEntries(Object.entries(s.six).map(([i, l]) => [i, l.map(c => c.id)])), l: s.last?.id ?? 0, d: s.done ? 1 : 0 });
export const sumOf = s => s.pt.reduce((a, b) => a + b, 0) + (s.last ? LAST : 0);
// Green for a card few would think of, orange for one everybody knows. Nothing in it says which cards they were.
export const signOf = (s, i) => !s.at[i] ? 0 : s.pt[i] >= 8 ? 3 : s.pt[i] >= 4 ? 2 : 1;
export const signsOf = s => [0, 3, 6].map(r => [0, 1, 2].map(j => ['⬛', '🟧', '🟨', '🟩'][signOf(s, r + j)]).join('')).join('\n') + (s.last ? ' ⭐' : '');

// ── looking a card up ── by the beginning of any word in its name or set, and by number. It never says what fits.
export function finder(D) {
  for (const c of D.all) { const [no, ...kit] = c.no.toLowerCase().split(' ').reverse(); c.key = ` ${flat(c.n)} ${flat(c.set)} ${kit.join(' ')} `; c.nr = no; }
  const suits = (c, w) => c.key.includes(` ${w}${/^\d+$/.test(w) ? ' ' : ''}`) || (NUMBER.test(w) && (w.includes('/') ? c.nr.startsWith(plainNo(w)) || c.nr.startsWith(w) : [c.nr.split('/')[0], c.nr.match(/^[a-z]*\d+/)?.[0]].some(n => n && (n === w || plainNo(n) === plainNo(w)))));
  return (text, only) => { const t = flat(text).split(' ').filter(Boolean), f = ` ${t.join(' ')}`, out = []; if (t.length || only) for (const c of only ?? D.all) if (t.every(w => suits(c, w))) out.push(c); return out.sort((a, b) => b.key.startsWith(f) - a.key.startsWith(f) || a.i - b.i); };
}
