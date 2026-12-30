// For recognizing a card held up to the camera (web/scan/): 64 numbers for each card picture, and the list of cards that goes with them. The page makes the same numbers from what the camera sees and looks for the nearest.
// site/scan/learned.bin: which differences between pictures matter and how to find a card's corners, learned once from 22,000 pictures and made worse on purpose, never changed since. learned.json says what's where in it (web/scan/pack.js).
// site/scan/prints.txt: one line per picture, its address (0 TCGdex, 1 pokemontcg.io, 2 Scrydex) and its numbers. Pictures of new cards are looked at here, in the build; cache/prints.json keeps those until keep.js puts them into the file once a month.
// Nothing depends on it: without a picture a card just can't be recognized yet.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { rank, titleOf } from '../web/numbers.js';
import { address } from '../web/pictures.js';
import { ENERGY, HOSTS, srcOf } from '../web/scan/cards.js';
import { H, plain, PLAIN, W } from '../web/scan/desc.js';
import { parts, unpack } from '../web/scan/pack.js';
import { load, save } from './net.js';
import { bytes, part, png } from './outlines.js';

export const SIZE = 64;
// A picture's address, short and without what's drawn on it. null: from somewhere else.
export function codeOf(img) { const src = img?.split('#')[0], h = src ? HOSTS.findIndex(x => src.startsWith(x)) : -1; return h < 0 ? null : h + src.slice(HOSTS[h].length); }

// ── the numbers ──
export function learnedFrom(root) {
  const about = load(path.join(root, 'site/scan/learned.json')), b = fs.readFileSync(path.join(root, 'site/scan/learned.bin'));
  return { about, bytes: b, base: parts(unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), about.match), about.sizes).base };
}
// pic: { w, h, rgb, alpha } → Int8Array. Clear corners become gray, as in the page.
export function print({ w, h, rgb, alpha }, { P, off, gain }) {
  if (alpha?.some(a => a < 255)) { rgb = rgb.slice(); for (let i = 0; i < w * h; i++) if (alpha[i] < 255) for (let j = 0; j < 3; j++) rgb[i * 3 + j] = (rgb[i * 3 + j] * alpha[i] + 0x77 * (255 - alpha[i])) / 255; }
  const v = plain({ data: part({ w, h, rgb }, [0, 0, 1, 1], W, H) }, new Float32Array(PLAIN)), y = Float32Array.from(off, o => -o); for (let i = 0; i < PLAIN; i++) for (let j = 0; j < SIZE; j++) y[j] += v[i] * P[i * SIZE + j];
  const k = 127 * gain / Math.hypot(...y); return Int8Array.from(y, x => Math.max(-127, Math.min(127, Math.round(x * k))));
}
export const near = (a, b) => { let s = 0, p = 0, q = 0; for (let i = 0; i < SIZE; i++) { s += a[i] * b[i]; p += a[i] * a[i]; q += b[i] * b[i]; } return s / Math.sqrt(p * q || 1); };

// ── the file ── Lines in the order of their addresses, so what's new is easy to see.
const packed = v => Buffer.from(v.buffer, v.byteOffset, v.length).toString('base64').replace(/=+$/, ''), opened = s => { const b = Buffer.from(s, 'base64'); if (b.length !== SIZE) throw new Error(`not ${SIZE} numbers: ${s}`); return Int8Array.from(b, x => x << 24 >> 24); };
export const printsFrom = text => new Map(text.split('\n').filter(Boolean).map(l => { const i = l.lastIndexOf(' '); return [l.slice(0, i), opened(l.slice(i + 1))]; }));
export const printsText = prints => [...prints].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([code, v]) => `${code} ${packed(v)}`).join('\n') + '\n';
export const knownPrints = root => printsFrom(fs.readFileSync(path.join(root, 'site/scan/prints.txt'), 'utf8'));
// What the builds have found since the last time, put into the file (keep.js) → { text, count }, or null
export function printsFile({ root, dir }) {
  const news = Object.entries(load(path.join(dir, 'prints.json')) ?? {}); if (!news.length) return null;
  const all = knownPrints(root), had = all.size; for (const [code, s] of news) if (!all.has(code)) all.set(code, opened(s));
  return all.size > had ? { text: printsText(all), count: all.size - had } : null;
}

// ── new cards ── At most `most` pictures and `minutes` a day, the newest cards first; the rest is for the next day. → every picture's numbers so far
export async function findPrints({ pockets, root, dir, learned, most = 400, minutes = 4, pause = 250, log = console.log, picture = bytes }) {
  const all = knownPrints(root), file = path.join(dir, 'prints.json'), found = load(file) ?? {}, end = Date.now() + minutes * 60_000, todo = new Map();
  for (const [code, s] of Object.entries(found)) if (all.has(code)) delete found[code]; else all.set(code, opened(s));
  for (const p of pockets) { const code = codeOf(p.img); if (code && !all.has(code) && !(todo.get(code) >= p.d)) todo.set(code, p.d); }
  const list = [...todo].sort((a, b) => b[1] - a[1]).slice(0, most); let n = 0, failed = 0;
  for (const [code] of list) {
    if (Date.now() > end || failed > 9) break;
    try { const v = print(png(await picture(address(srcOf(code)).replace(/\.webp$/, '.png'))), learned.base); all.set(code, v); found[code] = packed(v); n++; failed = 0; } catch (e) { failed++; log(`scan: no picture at ${srcOf(code)}: ${e.message}`); }
    await new Promise(r => setTimeout(r, pause));
  }
  save(file, found); if (todo.size) log(`scan: ${n} new pictures, ${todo.size - n} to do`); return all;
}

