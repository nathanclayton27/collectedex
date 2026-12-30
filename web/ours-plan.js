// One binder that several people fill (ours.js): everything about it that can be worked out without a page. The database it's kept in: supabase/shared.sql.

// Which binders can be shared: those that are the same for everybody. Not someone's own list, not the kinds with thousands of cards, which are put together era by era, and not the Pokédex ones, where everybody's own card stands in the pocket.
export const canShare = b => !!b && !b.large && !b.ids && !b.dex && /^(p|set|artist|t|c|kind)=[0-9a-z-]{1,80}$/.test(b.key ?? '');
export const PEOPLE = 6, BINDERS = 10; // the database holds to these too
// A color for each seat. The letter on it says the same, for whoever can't tell two of them apart.
export const COLORS = ['#9dffd0', '#ffc24d', '#ff94cf', '#7cd4ff', '#c9b0ff', '#ff9d85'];

// ── its pockets ── One for each card, whichever version of it someone has. The same for everybody, whatever their own settings are.
// cards: from the binder's file. A Pokémon's file holds its whole family (members), and only its own cards count.
export function pocketsOf(cards, { members, slug } = {}) {
  const me = members && (members.find(m => m.slug === slug) ?? members[0]), by = new Map();
  for (const c of cards) { if (me && !c.sp?.includes(me.id)) continue; const k = c.grp ?? c.id; by.has(k) ? by.get(k).push(c) : by.set(k, [c]); }
  return [...by.values()].map(all => { const card = all.reduce((a, c) => (c.vo ?? 0) < (a.vo ?? 0) ? c : a); return { id: card.id, card, all, prize: all.every(c => c.tags?.includes('prize')) }; });
}
// Prize and staff cards have a pocket only where somebody has one, or where there's nothing else.
export function shown(pockets, members) { if (pockets.every(p => p.prize)) return pockets; const got = new Set(members.flatMap(m => m.cards)); return pockets.filter(p => !p.prize || p.all.some(c => got.has(c.id))); }
// The ones of these cards that someone has, as ids: what goes to the database.
export const ownIn = (pockets, has) => pockets.flatMap(p => p.all.filter(has).map(c => c.id)).sort();
export const alike = (a, b) => a.length === b.length && [...a].sort().join() === [...b].sort().join();

// ── who has what ── For each pocket: who has it, and who looks for it as long as nobody does.
export function whose(pockets, members) {
  const sets = members.map(m => [m, new Set(m.cards), new Set(m.looks)]);
  return pockets.map(p => { const has = sets.filter(([, got]) => p.all.some(c => got.has(c.id))).map(([m]) => m); return { has, looks: has.length ? null : sets.find(([, , l]) => p.all.some(c => l.has(c.id)))?.[0] ?? null }; });
}
// The pockets a view shows, by their number. view: all, none (nobody has it) or somebody's id.
export const seenIn = (view, who) => who.flatMap((w, i) => view === 'all' || (view === 'none' ? !w.has.length : w.has.some(m => m.id === view)) ? [i] : []);
export const countOf = (id, who) => who.filter(w => id ? w.has.some(m => m.id === id) : w.has.length).length;

