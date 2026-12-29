// The covers of the binders on the shelf (web/cover.js), worked out from the pictures once and kept in site/covers.json: the color of the leather for each set with a logo, and two colors of every card for the tiles.
import path from 'node:path';
import { address } from '../web/pictures.js';
import { framed } from '../web/shelf.js';
import { foilOf } from '../web/foil.js';
import { load, save } from './net.js';
import { bytes, part, png } from './outlines.js';

// ── the leather ──
const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, gam = v => Math.round(Math.min(1, Math.max(0, v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)) * 255);
// A color as people see it: how light, how colorful, which hue (OKLCH).
export function seen(r, g, b) {
  const R = lin(r), G = lin(g), B = lin(b), l = Math.cbrt(.4122214708 * R + .5363325363 * G + .0514459929 * B), m = Math.cbrt(.2119034982 * R + .6806995451 * G + .1073969566 * B), s = Math.cbrt(.0883024619 * R + .2817188376 * G + .6299787005 * B);
  const L = .2104542553 * l + .7936177850 * m - .0040720468 * s, a = 1.9779984951 * l - 2.4285922050 * m + .4505937099 * s, c = .0259040371 * l + .7827717662 * m - .8086757660 * s; return [L, Math.hypot(a, c), (Math.atan2(c, a) * 180 / Math.PI + 360) % 360];
}
function shown(L, C, h) { const a = C * Math.cos(h * Math.PI / 180), c = C * Math.sin(h * Math.PI / 180), l = (L + .3963377774 * a + .2158037573 * c) ** 3, m = (L - .1055613458 * a - .0638541728 * c) ** 3, s = (L - .0894841775 * a - 1.2914855480 * c) ** 3; return [gam(4.0767416621 * l - 3.3077115913 * m + .2309699292 * s), gam(-1.2684380046 * l + 2.6097574011 * m - .3413193965 * s), gam(-.0041960863 * l - .7034186147 * m + 1.7076147010 * s)]; }
const BINS = 36, LOGO = 1, ART = .7, BOTH = 1.2, LEAST = .005;
// Dark orange is brown and dark yellow is mud, and gold hardly shows on either: those hues only count when there's next to nothing else.
const step = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mud = h => 1 - .985 * step(h, 32, 50) * (1 - step(h, 112, 132));
function hues(px, step, alpha) { const out = new Float64Array(BINS); let n = 0; for (let i = 0; i < px.length; i += step) { if (alpha && px[i + 3] < 140) continue; n++; const [, C, h] = seen(px[i], px[i + 1], px[i + 2]); if (C > .035) out[Math.floor(h / 360 * BINS) % BINS] += Math.min(C, .2) ** 1.3; } return n ? out.map(v => v / n) : out; }
// The color of the leather, as "#rrggbb": the hue the logo and the art on the spine have most of, one they share before one that only one of them has. Always about as dark, so gold shows on every one. Black for a set without a hue that makes good leather.
// logo and art: pixels, four bytes each.
export function leather(logo, art) {
  const wide = v => v.map((_, i) => { let s = 0; for (let k = -2; k <= 2; k++) s += v[(i + k + BINS) % BINS] * [.35, .8, 1, .8, .35][k + 2]; return s; }), none = new Float64Array(BINS), a = wide(logo ? hues(logo, 4, true) : none), b = wide(art ? hues(art, 4, false) : none), all = a.map((v, i) => (v * LOGO + b[i] * ART + BOTH * Math.sqrt(v * b[i])) * mud((i + .5) * 360 / BINS)); let best = 0; all.forEach((v, i) => { if (v > all[best]) best = i; });
  let x = 0, y = 0; for (let k = -2; k <= 2; k++) { const i = (best + k + BINS) % BINS, h = (i + .5) * 2 * Math.PI / BINS; x += Math.cos(h) * all[i]; y += Math.sin(h) * all[i]; } const h = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  const [r, g, c] = all[best] < LEAST ? shown(.25, .012, 275) : shown(.372 + .045 * Math.cos((h - 150) * Math.PI / 180), .088, h); return '#' + [r, g, c].map(v => v.toString(16).padStart(2, '0')).join('');
}

