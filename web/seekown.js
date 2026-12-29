// How many of a binder's cards are someone's own, for the search (seek.js): the number the binder itself says when it's open, without loading it.
// data/in/*.json say for every version of every card which binders it's in (build/inside.js). They're loaded once, only for someone who has cards, and each sort of binder only when one of them is among the results.
// What a binder shows is decided in narrow, onePer and withOwn in app/data.js. The same rules are here once more, for numbers instead of cards; test/inside.test.js and deskqa's own.mjs hold one against the other.
import { getJson } from './pages.js';
import { PRIZES } from './names.js';
import { CODES } from './share.js';

// A version of a product as one letter: its place in CODES, from a on if it's a prize or staff card.
export const LETTER = (code, prize) => { const i = CODES.indexOf(code); return i < 0 ? prize ? 'z' : '9' : prize ? 'abcdefgh'[i] : String(i); };
// A mark of a list of binders. The files count along the lists the page already has; after an update of the site one of them may be older than the other, and then there's no number rather than a wrong one.
export const markOf = list => { let h = 7; for (const { slug } of list) { for (let i = 0; i < slug.length; i++) h = Math.imul(h, 31) + slug.charCodeAt(i) | 0; h = Math.imul(h, 31) + 10 | 0; } return (h >>> 0).toString(36); };