// ── words ──
const letter = (name, n) => { const l = [...name].filter(x => /[\p{L}\p{N}]/u.test(x)).slice(0, n); return l.length ? l[0].toLocaleUpperCase('en-US') + l.slice(1).join('') : '?'; };
// One letter for each, or two where the first is the same.
export function letters(members) { const one = members.map(m => letter(m.name, 1)); return Object.fromEntries(members.map((m, i) => [m.id, one.filter(x => x === one[i]).length > 1 ? letter(m.name, 2) : one[i]])); }
export const listed = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`;
// "You and Papa have it.", "Papa has it.", "Mia is looking for it.", "Nobody has it." Which version, where it isn't just the ordinary one: "Papa (1st Edition) has it."
export function says({ has, looks }, me, pocket) {
  const which = m => { if (!pocket || pocket.all.length < 2) return ''; const got = new Set(m.cards), l = pocket.all.filter(c => got.has(c.id)), v = l.map(c => c.variant).filter(Boolean); return v.length && (l.length > 1 || l[0].id !== pocket.id) ? ` (${v.join(', ')})` : ''; };
  if (has.length) { const first = [...has].sort((a, b) => (b.id === me) - (a.id === me)); return `${listed(first.map(m => (m.id === me ? 'You' : m.name) + which(m)))} ${has.length === 1 && has[0].id !== me ? 'has' : 'have'} it.`; }
  return looks ? looks.id === me ? 'You’re looking for it.' : `${looks.name} is looking for it.` : 'Nobody has it.';
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], days = d => Date.parse(d + 'T00:00:00Z') / 864e5;
// The day somebody's cards last came in ("2026-11-28"): "today", "yesterday", "Nov 28", or with its year if that's another one.
export function dayOf(seen, today) { if (!/^\d{4}-\d\d-\d\d$/.test(seen ?? '')) return ''; const n = days(today) - days(seen); if (n < 1) return 'today'; if (n < 2) return 'yesterday'; const [y, m, d] = seen.split('-'); return `${MONTHS[m - 1]} ${+d}${y === today.slice(0, 4) ? '' : `, ${y}`}`; }
export const stale = (seen, today) => days(today) - days(seen) > 6; // long enough ago to say so without being asked
const NOT_IN_NAMES = /[\u2000-\u2018\u201a-\u2bff\u3000-\u3004\u3007-\u303f\ufe00-\ufe0f\u034f\u115f\u1160\u17b4\u17b5\u180b-\u180f\u3164\uffa0\u{1d400}-\u{1d7ff}\u{1f000}-\u{1ffff}\u{e0000}-\u{10ffff}]/gu;
// What someone calls themselves: letters, spaces, ’ and -, as the database wants it. '' if nothing is left of it.
// Wide, bold and other dressed-up letters become ordinary ones. What nobody can see goes, as do signs that count as letters here but not there. 々 stays, it's in names (奈々).
export const nameFrom = text => [...String(text ?? '').replace(/['`´‘]/g, '’').normalize('NFKC').replace(/[^\p{L}\p{M} ’-]/gu, '').replace(NOT_IN_NAMES, '').replace(/ +/g, ' ').trim()].slice(0, 20).join('').trim();
export const titleFrom = text => [...String(text ?? '').replace(/[\p{C}\u2028\u2029\u115f\u1160\u2800\u3164\uffa0]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 60).join('').trim();

// ── where they lie ── The number of columns with which n cards become largest in w by h, as long as they don't get narrower than min. Then they get min and the list scrolls.
const RATIO = 1.397; // height of a card by its width
export function fit(n, w, h, { gap = .08, min = 26, most = 190 } = {}) {
  if (!n || w <= 0 || h <= 0) return { w: min, g: 2, cols: 1, scrolls: false }; let best = { s: 0, c: 1 };
  for (let c = 1; c <= n; c++) { const rows = Math.ceil(n / c), s = Math.min(w / (c + (c - 1) * gap), h / (rows * RATIO + (rows - 1) * gap)); if (s > best.s) best = { s, c }; }
  if (best.s >= min) { const s = Math.min(best.s, most); return { w: Math.floor(s * 10) / 10, g: Math.floor(s * gap * 10) / 10, cols: best.c, scrolls: false }; }
  const cols = Math.max(1, Math.floor((w + min * gap) / (min * (1 + gap)))), s = Math.min(most, w / (cols + (cols - 1) * gap)); return { w: Math.floor(s * 10) / 10, g: Math.floor(s * gap * 10) / 10, cols, scrolls: true };
}
// A page of nine, or two of them side by side: how wide its cards are, and where each one lies. On a phone on its side nine would be tiny: there the page scrolls, with a good part of the second row showing.
export function leaf(w, h, two, min = 60) { const across = two ? 6 : 3, gap = .06, mid = two ? .5 : 0, most = w / (across + (two ? 6 : 2) * gap + mid), all = h / (3 * RATIO + 2 * gap), scrolls = all < Math.min(min, most), s = Math.min(most, scrolls ? Math.max(min, h / (1.7 * RATIO)) : all); return { scrolls, w: Math.floor(s * 10) / 10, g: Math.floor(s * gap * 10) / 10, mid: Math.floor(s * mid * 10) / 10 }; }
export const cellOf = (i, two) => { const k = i % 9, right = two && Math.floor(i / 9) % 2; return [Math.floor(k / 3) + 1, k % 3 + 1 + (right ? 4 : 0)]; }; // the column between the pages is the fourth
export const pagesOf = n => Math.max(1, Math.ceil(n / 9));

// ── addresses ── Behind #, where no server sees them: ours#<binder>, ours#join=<code>, ours#start=set=base-set.
export function asked(hash) {
  const h = String(hash ?? '').replace(/^#/, ''); if (/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(h)) return { id: h };
  if (h.startsWith('join=')) return { join: h.slice(5).match(/^[0-9a-f]{32}/)?.[0] ?? '' }; // a chat may have stuck a period to its end
  const key = h.startsWith('start=') && h.slice(6); return key && canShare({ key }) ? { start: key } : {};
}