// ── what the page loads ──
// Cards with the same drawing: the same name and numbers this near. (Tried on real photos: as good as laying the pictures over each other.) Basic Energy cards all look alike, whatever their name, and in foil their color says little: the other ones of the same set always count, too.
export const SAME = { card: .65, energy: .85, beside: .5 };
// cents.json: what the cheapest version of each card with a twin costs today, for which of them is meant (cards.js). It's a file of its own, as it changes every day and the others don't.
// sets: [{ slug, cards }], every set's file. → cards.json, and the other file under a name made of what's in it: the two only work together, and a browser may still have yesterday's list.
export function scanFiles({ pockets, prints, learned, sets = [] }) {
  const L = { img: [], name: [], set: [], sets: [], no: [], first: [], where: [], files: sets.map(s => s.slug), twins: {} }, seen = new Set(), rows = [], names = new Map();
  // The file a card is in: the one of its own set if it can be, which is the one with most of that set's cards.
  const inside = new Map(), most = new Map(); sets.forEach(({ cards }, n) => { for (const c of cards) { inside.has(c.id) ? inside.get(c.id).push(n) : inside.set(c.id, [n]); const m = most.get(c.set) ?? most.set(c.set, new Map()).get(c.set); m.set(n, (m.get(n) ?? 0) + 1); } });
  const own = new Map([...most].map(([set, m]) => [set, [...m].reduce((a, x) => x[1] > a[1] ? x : a)[0]])), fileOf = p => { const l = inside.get(p.id) ?? [], n = own.get(p.set); return l.includes(n) ? n : l[0] ?? -1; };
  // The version that's meant when nothing else is said: the ordinary one, from the set itself.
  const card = p => `${titleOf(p)}|${p.set}|${p.no ?? ''}`, order = p => (fileOf(p) === own.get(p.set) ? 0 : 1000) + rank(p), plain = new Map(); for (const p of pockets) { const k = card(p), was = plain.get(k); if (!was || order(p) < was[0]) plain.set(k, [order(p), p]); }
  for (const p of pockets) {
    const code = codeOf(p.img), v = code && prints.get(code); if (!v || seen.has(code)) continue; seen.add(code);
    const i = rows.push(v) - 1, name = titleOf(p), first = plain.get(card(p))[1]; let s = L.sets.indexOf(p.set); if (s < 0) s = L.sets.push(p.set) - 1;
    L.img.push(code); L.name.push(name); L.set.push(s); L.no.push(p.no ?? ''); L.first.push(first.id); L.where.push(fileOf(first));
    const family = ENERGY.test(name) ? 'energy' : name.replace(/^Basic /, ''); if (!names.has(family)) names.set(family, []); names.get(family).push(i);
  }
  const twins = rows.map(() => []); for (const [family, l] of names) for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) { const s = near(rows[l[a]], rows[l[b]]), beside = family === 'energy' && L.set[l[a]] === L.set[l[b]] && s > SAME.beside; if (beside || s > SAME[family === 'energy' ? 'energy' : 'card']) { twins[l[a]].push([l[b], s, beside]); twins[l[b]].push([l[a], s, beside]); } }
  twins.forEach((l, i) => { if (!l.length) return; l.sort((a, b) => b[1] - a[1]); // the page looks at the first dozen: in turns one from another set and one from the same
    const there = l.filter(x => !x[2]), here = l.filter(x => x[2]), order = there.flatMap((x, n) => here[n] ? [x, here[n]] : [x]).concat(here.slice(there.length)); L.twins[i] = order.slice(0, 40).map(x => x[0]); });
  const low = new Map(); for (const p of pockets) if (p.price != null) { const k = card(p); low.set(k, Math.min(low.get(k) ?? Infinity, p.price)); } const cents = L.img.map((_, i) => L.twins[i] ? Math.round((low.get(`${L.name[i]}|${L.sets[L.set[i]]}|${L.no[i]}`) ?? 0) * 100) : 0);
  const D = Buffer.concat(rows.map(v => Buffer.from(v.buffer, v.byteOffset, SIZE))), all = Buffer.concat([learned.bytes, D]), text = JSON.stringify(L), file = `${createHash('sha256').update(all).update(text).digest('hex').slice(0, 12)}.bin`;
  return { [file]: all, 'cents.json': JSON.stringify({ file, cents }), 'cards.json': JSON.stringify({ file, bytes: all.length, match: [...learned.about.match, ['D', 'c', D.length]], sizes: { ...learned.about.sizes, base: { ...learned.about.sizes.base, n: rows.length } }, ...L }) };
}
