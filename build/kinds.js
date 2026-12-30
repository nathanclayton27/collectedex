// "Kinds of card" (web/kinds.html): every kind that has a binder, each with the spot on a real card that tells it from the others. The spots are set by hand in site/lens.json.
// A kind that isn't there yet, or whose card is gone, gets the first picture of its binder, and the build says so.
import { many, num, short, span, text } from './lists.js';

const OURS = s => s.startsWith('https://assets.tcgdex.net/'), WIDE = 42.5, SHAPE = 1.5, CARD = 600 / 825, into = (v, a, z) => Math.max(a, Math.min(z, v)); // width : height of a window and of the pictures
// The window around a spot: left edge, upper edge and width in thousandths, inside the card's round corners. side: of the card turned to the right, as BREAK and LEGEND are held.
export function windowAt([x, y], wide = WIDE, side = 0) { const w = side ? wide * CARD : wide, h = w / SHAPE * (side ? 1 / CARD : CARD), rim = 1.2; return [into(x - w / 2, rim, Math.max(rim, 100 - rim - w)), into(y - h / 2, .8, 99.2 - h), w].map(v => Math.round(v * 10)); }
export const tall = (w, side) => Math.round(w / SHAPE * (side ? 1 / CARD : CARD)); // how high it is

// What's printed there, and how to say it
const STAR = 'M12 2.500l2.900 6.300 6.900.700-5.200 4.600 1.500 6.800L12 17.400l-6.100 3.500 1.500-6.800L2.200 9.500l6.900-.700z', LINE = ' fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"', DRAW = { '●': '<circle cx="12" cy="12" r="7.500"/>', '◆': '<path d="M12 3l8 9-8 9-8-9z"/>', '★': `<path d="${STAR}"/>`, '☆': `<path d="${STAR}"${LINE}/>`, '◇': `<path d="M12 2.500l7.500 9.500-7.500 9.500L4.500 12z"${LINE}/><path d="M12 7.500l3.500 4.500-3.500 4.500L8.500 12z"/>` }, SAY = { '●': 'circle', '◆': 'diamond', '★': 'star', '☆': 'outlined star', '◇': 'diamond in a diamond' }, FEW = ['', 'one', 'two', 'three', 'four'];
export function markOf({ mark, tone = '' }) {
  if (!mark) return ''; if (!DRAW[mark[0]]) return ` <em class="mk">${text(mark)}</em>`; const l = [...mark];
  return ` <em class="mk${tone ? ` ${tone}` : ''}" role="img" aria-label="${[FEW[l.length], tone || (mark[0] in { '☆': 1, '◇': 1 } ? '' : 'black'), SAY[mark[0]] + (l.length > 1 ? 's' : '')].filter(Boolean).join(' ')}">${l.map(m => `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">${DRAW[m]}</svg>`).join('')}</em>`;
}
// What the page needs of a card to draw its foil (web/app/foilfx.js), and no more
const FOIL = ['id', 'sp', 'gid', 'pid', 'name', 'no', 'set', 'd', 'type', 'variant', 'img', 'tags', 'st', 'stage', 'foil', 'tera', 'look'], bare = c => Object.fromEntries(FOIL.filter(k => c[k] != null).map(k => [k, c[k]]));

// kinds: the binders of data/shelves.json. pockets: every card, with its kinds. hand: site/lens.json
export function kindsPage({ kinds = [], pockets = [], hand, log = () => {} }) {
  const by = new Map(hand.kinds.map(h => [h.k, h])), parts = hand.parts.map(([id, name, tab]) => ({ id, name, tab, l: [] })), foils = {}, wanted = new Set(hand.kinds.map(h => `${h.set}|${h.card}`)), cards = new Map(); let set = 0;
  for (const c of pockets) { const at = `${c.set}|${c.name}`; if (c.img && wanted.has(at)) cards.has(at) ? cards.get(at).push(c) : cards.set(at, [c]); }
  const find = h => { const l = cards.get(`${h.set}|${h.card}`)?.filter(c => c.tags?.includes(h.k)) ?? []; const c = h.version ? l.find(c => c.variant === h.version) : l.find(c => !c.st) ?? l[0]; if (!c) return;
    // A label like "Metal card" isn't on the real one. And where the foil is drawn, TCGdex's scan of the same card is the better ground for it: it comes in a middle size, the others only small or 1 MB.
    const st = c.st?.split(';').filter(s => !s.startsWith('tag,')).join(';'), twin = h.foil && !OURS(c.img) && cards.get(`${h.set}|${h.card}`).find(x => x.grp === c.grp && OURS(x.img)); return { ...c, st: st || undefined, ...(twin ? { img: twin.img } : {}) }; };
  for (const s of kinds) {
    let h = by.get(s.slug), c = h && find(h); if (h && !c) log(`kinds: no ${h.card}${h.version ? ` (${h.version})` : ''} from ${h.set} any more, for ${s.name} (site/lens.json)`); if (!h) log(`kinds: ${s.name} is new, its spot isn't set yet (site/lens.json)`); if (c) set++; else h = { in: h?.in ?? 'number', at: h?.in === 'picture' || !h ? [50, 30] : h.at };
    const img = c?.img ?? s.cover?.[0], at = windowAt(h.at, h.wide, h.side), part = parts.find(p => p.id === h.in) ?? parts[0]; if (c && h.foil) foils[s.slug] = bare(c);
    part.l.push({ s, h, html: `<li><a class="kd" id="${s.slug}" href="kind/${s.slug}"${img ? ` data-p="${text([short(img), ...at, ...(h.side ? [1] : [])].join())}"` : ''}${c?.st ? ` data-v="${text(c.st)}"` : ''} data-y="${span(s.first, s.last)}"${c ? ` data-c="${text(`${c.name.replace(/ \S*\d\S*$/, '')}${c.no ? ` ${c.no}` : ''}`)}|${text(c.set)}"` : ''}><i></i> <span><b>${text(s.name)}</b>${markOf(h)}</span> <small>${many(s.cards, 'card')}</small></a></li>` });
  }
  const order = new Map(hand.kinds.map((h, i) => [h.k, i])), full = parts.filter(p => p.l.length); for (const p of full) p.l.sort((a, b) => (order.get(a.s.slug) ?? 1e3) - (order.get(b.s.slug) ?? 1e3));
  return { count: num(kinds.length), set, tabs: full.map(p => `<a href="#at-${p.id}">${text(p.tab)}</a>`).join(''), foils: JSON.stringify(foils).replaceAll('<', '\\u003c'),
    html: full.map(p => `<section id="at-${p.id}"><h2>${text(p.name)}</h2><ul class="grid">${p.l.map(x => x.html).join('\n')}</ul></section>`).join('\n'), about: text(`All ${num(kinds.length)} kinds of Pokémon card, from commons and holos to gold cards and promos, and the spot on the card that tells which one it is.`) };
}
