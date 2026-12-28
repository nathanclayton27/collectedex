// "Every set by year" (web/sets.html): one strip for each year, and "More" for the sets that grew over several. The page's own HTML has all of it, each year with its heading and each set as a link to its binder,
// so it's all there for search engines, for screen readers and without scripts. web/years.js only opens the strips, fetches the pictures and says how much of each set someone has.
// Everything comes from the site's own lists: a new set, or the first one of a new year, is on the page the day it has a binder.
import path from 'node:path';
import { address } from '../web/pictures.js';
import { pathOf } from '../web/share.js';
import { load, save } from './net.js';
import { bytes, part, png } from './outlines.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const text = s => String(s ?? '').replaceAll("'", '’').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), many = (n, one) => `${n.toLocaleString('en-US')} ${one}${n === 1 ? '' : 's'}`;
const month = (d, short) => d % 100 ? `${short ? MONTHS[d % 100 - 1].slice(0, 3) : MONTHS[d % 100 - 1]} ${Math.floor(d / 100)}` : String(Math.floor(d / 100)), day = (iso, short) => new Date(`${iso}T12:00Z`).toLocaleDateString('en-US', { month: short ? 'short' : 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

// ── colors ── site/years.json: the color one would call each logo by, for the little bars, and what a cover looks like when it's blurred: eight colors from top to bottom and five from left to right, three hex digits each. Worked out once, from the pictures.
const BAR = { red: '#ff4a4a', gold: '#ffb52e', green: '#4fd16a', blue: '#4aa8ff', pink: '#d573ff', gray: '#cfd5df' }, TO = { orange: 'gold', yellow: 'gold', purple: 'pink' };
export const PLAIN = '234345234223122112112112' + '223234345234223'; // a set without a cover
const hueOf = (r, g, b, M, c) => (M === r ? ((g - b) / c + 6) % 6 : M === g ? (b - r) / c + 2 : (r - g) / c + 4) * 60;
// The strongest of its colors. Black, white and silver are in nearly every logo, so they only count alone.
export function logoColor({ w, h, rgb, alpha }) {
  const n = {}; let all = 0;
  for (let i = 0; i < w * h; i++) {
    if (alpha && alpha[i] < 160) continue; all++; const [r, g, b] = [rgb[i * 3] / 255, rgb[i * 3 + 1] / 255, rgb[i * 3 + 2] / 255], M = Math.max(r, g, b), c = M - Math.min(r, g, b); if (c < .16 || M < .16) continue;
    const a = hueOf(r, g, b, M, c), name = a < 14 || a >= 342 ? 'red' : a < 40 ? 'orange' : a < 68 ? 'yellow' : a < 165 ? 'green' : a < 255 ? 'blue' : a < 295 ? 'purple' : 'pink', to = TO[name] ?? name; n[to] = (n[to] ?? 0) + 1;
  }
  const [best] = Object.entries(n).sort((a, b) => b[1] - a[1]); return best && best[1] >= all * .12 ? best[0] : 'gray';
}
// As filter: saturate() does it.
const lively = ([r, g, b], s) => [[.213, .715, .072], [.213, .715, .072], [.213, .715, .072]].map(([x, y, z], i) => clamp((i === 0 ? x + (1 - x) * s : x - x * s) * r + (i === 1 ? y + (1 - y) * s : y - y * s) * g + (i === 2 ? z + (1 - z) * s : z - z * s) * b, 0, 255));
export function artColors(pic) {
  const S = 40, px = part(pic, [.08, .1, .92, .6], S, S), mean = (x0, x1, y0, y1) => { const s = [0, 0, 0]; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) for (let j = 0; j < 3; j++) s[j] += px[(y * S + x) * 3 + j] / ((x1 - x0) * (y1 - y0)); return lively(lively(s, 1.5), 1.45).map(v => Math.round(v * .86 / 17).toString(16)).join(''); };
  return [...Array.from({ length: 8 }, (_, i) => mean(17, 23, i * 5, i * 5 + 5)), ...Array.from({ length: 5 }, (_, i) => mean(i * 8, i * 8 + 8, 13, 22))].join('');
}
// The colors of sets that have come since, a few a day. cache/years.json keeps them; without a picture, or without the internet, a bar is gray and a strip dark, and it's tried again the next day.
export async function findColors({ sets, known, dir, picture = bytes, most = 12, pause = 300, log = console.log }) {
  const file = path.join(dir, 'years.json'), own = load(file) ?? {}, got = { logos: { ...own.logos, ...known.logos }, arts: { ...own.arts, ...known.arts } }, new_ = { logos: { ...own.logos }, arts: { ...own.arts } }; let n = 0;
  const wanted = [...sets].sort((a, b) => b.d - a.d).flatMap(s => [s.logo && !got.logos[s.slug] && ['logos', s.slug, s.logo.replace(/\.webp$/, '.png'), logoColor], s.cover?.[0] && !got.arts[s.slug] && ['arts', s.slug, address(s.cover[0]).replace(/\.webp$/, '.png'), artColors]]).filter(Boolean);
  for (const [what, slug, url, read] of wanted.slice(0, most)) try { got[what][slug] = new_[what][slug] = read(png(await picture(url))); n++; await new Promise(r => setTimeout(r, pause)); } catch (e) { log(`sets by year: no colors for ${slug}: ${e.message}`); }
  if (n) save(file, new_); return got;
}

// ── the years ── → [{ y, name, era, sets, top }], the oldest first, "More" last (y: 0). top: the set whose art the strip shows, the one with the most cards.
export function yearsOf({ sets, eras = [] }) {
  const called = new Map(eras.map(e => [e.slug, e.name])), top = l => [...l].filter(s => s.cover?.[0]).sort((a, b) => b.cards - a.cards)[0], own = sets.filter(s => !s.mixed).sort((a, b) => a.d - b.d), grown = sets.filter(s => s.mixed).sort((a, b) => b.cards - a.cards);
  const years = [...Map.groupBy(own, s => Math.floor(s.d / 100))].map(([y, l]) => ({ y, name: String(y), era: [...new Set(l.map(s => called.get(s.era)).filter(Boolean))].join(', '), sets: l, top: top(l) }));
  return grown.length ? [...years, { y: 0, name: 'More', era: 'Grown over time', sets: grown, top: top(grown) }] : years;
}
// Which one is open when the page is: the newest year with at least three sets out. A year that has just begun would look empty.
export const firstOpen = years => { const n = years.findLastIndex(y => y.y && y.sets.filter(s => !s.soon).length >= 3); return n < 0 ? Math.max(0, years.findLastIndex(y => y.y)) : n; };
// When a set came out: a month, or the years over which it grew.
export const when = (s, short) => s.soon ? `Comes out ${day(s.soon, short)}` : s.last - s.d > 100 || Math.floor(s.last / 100) !== Math.floor(s.d / 100) ? `${Math.floor(s.d / 100)} to ${Math.floor(s.last / 100)}` : month(s.d, short);
// Up to which width of the window the years are a rail on the left instead of strips side by side: there the strips would be too narrow for their names.
export const railFrom = n => Math.round(516 + 18.7 * Math.max(0, n - 1)) - 1;

const colors = (l, from, n) => Array.from({ length: n }, (_, i) => `#${l.slice((from + i) * 3, (from + i) * 3 + 3)}`).join();
function tile(s, called) {
  const data = { l: s.logo, c: s.cover?.[0], w: s.soon ? day(s.soon) : when(s), e: called.get(s.era), v: s.pockets > s.cards ? s.pockets : null };
  return `<li><a class="tile${s.logo ? '' : ' bare'}${data.c ? '' : ' none'}" href="${pathOf(`set=${s.slug}`)}" data-n="${s.cards}"${Object.entries(data).map(([k, v]) => v ? ` data-${k}="${text(v)}"` : '').join('')}>${data.c ? '<i class="cv"></i>' : ''}<i class="lo"></i><span class="tx"><b>${text(s.name)}</b> <em${s.soon ? ' class="soon"' : ''}>${text(when(s, true))}${s.soon ? '' : `, ${many(s.cards, 'card').replace(' ', '&nbsp;')}`}</em></span></a></li>`;
}
// → { html, count, strips, rail, from, to }: the page’s strips, how many sets and how many strips there are, railFrom, and the first and the last year.
export function yearsPage({ sets, eras = [], colors: known = {} }) {
  const years = yearsOf({ sets, eras }), called = new Map(eras.map(e => [e.slug, e.name])), open = firstOpen(years);
  const html = years.map((y, i) => {
    const n = y.sets.length, d = Math.abs(i - open), art = known.arts?.[y.top?.slug] ?? PLAIN;
    const bars = y.sets.map(s => `<i style="--c:${s.logo ? BAR[known.logos?.[s.slug]] ?? BAR.gray : '#ffffff59'};--w:${+clamp(Math.sqrt(s.cards / 280), .22, 1).toFixed(2)}"></i>`).join('');
    return `<section class="strip${d ? '' : ' on'}${d > 4 ? ' far' : ''}${y.y ? '' : ' rest'}${n > 8 ? ' many' : ''}" data-y="${y.y || 'more'}" style="--n:${n};--r:${Math.ceil(n / 2)};--d:${Math.min(d, 6)};--a:${colors(art, 0, 8)};--b:${colors(art, 8, 5)}"><h2><button type="button" class="yr" aria-expanded="${!d}" aria-controls="y${y.y || 'more'}"${d ? ' tabindex="-1"' : ''}><b>${y.name}</b><span class="sr">, ${many(n, 'set')}</span><span class="bars" aria-hidden="true">${bars}</span></button></h2>`
      + `<div class="inn" id="y${y.y || 'more'}"${d ? ' hidden' : ''}><header><b class="foil" aria-hidden="true">${y.name}</b><p><em>${text(y.era)}</em><span>${many(n, 'set')}</span></p></header><ul class="tiles">${y.sets.map(s => tile(s, called)).join('')}</ul></div></section>`;
  }).join('\n');
  const own = years.filter(y => y.y); return { html, count: sets.length, strips: years.length, rail: railFrom(years.length), from: own[0]?.y, to: own.at(-1)?.y };
}
