// "Trainer cards" (web/trainers.html): everyone and everything that has a Trainer binder, as a strip from a photo booth made of their own cards. The same strip hangs in their binder, on its first page (web/app/look.js).
// A strip has up to four different pictures. Which part of a card is the photo follows from how such cards are laid out; site/strips.json has what somebody has set by hand after looking at it.
import { framed } from '../web/shelf.js';
import { many, num, ones, others, short, span, text, yearOf } from './lists.js';
import { artistsOf } from './shelves.js';
import { nameOf } from './written.js';

const RATIO = 198 / 300 * 63 / 88; // how high a photo is, as part of the card's height, for each part of its width
const FULL = ['full-art', 'illustration-rare', 'special-illustration-rare', 'alt-art', 'rainbow', 'gold', 'gallery'], has = (c, l) => l.some(t => c.tags.includes(t));
const between = (x, a, b) => a > b ? (a + b) / 2 : Math.min(b, Math.max(a, x)), of1000 = x => Math.round(x * 1000);

// The window with the art on a Trainer card, in percent of the card: left, top, right, bottom. It has moved four times since 1999, and some sets print old cards again the way they were.
const AGAIN = /^Evolutions$|Classic Collection/;
const windowOf = c => c.d < 200209 || AGAIN.test(c.set) || /^Gym Badge/.test(c.name) ? [11, 24, 91, 56] : c.d < 200307 ? [13, 17, 89, 49] : c.d < 201104 ? [10, 16, 90, 48.500] : c.d < 201702 ? [11, 16.800, 90, 51] : c.set === 'Trading Card Game Classic' ? [10, 16.500, 90, 53] : [9, 14.800, 91, 50.800];
// Where the photo is on the card: [left, top, width], in thousandths of the card. at: by hand, [middle from the left, middle from the top, width], in percent. face: where the face is in its art, as site/faces.json has it.
export function photo(c, { at, face } = {}) {
  let x = 50, y, w, box;
  if (has(c, FULL)) { w = 80; box = [4, 11, 96, 58]; const { l, t, r, b } = framed(c); if (face) [x, y] = [100 * (l + (r - l) * face[0] / 100), 100 * (t + (b - t) * face[1] / 100)]; else y = 32; y += 2; }
  else { box = windowOf(c); w = (box[3] - box[1]) / RATIO; y = (box[1] + box[3]) / 2; if (face) x = box[0] + (box[2] - box[0]) * face[0] / 100; }
  if (at) { [x, y] = at; w = at[2] ?? w; box = [2, 2, 98, 98]; }
  const h = w * RATIO; return [of1000((between(x, box[0] + w / 2, box[2] - w / 2) - w / 2) / 100), of1000((between(y, box[1] + h / 2, box[3] - h / 2) - h / 2) / 100), of1000(w / 100)];
}

// The four pictures of a Trainer's cards, the oldest first. Not a Pokémon's card, and no picture twice: the same title by the same artist (or by one nobody names) in the same layout is a reprint.
export function pick({ trainer: t, facts, faces = {}, hand = {} }) {
  const seen = new Map(), all = [];
  for (const l of ones(t.cards).filter(l => !l[0].sp.length && !l[0].tags.includes('basic-energy')).sort((a, b) => a[0].d - b[0].d)) {
    const c = l.find(x => x.img); if (!c || hand.not?.includes(String(c.pid))) continue;
    const who = artistsOf(facts[c.gid]?.[c.pid]?.artist).map(a => a.slug).join(), key = `${nameOf(c)}|${has(c, FULL)}`, had = seen.get(key) ?? []; if (all.some(o => o.img === c.img) || had.some(w => !w || !who || w === who)) continue; seen.set(key, [...had, who]); all.push(c);
  }
  const own = hand.pick?.[t.slug]; if (own) { const l = own.map(p => all.find(c => String(c.pid) === p) ?? t.cards.find(c => String(c.pid) === p && c.img)).filter(Boolean); if (l.length) return l; }
  if (all.length <= 4) return all;
  // Of people the cards that show them best; of things four from all the years.
  const people = t.kind === 'character' || t.kind === 'supporter', value = c => (nameOf(c) === t.name ? 3 : 0) - (nameOf(c).includes('&') ? 6 : 0) + (faces[c.pid] ? 3 : 0) + (has(c, FULL) ? 1 : 0) + (c.tags.includes('supporter') ? 2 : 0) - (has(c, ['item', 'stadium', 'tool']) ? 6 : 0);
  const rank = i => people ? value(all[i]) : -Math.abs((i / (all.length - 1) * 3 + .5) % 1 - .5); return all.map((_, i) => i).sort((a, b) => rank(b) - rank(a) || a - b).slice(0, 4).sort((a, b) => a - b).map(i => all[i]);
}
// → Map: slug → [{ c, at: [left, top, width] }]. Says which photos nobody has looked at yet.
export function strips({ trainers, facts, faces, hand = {}, log = () => {} }) {
  const seen = new Set((hand.seen ?? '').split(' ')), fresh = [], out = new Map(trainers.map(t => [t.slug, pick({ trainer: t, facts, faces, hand }).map(c => { if (!seen.has(String(c.pid)) && (t.kind === 'character' || t.kind === 'supporter')) fresh.push(`${c.pid} ${nameOf(c)}, ${c.set} (${t.slug})`); return { c, at: photo(c, { at: hand.at?.[c.pid], face: faces[c.pid] }) }; })]));
  if (fresh.length) log(`trainer strips: ${many(fresh.length, 'photo')} nobody has looked at yet (web/trainers.html, site/strips.json): ${fresh.slice(0, 20).join('; ')}${fresh.length > 20 ? ' …' : ''}`); return out;
}
// For the binder's own file (data/trainers/…): the strip on its first page.
export const stripOf = l => l?.map(({ c, at }) => [c.img, ...at]);

