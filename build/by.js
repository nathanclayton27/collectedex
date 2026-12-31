// One Pokémon by everyone who drew it (web/by.html → artists/pikachu.html): a wall with one picture for each artist, in the order of the years. For every Pokémon with enough of them.
import { cover } from '../web/crop.js';
import { windowOf } from './artists.js';
import { many, num, ones, short, span, text, yearOf } from './lists.js';
import { artistsOf, open } from './shelves.js';
import { nameOf } from './written.js';

export const LEAST = 20; // artists a Pokémon needs for a wall of its own
const ODD = ['break', 'legend', 'v-union', 'metal-card', 'gold'], SHAPE = 5 / 3; // cards with their art elsewhere, or half of it; and how wide a picture is for its height

// → [{ slug, name, line, l: [{ slug, name, n: cards with this Pokémon, all: all their cards, span, c: the one that's shown, at }] }], those with the most artists first
export function wallsOf({ pokemon, pockets, facts, faces = {}, artists = [], least = LEAST }) {
  const by = new Map(), of = new Map(artists.map(a => [a.slug, a])); for (const c of pockets) for (const id of c.sp) by.has(id) ? by.get(id).push(c) : by.set(id, [c]);
  // The card that shows an artist's Pokémon best: theirs alone, the Pokémon alone on it, a normal card, and then the dearest, old ones before new ones.
  const worth = ({ l, c, alone }) => (c ? 1e9 : 0) + (alone ? 1e8 : 0) + (l[0].sp.length === 1 ? 1e7 : 0) + (ODD.some(t => l[0].tags.includes(t)) ? 0 : 1e6) + Math.min(9e5, Math.max(0, ...l.map(x => x.price ?? 0)) * (l[0].d < 200309 ? 3 : 1));
  return pokemon.flatMap(p => {
    const all = new Map(); for (const l of ones(open(by.get(p.id) ?? []))) { const who = artistsOf(l.map(c => facts[c.gid]?.[c.pid]?.artist).find(Boolean)), one = { l, c: l.find(c => c.img), alone: who.length === 1 }; for (const a of who) { const had = all.get(a.slug); if (!had) all.set(a.slug, { ...a, n: 1, best: one }); else { had.n++; if (worth(one) > worth(had.best)) had.best = one; } } }
    if (all.size < least) return []; const l = [...all.values()].map(({ slug, name, n, best: { l, c } }) => { const a = of.get(slug), x = c ?? l[0]; return { slug, name: a?.name ?? name, n, all: a?.cards ?? n, span: a ? span(a.first, a.last) : String(yearOf(x.d)), c: x, at: c && cover(windowOf(c, faces[c.pid]), SHAPE) }; });
    return [{ slug: p.slug, name: p.name, line: p.line, l: l.sort((a, b) => a.c.d - b.c.d || a.name.localeCompare(b.name)) }];
  }).sort((a, b) => b.l.length - a.l.length || a.name.localeCompare(b.name));
}
// How they hang: three small ones over each other (a), a large one with two beside it (b), two of middle size (c). As kinds with how many each takes.
export function hangs(n) { const out = []; for (let i = 0, k = 0; i < n; k++) { const left = n - i, kind = left < 3 || left === 4 ? 'c' : left === 3 ? 'ab'[k % 2] : 'abca'[k % 4], take = Math.min(left, kind === 'c' ? 2 : 3); out.push([kind, take]); i += take; } return out; }

// html: web/by.html filled as the other pages are. walls: all of them, for the ways from one to the next.
export function wallPage(html, w, { walls, domain, name, artists, tones = {} }) {
  const n = w.l.length, title = `${w.name} cards by ${n} artists`, [first, last] = [w.l[0].c.d, w.l.at(-1).c.d].map(yearOf), known = [...w.l].sort((a, b) => b.all - a.all).slice(0, 3).map(a => a.name), about = `${w.name} by ${n} different artists, from ${first} to ${last}, one card of each: ${known.join(', ')} and ${n - 3} more.`, here = domain && `https://${domain}/artists/${w.slug}`; let i = 0;
  const pic = (a, size) => `<a class="pic${size}" id="${a.slug}" href="artist/${a.slug}" data-n="${a.n}" data-all="${a.all}" data-s="${a.span}" data-t="${text(`${nameOf(a.c)}|${a.c.set}|${a.c.no ?? ''}`)}"${a.c.img ? ` data-p="${text([short(a.c.img), ...a.at].join())}" data-c="${tones[a.c.pid] ?? ''}"` : ''}><i></i><b>${text(a.name)}</b> <small>${yearOf(a.c.d)}</small></a>`;
  const bays = hangs(n).map(([kind, take]) => { const l = w.l.slice(i, i += take); return `<div class="bay ${kind}">${kind === 'b' ? `${pic(l[0], ' large')}<div>${l.slice(1).map(a => pic(a, '')).join('')}</div>` : l.map(a => pic(a, kind === 'c' ? ' mid' : '')).join('')}</div>`; }).join('\n');
  const near = walls.filter(x => x !== w && x.line === w.line), more = [...near, ...walls.filter(x => x !== w && x.line !== w.line)].slice(0, 9);
  const slots = { title: `${text(title)} · ${text(name)}`, about: text(about), name: text(w.name), slug: w.slug, count: String(n), wall: bays, all: num(artists), more: more.map(x => `<a href="artists/${x.slug}">${text(x.name)} <small>${x.l.length}</small></a>`).join(''),
    address: [here && `<link rel="canonical" href="${here}">`, '<meta property="og:type" content="website">', `<meta property="og:site_name" content="${text(name)}">`, `<meta property="og:title" content="${text(title)}">`, `<meta property="og:description" content="${text(about)}">`, here && `<meta property="og:url" content="${here}">`, domain && `<meta property="og:image" content="https://${domain}/web/icons/preview.jpg">`, '<meta name="twitter:card" content="summary_large_image">'].filter(Boolean).join('\n') };
  return html.replace(/<!--by:(\w+)-->/g, (_, k) => slots[k] ?? '');
}
// All of them as files, and a page for artists/ with a slash at the end, which leads to the one without.
export const wallPages = (html, walls, o) => walls.length ? [...walls.map(w => [`artists/${w.slug}.html`, wallPage(html, w, { ...o, walls })]), ['artists/index.html', `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>Card artists</title><meta name="robots" content="noindex">${o.domain ? `<link rel="canonical" href="https://${o.domain}/artists">` : ''}<meta http-equiv="refresh" content="0;url=../artists"></head><body><a href="../artists">Card artists</a></body></html>\n`]] : [];
// For the page with all artists: every wall there is.
export const wallList = walls => walls.length ? `<section id="walls"><h2>One Pokémon by many</h2><p>${walls.map(w => `<a href="artists/${w.slug}">${text(w.name)} <small>${many(w.l.length, 'artist')}</small></a>`).join(' ')}</p></section>` : '';
