// "Set symbols" (web/symbols.html): the symbol of every set, by series, where it is on a card, and which number stands after the slash.
import { many, num, short, text, yearOf } from './lists.js';

// One card of each layout: where its symbol is, as [middle from the left, middle from the top], in hundredths of the card. Set by hand from the cards; a card that's gone is left out, and the build says so.
const SPOTS = [['jungle', '60', 82, 52.500], ['deoxys', '107', 80, 94], ['flashfire', '13', 80, 95], ['ultra-prism', '119', 20, 95], ['evolving-skies', '215', 20, 95], ['paldea-evolved', '62', 20, 94.500]], WIDE = 36, SHAPE = 420 / 260;
const LETTERS = 202303, ENERGY = /^(SVE|MEE)$/; // since then a set has three letters in a box instead of a symbol, except promos; the energies have them too, without a picture of it anywhere
export const lettersOf = s => { const code = s.code?.split(' ').at(-1) ?? ''; return s.d >= LETTERS && !/promo/i.test(s.name) && /^[A-Z\d]{3}$/.test(code) && (s.symbol || ENERGY.test(code)) ? code : ''; };
// What most of a set's numbers have after the slash. '' where they have none, or where it's all sorts.
export function slashOf(cards) { const of = new Map(); for (const c of cards) { const n = c.no?.match(/\/([A-Z]*\d+)$/)?.[1]; if (n) of.set(n, (of.get(n) ?? 0) + 1); } const top = [...of].sort((a, b) => b[1] - a[1])[0]; return top && top[1] > cards.length / 3 ? top[0].replace(/^0+/, '') : ''; }
// An address of TCGdex's symbols, short: web/symbols.js puts the beginning back.
const HOME = 'https://assets.tcgdex.net/univ/', sign = u => u.startsWith(HOME) ? `~${u.slice(HOME.length)}` : u;
const part = ([x, y]) => { const h = WIDE / SHAPE * 63 / 88, at = (v, w) => Math.round(10 * Math.min(100 - w, Math.max(0, v - w / 2))); return [at(x, WIDE), at(y, h), WIDE * 10]; };

// sets: with their cards. shelved: the same as in data/shelves.json, with cover and symbol.
export function symbolsPage({ sets, shelved = [], eras = [], log = () => {} }) {
  const cards = new Map(sets.map(s => [s.slug, s.cards])), all = shelved.filter(s => !s.mixed), has = all.filter(s => s.symbol || lettersOf(s)).sort((a, b) => a.d - b.d), rest = all.filter(s => !has.includes(s)).sort((a, b) => a.d - b.d);
  const one = s => { const code = lettersOf(s), of = slashOf(cards.get(s.slug) ?? []); return `<li><a class="sy" id="${s.slug}" href="set/${s.slug}" data-n="${s.cards}"${of ? ` data-of="${of}"` : ''}${code ? '' : ` data-s="${text(sign(s.symbol))}"`}${s.cover?.[0] ? ` data-p="${text(short(s.cover[0]))}"` : ''}>${code ? `<i class="code"><b>${code}</b></i>` : '<i></i>'} <span>${text(s.name)}</span> <small>${yearOf(s.d)}</small></a></li>`; };
  const era = [...eras, ...[...new Set(has.map(s => s.era))].filter(k => !eras.some(e => e.slug === k)).map(slug => ({ slug, name: 'New' }))].map(e => ({ ...e, l: has.filter(s => s.era === e.slug) })).filter(e => e.l.length);
  const spots = SPOTS.flatMap(([slug, no, ...at]) => { const s = all.find(x => x.slug === slug), c = cards.get(slug)?.find(c => c.img && c.no?.split('/')[0].replace(/^0+/, '') === no); if (!s || !c) { if (sets.length) log(`set symbols: no picture of ${slug} ${no} any more, for where the symbol is on a card (build/symbols.js)`); return []; } return [`<li><a href="#era-${s.era}" data-p="${text([short(c.img), ...part(at)].join())}"><i></i><span>${text(s.name)}, ${yearOf(s.d)}</span></a></li>`]; });
  const html = `${spots.length ? `<section class="spots"><h2>Where it is on the card</h2><ul>${spots.join('\n')}</ul></section>\n` : ''}${era.map(e => `<section id="era-${e.slug}"><h2>${text(e.name)}</h2><ul class="signs">${e.l.map(one).join('\n')}</ul></section>`).join('\n')}${rest.length ? `\n<section class="none"><h2>Not pictured here</h2><ul>${rest.map(s => `<li><a href="set/${s.slug}">${text(s.name)}</a> <small>${s.slug === 'base-set' ? 'It has no symbol.' : /\b(19|20)\d\d$/.test(s.name) ? '' : yearOf(s.d)}</small></li>`).join('\n')}</ul></section>` : ''}`;
  return { html, count: num(has.length), about: has.length ? text(`The symbols of ${many(has.length, 'English Pokémon card set')} from ${yearOf(has[0].d)} to ${yearOf(has.at(-1).d)}, and where they are on the card. Or type the number after the slash to find the set.`) : '' };
}
