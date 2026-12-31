// What the pages with lists have in common (Trainers, artists, kinds, symbols, most cards; "Every set by year" is build/years.js). Each has all of its names, numbers and links in its own HTML, for search engines, for screen readers and without scripts.
// The scripts in web/ only fetch the pictures and move things. Everything comes from the site's own lists, so what's new is on its page the day it has a binder.
import fs from 'node:fs';
import path from 'node:path';

const WEB = path.resolve(import.meta.dirname, '../web');
export const text = s => String(s ?? '').replaceAll("'", '’').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), num = n => n.toLocaleString('en-US'), many = (n, one, more = `${one}s`) => `${num(n)} ${n === 1 ? one : more}`;
export const yearOf = d => Math.floor(d / 100), span = (a, z) => yearOf(a) === yearOf(z) ? String(yearOf(a)) : `${yearOf(a)}–${yearOf(z)}`;
// One list for each card, with all its versions.
export const ones = cards => { const m = new Map(); for (const c of cards) m.has(c.grp) ? m.get(c.grp).push(c) : m.set(c.grp, [c]); return [...m.values()]; };
// A picture's address as the pages carry it: most are TCGdex's, and those begin alike (full() in web/crop.js puts the beginning back).
const HOME = 'https://assets.tcgdex.net/en/'; export const short = src => src.startsWith(HOME) ? src.slice(HOME.length) : src;

// The pages that are here (the five of "The most expensive …" are made from one, build/dearest.js). What stands in them comes in as { trainers: { html, count, … }, … }: {{{trainers.html}}} is as it is, {{trainers.count}} a number. Without lists (a build without the internet, tests) the places are empty.
const here = f => fs.existsSync(path.join(WEB, f.replace(/^most-expensive-[\w-]+/, 'dearest'))), read = f => fs.readFileSync(path.join(WEB, f), 'utf8');
export const FILES = ['trainers.html', 'artists.html', 'kinds.html', 'symbols.html', 'most-cards.html'].filter(here);
export const slotsOf = overviews => Object.fromEntries(FILES.flatMap(f => [...read(f).matchAll(/\{\{\{?([\w-]+)\.(\w+)\}\}\}?/g)].map(([slot, page, what]) => [slot, () => overviews[page]?.[what] ?? (what === 'count' ? 'All' : '')])));

// The ways from the binders to these pages, in the text under each (written.js): from a Trainer to their strip, and so on. Only to pages that are here. And from the front page to all of them.
export function withWays(words, ways = {}) {
  const link = (to, t) => `<a href="${to}">${text(t)}</a>`, page = to => here(`${to.split('#')[0]}.html`), own = b => { const [what, slug] = b.key.split('='); return (ways[what]?.(slug, b) ?? []).filter(([to]) => page(to) || to.includes('/')); };
  return { ...words, of: b => { const w = words.of(b), l = w.html ? own(b) : []; return l.length ? { ...w, html: w.html.replace('<h2>', () => `<p>${l.map(([to, t]) => link(to, t)).join(' ')}</p><h2>`) } : w; },
    front: () => { const w = words.front(), l = PAGES.filter(([p]) => p !== 'sets' && p !== 'foils' && here(`${p}.html`)); return { ...w, html: w.html.replace('</article>', () => `<p class="ways">${l.map(([p, , t]) => link(p, t)).join(' ')}</p></article>`) }; } };
}
// The pages there are, for the line at the end of each that leads to the others. One that isn't in web/ yet isn't named.
const PAGES = [['sets', 'Sets by year'], ['symbols', 'Set symbols', 'All set symbols'], ['artists', 'Artists', 'All card artists'], ['trainers', 'Trainers', 'All Trainer cards'], ['kinds', 'Kinds of card', 'All kinds of card'], ['most-cards', 'Most cards', 'The Pokémon with the most cards'], ['most-expensive-master-sets', 'Most expensive', 'The most expensive Pokémon master sets'], ['foils', 'Foils']];
export const others = (own, there = here) => `<nav class="ways" aria-label="More lists">${PAGES.filter(([p]) => p !== own && there(`${p}.html`)).map(([p, t]) => `<a href="${p}">${t}</a>`).join('')}</nav>`;
