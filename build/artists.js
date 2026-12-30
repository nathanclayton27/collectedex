// "Card artists" (web/artists.html): all of them from A to Z in the page itself, each with a link to their binder and what the map above needs: how many cards in which year, and the part of a card that shows their art.
import { framed } from '../web/shelf.js';
import { open } from './shelves.js';
import { nameOf } from './written.js';
import { many, num, ones, others, short, span, text, yearOf } from './lists.js';

const of1000 = x => Math.round(x * 1000), OLD = [.135, .145, .865, .455], CARDS = [.17, .15, .87, .455]; // the windows of 1999 to 2002, and of the cards with a strip at the side that came after
// The part of a card with its art, left, top, right, bottom, then where to look in it: where the face is, or a little above the middle. All in thousandths of the card.
export function windowOf(c, face) {
  const { l, t, r, b } = framed(c), full = c.tags.includes('full-art') || c.tags.includes('alt-art') || c.area?.kind === 'full', win = c.area?.box || full ? [l, t, r, b] : c.d < 200209 ? OLD : c.d < 200307 ? CARDS : [.08, .128, .92, .46];
  const [x, y] = face ? [win[0] + (win[2] - win[0]) * face[0] / 100, win[1] + (win[3] - win[1]) * face[1] / 100] : [(win[0] + win[2]) / 2, win[1] + (win[3] - win[1]) * .45]; if (full) win[3] = c.tags.includes('tag-team') ? .42 : .475; // under that are the attacks
  return [...win, x, y].map(of1000);
}
// What a name is sorted by: "Big Mama" Tagawa stands under B, 5ban Graphics under 0–9.
export const sorted = name => name.replace(/^[^\p{L}\p{N}]+/u, ''), letter = name => { const c = sorted(name).normalize('NFD')[0]?.toUpperCase() ?? ''; return /[A-Z]/.test(c) ? c : '0–9'; };
// How many cards in each year: "0 12 1 30": twelve in 1999, thirty in 2000. A card counts once, in the year it first came out.
export function yearly(cards) { const by = new Map(); for (const l of ones(cards)) { const y = yearOf(Math.min(...l.map(c => c.d))) - 1999; by.set(y, (by.get(y) ?? 0) + 1); } return [...by].sort((a, b) => a[0] - b[0]).flat().join(' '); }

// artists: with their cards. shelved: the same as data/shelves.json has them, with their covers. tones: two colors of every card (covers.js), for what's too small for a picture.
export function artistsPage({ artists, shelved = [], faces = {}, tones = {}, walls = '' }) {
  const covers = new Map(shelved.map(a => [a.slug, a.cover?.[0]])), groups = new Map(); let year = 1999;
  for (const a of [...artists].sort((a, b) => sorted(a.name).localeCompare(sorted(b.name), 'en', { sensitivity: 'base', numeric: true }))) { const k = letter(a.name); groups.has(k) ? groups.get(k).push(a) : groups.set(k, [a]); }
  const row = a => {
    const l = open(a.cards), n = ones(l).length, c = l.find(c => c.img && c.img === covers.get(a.slug)) ?? l.find(c => c.img), first = Math.min(...l.map(c => c.d)), last = Math.max(...l.map(c => c.d)); year = Math.max(year, yearOf(last));
    return `<li><a href="artist/${a.slug}" data-n="${n}" data-y="${yearly(l)}" data-s="${span(first, last)}"${c ? ` data-p="${text([short(c.img), ...windowOf(c, faces[c.pid])].join())}" data-c="${tones[c.pid] ?? ''}" data-t="${text(`${nameOf(c)}|${c.set}`)}"` : ''}><i></i><span><b>${text(a.name)}</b> <small>${many(n, 'card')}</small></span></a></li>`;
  };
  const keys = [...groups.keys()].sort((a, b) => (a === '0–9') - (b === '0–9') || a.localeCompare(b)), id = k => `az-${k === '0–9' ? '0' : k.toLowerCase()}`, html = keys.map(k => `<section><h3 id="${id(k)}">${k}</h3><ul>${groups.get(k).map(row).join('\n')}</ul></section>`).join('\n');
  const top = [...artists].sort((a, b) => b.cards.length - a.cards.length || a.name.localeCompare(b.name)).slice(0, 3).map(a => a.name);
  return { html, walls, letters: keys.map(k => `<a href="#${id(k)}">${k}</a>`).join(''), count: num(artists.length), about: artists.length ? text(`All ${num(artists.length)} artists of the English Pokémon cards, with how many each has drawn and in which years: ${top.join(', ')}${artists.length > 3 ? ` and ${num(artists.length - 3)} more` : ''}.`) : '', year: String(year), more: others('artists') };
}