export const KINDS = [['people', 'People', 'person', 'people', ['character']], ['supporters', 'Supporters', 'Supporter', 'Supporters', ['supporter']], ['items', 'Items', 'Item', 'Items', ['item', 'tool', 'other']], ['stadiums', 'Stadiums', 'Stadium', 'Stadiums', ['stadium']]];
// How far a strip hangs askew: the same every day.
const askew = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
// all: the Trainers as in data/shelves.json. → { html, tabs, count, sets }: the strips by kind, the row of kinds, how many there are, and the sets their captions name.
export function trainersPage({ trainers: all, strips: of }) {
  const sets = new Map(), at = c => { const k = `${c.set}|${yearOf(c.d)}`; if (!sets.has(k)) sets.set(k, sets.size); return sets.get(k); };
  const strip = t => {
    const l = of.get(t.slug) ?? [];
    return `<li class="strip" id="${t.slug}" style="--r:${((askew(t.name) - .5) * 4.4).toFixed(1)}deg;--d:${(askew(t.slug) * -5).toFixed(1)}s"><a class="paper" href="trainer/${t.slug}" data-y="${span(t.first, t.last)}"${l.length ? ` data-p="${text(l.map(({ c, at: p }) => [short(c.img), ...p, at(c)].join()).join(' '))}"` : ''}>${l.map(() => '<i></i>').join('')}<b>${text(t.name)}</b> <small>${many(t.cards, 'card')}</small></a></li>`;
  };
  const kinds = KINDS.map(([k, title, one, more, kind]) => ({ k, title, one, more, l: all.filter(t => kind.includes(t.kind)).map(t => ({ t, n: of.get(t.slug)?.length ?? 0 })).sort((a, b) => b.n - a.n || b.t.cards - a.t.cards || a.t.name.localeCompare(b.t.name)).map(x => x.t) })).filter(x => x.l.length);
  const html = kinds.map(({ k, one, more, l }, i) => `<section id="${k}"${i ? ' hidden' : ''}><h2>${many(l.length, one, more)}</h2><ul class="lines">${l.map(strip).join('\n')}</ul></section>`).join('\n');
  const known = [...all].filter(t => t.kind === 'character').sort((a, b) => b.cards - a.cards).slice(0, 3).map(t => t.name), n = k => kinds.find(x => x.k === k)?.l.length ?? 0;
  return { html, count: all.length, about: text(`${num(n('people'))} people such as ${known.slice(0, -1).join(', ')} and ${known.at(-1)}, ${num(n('supporters'))} Supporters, ${num(n('items'))} Items and ${num(n('stadiums'))} Stadiums, each with all of its English cards.`), first: kinds.length ? many(kinds[0].l.length, kinds[0].one, kinds[0].more).replace(/ .*/, '<span>$&</span>') : '', tabs: kinds.map(({ k, title }, i) => `<button type="button" data-kind="${k}" aria-pressed="${!i}">${title}</button>`).join(''), more: others('trainers'), sets: JSON.stringify([...sets.keys()].map(k => k.replace(/\|(\d+)$/, ', $1'))).replace(/</g, '\\u003c') };
}
