// "The most expensive …" (web/dearest.html): every set, Pokémon, Trainer, artist and kind of card by what its cards cost together, five pages from one template. All of it is in the pages themselves: places, names, values, links.
// A set is its master set, counted as its own page and its checklist say (master.js), the others are every version. Prize and staff cards count where the binder shows them: in Tournament cards, nowhere else.
import fs from 'node:fs';
import { facts, LISTS, packed, placed, worth } from '../web/dear.js';
import { onePerCard } from '../web/calc.js';
import { pathOf } from '../web/share.js';
import { windowOf } from './artists.js';
import { num, others, short, text, yearOf } from './lists.js';
import { kindOfVersion, linesOf, tally } from './master.js';
import { open, shownIn } from './shelves.js';

export const DEAREST = LISTS.map(l => `${l.page}.html`);
const sum = l => l.reduce((a, c) => a + (c.price ?? 0), 0), basic = c => c.tags.includes('basic-energy') || / Energy$/.test(c.name), apart = c => !c.no || !/\//.test(c.no) && basic(c); // as in master.js
// The cards of a set's master set: every card with a number and every reverse holo of them. Where nobody would call it that, as for 1999 to 2002, every printing.
export function masterCards(set) {
  const cards = open(set.cards); if (!tally(set).master) return cards;
  return linesOf(cards).filter(l => !apart(l[0])).flatMap(l => [l[0], ...l.slice(1).filter(c => kindOfVersion(c.variant ?? ''))]);
}
const rowOf = (key, name, cards, all, i) => { const one = onePerCard(all); return { key, name, i, pockets: cards, sum: sum(cards), n: cards.length, none: cards.filter(c => c.price == null).length, one: sum(one), n1: one.length }; };
// → { set: [row], p: [row], … }: every binder that's worth something. cards: what's counted.
export function rowsOf({ sets = [], trainers = [], artists = [], kinds = [], pokemon = [], pockets = [] }) {
  const mine = new Map(); for (const c of pockets) for (const id of c.sp ?? []) mine.has(id) ? mine.get(id).push(c) : mine.set(id, [c]);
  const every = (what, l) => l.map((x, i) => { const cards = shownIn(x.slug, x.cards); return rowOf(`${what}=${x.slug}`, x.name, cards, cards, x.id ?? i); });
  const all = { set: sets.filter(s => !s.mixed && s.cards.length).map(s => ({ ...rowOf(`set=${s.slug}`, s.name, masterCards(s), open(s.cards)), y: yearOf(Math.min(...s.cards.map(c => c.d))) })), p: every('p', pokemon.filter(p => mine.has(p.id)).map(p => ({ ...p, cards: mine.get(p.id) }))), t: every('t', trainers), artist: every('artist', artists), kind: every('kind', kinds) };
  return Object.fromEntries(Object.entries(all).map(([k, l]) => [k, l.filter(r => r.sum > 0)]));
}
// Each binder's place in its list, for what's shown of it elsewhere (the front page): puts rank: [place by value, place by one of each card] on the rows the site's index has. Collections, and sets made of others, are in no list. → how many there are of each sort
export function ranked(rows, index) {
  const of = {}; for (const { what } of LISTS) { const by = new Map(index[what].map(x => [`${what}=${x.slug}`, x])); of[what] = rows[what].length; [false, true].forEach((one, i) => { for (const r of placed(rows[what], one)) { const x = by.get(r.key); if (x) (x.rank ??= [])[i] = r.place; } }); } return of;
}
// The dearest cards of a binder that have a picture, each once. A price far over what the copies on sale cost doesn't count. taken: pictures another binder of the list has already.
export function dearestOf(cards, n, taken = new Set()) {
  const seen = new Set(), out = [], l = cards.filter(c => c.img && c.odd !== 'high').sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
  for (const free of [true, false]) for (const c of l) { if (out.length === n || !free && out.length) break; if (seen.has(c.grp) || seen.has(c.img) || free && taken.has(c.img)) continue; seen.add(c.grp).add(c.img); out.push(c); }
  if (out[0]) taken.add(out[0].img); return out;
}
// Two colors of a card for the bar under white letters: as they are, only darker where they're too light to read on.
const rgb = h => [0, 1, 2].map(i => parseInt(h[i], 16) * 17), light = c => c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
const strong = c => { const gray = (c[0] + c[1] + c[2]) / 3; return c.map(v => Math.max(0, Math.min(255, gray + (v - gray) * 1.8))); }; // the colors are an average of the picture, so they're duller than it
export function shaded(hex, most) { let c = strong(rgb(hex)); while (light(c) > most) c = c.map(v => v * .94); return '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); }
export const tint = tone => /^[0-9a-f]{6}$/.test(tone ?? '') ? [shaded(tone.slice(0, 3), .16), shaded(tone.slice(3), .05)].sort((a, b) => light(hex6(b)) - light(hex6(a))) : ['#566076', '#1d212c'];
const hex6 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const pic = (c, faces) => [short(c.img), ...windowOf(c, faces[c.pid])].join();
export const said = c => c.name.replace(/ (?:[A-Z]{0,4}\d+[a-z]?|[A-Z]+)$/, '');

const ONE = { set: 'Pokémon master set', p: 'Pokémon to collect', t: 'Trainer binder', artist: 'artist binder', kind: 'kind of card' };
// → { pages: { 'most-expensive-pokemon': { html, title, … }, … }, places: Map key → [place, of], sides: what the page needs to show any binder next to others: { key: [picture, color, color, and for sets their master set: cards, value, without a price, dearest card, its price] } }
export function dearestPages({ faces = {}, tones = {}, asOf, rows, ...lists }) {
  rows ??= rowsOf(lists); const day = asOf ? new Date(asOf).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '', pages = {}, places = new Map(), sides = {};
  for (const l of LISTS) {
    const all = placed(rows[l.what]), one = placed(rows[l.what], true), high = new Map(one.map((r, i) => [r.key, i])), taken = new Set(), ahead = [];
    const html = all.map((r, i) => {
      const large = Math.min(i, high.get(r.key)) < 3, top = dearestOf(r.pockets, large ? 5 : 1, taken), c = top[0], [a, b] = tint(tones[c?.pid]); places.set(r.key, [r.place, all.length]);
      sides[r.key] = [c ? pic(c, faces) : '', a, b, ...(l.what === 'set' ? [r.n, Math.round(r.sum), r.none, c ? said(c) : '', Math.round((c?.price ?? 0) * 100) / 100] : [])];
      if (i === 0) ahead.push(...top.filter(x => !x.st).map(x => x.img));
      const fan = large ? `<span class="fan" style="--m:${top.length}">${top.map((x, k) => `<i data-p="${text(short(x.img))}"${x.st ? ` data-v="${text(x.st)}"` : ''} style="--i:${k}"><img src="${text(small(x.img))}" crossorigin="anonymous" alt="" draggable="false"${i > 2 ? ' loading="lazy"' : ''}${i || k ? '' : ' fetchpriority="high"'}></i>`).join('')}</span>` : '';
      return `<li data-k="${r.key.slice(l.what.length + 1)}" data-v="${packed(r)}"${r.i === undefined ? '' : ` data-i="${r.i}"`} style="--w:${+r.share.toFixed(4)};--c:${a};--d:${b}"><a href="${pathOf(r.key)}"><i class="art"${c ? ` data-p="${text(pic(c, faces))}"${c.st ? ` data-v="${text(c.st)}"` : ''}` : ''}></i>${fan}<span class="no">${r.place}</span><span class="say"><b>${text(r.name)}</b><small>${facts(r)}</small></span><em>${worth(r.value)}</em></a></li>`;
    }).join('\n');
    const [x, y, z] = all;
    pages[l.page] = {
      html, page: l.page, more: others(LISTS[0].page), title: text(l.title), one: text(l.one ?? l.title), what: l.what, whole: l.all, count: num(all.length), day, kinds: LISTS.map(o => `<a href="${o.page}"${o === l ? ' aria-current="page"' : ''}>${text(o.tab)}</a>`).join(''), ahead: ahead.map(img => `<link rel="preload" as="image" crossorigin href="${text(small(img))}">`).join('\n'),
      about: z ? text(`The most expensive ${ONE[l.what]} is ${x.name} at ${worth(x.value)}, before ${y.name} at ${worth(y.value)} and ${z.name} at ${worth(z.value)}. All ${num(all.length)} in order, with ${l.what === 'set' ? 'today’s prices' : 'every version counted'}.`) : '',
      foot: `${l.what === 'set' ? '<span data-all>A master set here is every numbered card and every reverse holo of a set. For sets from 1999 to 2002 without reverse holos it’s every printing. </span>' : ''}${day ? `Market prices from TCGplayer, ${day}.` : ''}`,
    };
  }
  // Collections and sets made of others can stand next to them too.
  for (const [what, l] of [['c', lists.collections ?? []], ['set', (lists.sets ?? []).filter(s => s.mixed)]]) for (const x of l) { const c = dearestOf(shownIn(x.slug, x.cards), 1)[0]; if (c) sides[`${what}=${x.slug}`] = [pic(c, faces), ...tint(tones[c.pid])]; }
  return { pages, places, sides };
}
const small = src => src.startsWith('https://assets.tcgdex.net/') && !/\.\w{3,4}$/.test(src) ? `${src}/low.webp` : src; // address() in web/pictures.js
// What stands in the template, for each of the five: {{{dearest.html}}}, {{dearest.title}}. Without lists the places are empty.
const bare = dearestPages({}).pages;
export const dearestSlots = overviews => Object.fromEntries([...new Set(fs.readFileSync(new URL('../web/dearest.html', import.meta.url), 'utf8').match(/\{\{\{?dearest\.\w+\}\}\}?/g))].map(slot => [slot, f => { const p = f.replace('.html', ''); return overviews[p]?.[slot.match(/\.(\w+)/)[1]] ?? bare[p]?.[slot.match(/\.(\w+)/)[1]] ?? ''; }]));
// For someone's own cards (web/dearown.js), what data/all.json (every: everyCard's) doesn't say. not: which versions of a set aren't in its master set, { slug: 'id id' }. order: for the cards whose versions don't stand there in the order one of each goes by (vo), the place of each: { card: '201' }.
export function outside({ sets, pockets, every }) {
  const vo = new Map(pockets.map(c => [c.id, c.vo ?? 0])), by = new Map(), order = {}; for (const text of [...every.sets.map(s => s[1]), every.rest]) for (const x of text ? text.split(';') : []) { const [id, card] = x.split('|'); by.has(card) ? by.get(card).push(vo.get(id) ?? 0) : by.set(card, [vo.get(id) ?? 0]); }
  for (const [card, l] of by) if (l.some((v, i) => i && v < l[i - 1])) { const right = l.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), at = []; right.forEach(([, i], n) => { at[i] = Math.min(n, 35).toString(36); }); order[card] = at.join(''); }
  return { not: notIn(sets), order };
}
const notIn = sets => Object.fromEntries(sets.filter(s => !s.mixed).map(s => { const own = new Set(masterCards(s).map(c => c.id)); return [s.slug, open(s.cards).filter(c => !own.has(c.id)).map(c => c.id).join(' ')]; }).filter(x => x[1]));