// ── two colors of a card ── A tile as small as a fingernail shows no picture, and the average of one is always the same gray brown. So: the two colors its art falls into, lively ones counting more, the light one first. Three hex digits each.
export function two(px) {
  const n = px.length / 3, P = Array.from({ length: n }, (_, i) => [px[i * 3], px[i * 3 + 1], px[i * 3 + 2]]), W = P.map(p => { const M = Math.max(...p); return .04 + (M ? (M - Math.min(...p)) / M * M / 255 : 0) ** 1.5; }), far = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
  const mean = of => { const s = [0, 0, 0]; let w = 0; for (const i of of) { w += W[i]; for (let j = 0; j < 3; j++) s[j] += P[i][j] * W[i]; } return s.map(v => v / w); }, all = P.map((_, i) => i); let a = mean(all), b = P[all.reduce((x, i) => far(P[i], a) * W[i] > far(P[x], a) * W[x] ? i : x, 0)];
  for (let k = 0; k < 8; k++) { const A = [], B = []; for (const i of all) (far(P[i], a) <= far(P[i], b) ? A : B).push(i); if (A.length) a = mean(A); if (B.length) b = mean(B); }
  const light = p => p[0] * .3 + p[1] * .55 + p[2] * .15; return (light(a) > light(b) ? [a, b] : [b, a]).map(c => c.map(v => Math.round(v / 17).toString(16)).join('')).join('');
}
// All of them in one small file (data/covers.bin; read by tones() in web/covertiles.js): how many, then how far each product number is from the one before, seven bits to a byte, then three bytes of color each.
export function tilesFile(tiles) {
  const all = Object.entries(tiles).filter(([pid, c]) => +pid > 0 && /^[0-9a-f]{6}$/.test(c)).map(([pid, c]) => [+pid, c]).sort((a, b) => a[0] - b[0]), steps = []; let last = 0;
  for (const [pid] of all) { let d = pid - last; last = pid; while (d > 127) { steps.push(d & 127 | 128); d >>>= 7; } steps.push(d); }
  const head = Buffer.alloc(4); head.writeUInt32LE(all.length); return Buffer.concat([head, Buffer.from(steps), Buffer.from(all.map(x => x[1]).join(''), 'hex')]);
}
// The other way round, for site/covers.json, which keeps them as this very file.
export function tilesOf(file) { const n = file.readUInt32LE(0), out = {}; let at = 4, pid = 0; const pids = Array.from({ length: n }, () => { let d = 0, s = 0, b; do { b = file[at++]; d += (b & 127) * 2 ** s; s += 7; } while (b & 128); return pid += d; }); pids.forEach((p, i) => { out[p] = file.toString('hex', at + i * 3, at + i * 3 + 3); }); return out; }

// Points of a picture with how solid they are, four bytes each, for leather().
const small = ({ w, h, rgb, alpha }, most = 9000) => { const s = Math.max(1, Math.round(Math.sqrt(w * h / most))), out = []; for (let y = s >> 1; y < h; y += s) for (let x = s >> 1; x < w; x += s) { const i = y * w + x; out.push(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2], alpha[i]); } return out; };
const solid = px => { const out = []; for (let i = 0; i < px.length; i += 3) out.push(px[i], px[i + 1], px[i + 2], 255); return out; }, square = q => { const w = q.r - q.l, h = (q.b - q.t) * 1.3968, s = Math.min(w, h); return [q.l + (w - s) / 2, q.t + (h - s) / 1.3968 * .4, q.l + (w + s) / 2, q.t + ((h - s) * .4 + s) / 1.3968]; };
// → { leather: { slug: [color, how wide the logo is for its height, in hundredths] }, tiles: { product number: two colors } }, with those of new sets and cards, a few a day. cache/covers.json keeps them. What's missing is asked for again the next day: a set's cover is black until then, a tile has the color of its card's type.
export async function findCovers({ sets, pockets, known, dir, picture = bytes, most = 40, pause = 300, log = console.log }) {
  const file = path.join(dir, 'covers.json'), own = load(file) ?? {}, got = { leather: { ...own.leather, ...known.leather }, tiles: { ...own.tiles, ...known.tiles } }, new_ = { leather: { ...own.leather }, tiles: { ...own.tiles } }, read = async url => { const p = png(await picture(url.replace(/\.webp$/, '.png'))); await new Promise(r => setTimeout(r, pause)); return p; }; let n = 0, left = most;
  for (const s of [...sets].sort((a, b) => b.d - a.d)) if (s.logo && !got.leather[s.slug] && left > 1) try { left -= 2; const logo = await read(s.logo), art = s.cover?.[0] ? solid(part(await read(address(s.cover[0])), [.1, .12, .9, .5], 48, 34)) : null; got.leather[s.slug] = new_.leather[s.slug] = [leather(small(logo), art).slice(1), Math.round(logo.w / logo.h * 100)]; n++; } catch (e) { log(`covers: no leather for ${s.slug}: ${e.message}`); }
  const todo = new Map(); for (const p of pockets) if (p.img && !got.tiles[p.pid] && !todo.has(p.pid)) todo.set(p.pid, p);
  for (const p of [...todo.values()].sort((a, b) => b.d - a.d || (b.price ?? 0) - (a.price ?? 0)).slice(0, Math.max(0, left))) try { got.tiles[p.pid] = new_.tiles[p.pid] = two(part(await read(address(p.img)), square(framed({ tags: p.tags, d: p.d, area: foilOf(p) })), 24, 24)); n++; } catch (e) { log(`covers: no colors for ${p.name}: ${e.message}`); }
  if (n) { save(file, new_); log(`covers: ${n} new ones, ${Math.max(0, todo.size - left)} cards to do`); } return got;
}