// ── the files ──
const breathe = () => new Promise(r => setTimeout(r)); // someone may be typing
// What's in cards.json, by a version's number: its card, its product, whether it's a prize card.
export async function unpackCards({ at, sets, also }) {
  const of = [], card = [], pid = [], prize = [], code = [], from = new Map(), range = new Map(), start = []; let p = 0, t = performance.now();
  for (const [slug, steps, versions, back] of sets) {
    const a = card.length, s = steps ? steps.split(' ') : [], v = versions.split(' '), b = back.split(' '); let last = 0;
    for (let i = 0; i < s.length; i++, p++) {
      last += parseInt(s[i], 36); if (!from.has(last)) from.set(last, p); start.push(card.length); const own = b[i] ? p - parseInt(b[i], 36) : p;
      for (const ch of v[i]) { const n = '0123456789'.indexOf(ch), at = n < 0 ? 'abcdefgh'.indexOf(ch) : n; card.push(own); pid.push(last); prize.push(n < 0); code.push(CODES[at] ?? null); of.push(p); }
    }
    range.set(slug, [a, card.length]); if (performance.now() - t > 8) { await breathe(); t = performance.now(); }
  }
  start.push(card.length); return { at, n: card.length, products: p, card, pid, prize, code, from, range, start, also, sizes: sets.map(s => s[1] ? s[1].split(' ').length : 0) };
}
// A column: Map of a binder's number → its versions.
export async function unpackColumn({ of, all, cost }, base) {
  const lists = new Map(), several = new Map(), known = all?.map(x => x.split('/').map(v => v ? v.split('.').map(n => parseInt(n, 36)) : [])), read = x => known ? known[parseInt(x, 36)] : x.split('/').map(v => v ? v.split('.').map(n => parseInt(n, 36)) : []); let p = 0, paid = 0, t = performance.now();
  for (let s = 0; s < of.length; s++) {
    const text = of[s].split(' '); for (let k = 0; k < base.sizes[s]; k++, p++) { const each = text[k] ? read(text[k]) : [[]]; for (let i = base.start[p], j = 0; i < base.start[p + 1]; i++, j++) { const l = each.length > 1 ? each[j] : each[0]; for (const b of l) { const have = lists.get(b); if (have) have.push(i); else lists.set(b, [i]); } if (cost && l.length > 1) several.set(i, { of: l, cost: cost[paid++] }); } }
    if (performance.now() - t > 8) { await breathe(); t = performance.now(); }
  }
  if (p !== base.products) throw new Error('data/in: two files that don’t fit together'); return Object.assign(lists, { several });
}
export function owner(get = getJson) {
  let base; const columns = new Map(), here = new Map(), cards = () => base ??= get('data/in/cards.json').then(unpackCards).catch(e => { base = null; throw e; });
  const column = what => { if (!columns.has(what)) columns.set(what, Promise.all([get(`data/in/${what}.json`), cards()]).then(async ([f, b]) => { if (f.at !== b.at) throw new Error(`data/in/${what}.json is from another day`); const c = await unpackColumn(f, b); c.sum = f.sum; here.set(what, c); here.set('cards', b); }).catch(e => { columns.delete(what); throw e; })); return columns.get(what); };
  // What a binder's number needs. set: only the cards; a Pokédex: its cards and which Pokémon they show.
  const needs = (key, kind) => [...new Set([key.startsWith('set=') ? null : key.slice(0, key.indexOf('=')), kind && 'kind', /^c=first-cards/.test(key) && 'p'].filter(Boolean))];
  let own = null, told = new Map();
  return {
    // Everything these results need, [{ key, kind }].
    need: async list => { await cards().then(b => here.set('cards', b)); await Promise.all([...new Set(list.flatMap(x => needs(x.key, x.kind)))].map(column)); },
    ready: (key, kind) => here.has('cards') && needs(key, kind).every(k => here.has(k)),
    // ids: someone's cards. A card saved without its version stands for all of them, as in pages.js.
    mine(ids) { own = ids; told = new Map(); this.flags = null; },
    // How many of a binder, or of one kind of card in it: [own, all], or null when it can't be said. lists: { t: the binders of that sort, …}. prints: every version counts, else one per card. prizes: with prize and staff cards. frame: gold cards with the golden frames.
    count(key, { lists, id, kind, frame, prints, prizes }) {
      const b = here.get('cards'), name = `${key}|${kind ?? ''}|${frame ? 1 : 0}|${+prints}${+prizes}`; if (!this.ready(key, kind) || !own) return null; if (told.has(name)) return told.get(name);
      const f = this.flags ??= flagsOf(b, own), what = key.slice(0, key.indexOf('=')), slug = key.slice(what.length + 1), numbered = (sort, slug) => { const l = lists[sort], c = here.get(sort); if (c.fits === undefined || c.list !== l) { c.list = l; c.fits = markOf(l) === c.sum; c.at = new Map(l.map((x, i) => [x.slug, i])); } return c.fits ? c.get(c.at.get(slug)) : null; };
      let all = null; if (what === 'set') { const r = b.range.get(slug); if (r) { all = b.also[slug]?.slice() ?? []; for (let i = r[0]; i < r[1]; i++) all.push(i); } } else all = what === 'p' ? here.get('p').get(id) : numbered(what, slug);
      if (what === 'kind' && slug === 'gold' && frame && all) all = [...all, ...here.get('kind').get(lists.kind.length) ?? []];
      const chosen = kind && numbered('kind', kind); if (!all || kind && (!chosen || what === 'c' && /^first-cards/.test(slug))) { told.set(name, null); return null; }
      const dex = what === 'c' && /^first-cards/.test(slug); if (dex) all = inDex(all, f, b, here.get('p'));
      // Prize and staff cards are left out, except someone's own, and except where there's nothing else.
      const hide = !prizes && !PRIZES.has(slug) && !PRIZES.has(kind) && all.some(i => !b.prize[i] || f[i]); let mine = 0, n = 0; const seen = new Map(), only = chosen && new Set(chosen);
      for (const i of all) { if (hide && b.prize[i] && !f[i] || only && !only.has(i)) continue; if (prints) { n++; mine += f[i]; } else { const was = seen.get(b.card[i]); if (was === undefined) { n++; mine += f[i]; seen.set(b.card[i], f[i]); } else if (!was && f[i]) { mine++; seen.set(b.card[i], 1); } } }
      const r = n ? [mine, n] : null; told.set(name, r); return r;
    },
  };
}
// 1 for each version someone has.
function flagsOf(b, ids) { const f = new Uint8Array(b.n); for (const id of ids) { const [pid, code] = id.split('-'); for (let p = b.from.get(+pid); p !== undefined && p < b.products && b.pid[b.start[p]] === +pid; p++) for (let i = b.start[p]; i < b.start[p + 1]; i++) if (code === undefined || b.code[i] === code) f[i] = 1; } return f; }
// A Pokédex has one pocket for each Pokémon. Someone who has another card of it than the first one sees that one there, and no card twice (inDex in app/data.js).
function inDex(stock, f, b, mons) {
  const taken = new Set(stock), who = new Map(); for (const [id, l] of mons) for (const i of l) if (taken.has(i) && !who.has(i)) who.set(i, mons.several.get(i)?.of[0] ?? id);
  const rank = i => mons.several.has(i) ? 1 : 0, first = [...stock].sort((x, y) => who.get(x) - who.get(y));
  return first.map(i => { if (f[i]) return i; const l = (mons.get(who.get(i)) ?? []).filter(x => f[x] && !taken.has(x)).sort((x, y) => rank(x) - rank(y) || (rank(x) ? mons.several.get(y).cost - mons.several.get(x).cost : 0) || b.pid[x] - b.pid[y] || x - y); if (!l.length) return i; taken.add(l[0]); return l[0]; });
}
