// Finds the outlines for cards of new sets, which nobody has looked at yet: where the Pokémon is on the picture, so the foil can stay off it (web/foil.js says on which cards).
// A small model says roughly where it is, the picture's own colors where exactly. Then a rule learned from 900 outlines judged by eye throws away what looks wrong: such a card shines all over, as it would without this.
// On 30 new cards tried by eye, 8 of the 9 it was at least 94% sure of were right; below that every second one was not. So only those count.
// cache/outlines.json keeps what was found, build/keep.js puts it into site/masks.json once a month. Nothing depends on it: without the model or the pictures the build goes on.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { foilOf } from '../web/foil.js';
import { large } from '../web/pictures.js';
import { pack, SIZE } from './masks.js';
import { net } from './model.js';
import { AGENT, load, save } from './net.js';
import { refine, tidy } from './refine.js';

// U²-Net-p by Xuebin Qin and others, Apache-2.0, as the project rembg keeps it. Only this very file is used.
const MODEL = { url: 'https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx', sha256: '309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8' };
const RULE = { limit: .94, mu: [0.4269, 0.04106, -0.9135, 0.3811, 0.03644, 0.7946, 0.9274, 0.8797, 6.665, 6.435, 0.726, 0.5376, 0.9888, 0.2255, 0.1559, 0.01318, 0.04571, 0.06528, 2.486, 0.6661, 0.3701, 1.305, 0.4053, 0.1798, 9.37], sd: [0.1875, 0.06256, 0.5189, 0.1883, 0.05606, 0.2008, 0.1403, 0.1807, 2.514, 10.36, 0.1029, 0.1282, 0.07073, 0.3452, 0.2536, 0.08768, 0.1098, 0.09947, 0.5269, 0.7575, 0.33, 0.6455, 0.491, 0.3032, 7.825], w: [0.3527, -0.8476, 1.069, 0.3489, -0.2827, 0.1375, -0.1042, 0.255, 0.285, -0.1825, 0.3435, 0.4761, 0.1144, 0.2279, -0.2338, 0.1112, 0.003773, -0.001615, -0.256, -0.2086, -0.1602, -0.6171, 0.1935, 0.05391, 0.08149, 2.541] };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export async function bytes(url) { const r = await fetch(url, { headers: { 'user-agent': AGENT }, signal: AbortSignal.timeout(60_000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return Buffer.from(await r.arrayBuffer()); }
async function modelFile(dir, log) {
  const file = path.join(dir, 'model.onnx'), good = b => crypto.createHash('sha256').update(b).digest('hex') === MODEL.sha256;
  if (fs.existsSync(file)) { const b = fs.readFileSync(file); if (good(b)) return b; }
  const b = await bytes(MODEL.url); if (!good(b)) throw new Error('the model isn’t the file it was'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, b); log(`outlines: model fetched (${(b.length / 1e6).toFixed(1)} MB)`); return b;
}

// A PNG with 8 bits per color → { w, h, rgb, alpha }. alpha: how solid each point is, 0 to 255.
export function png(b) {
  if (b.length < 40 || b.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG'); let at = 8, head, palette, clear = []; const data = [];
  while (at < b.length) { const n = b.readUInt32BE(at), kind = b.toString('latin1', at + 4, at + 8), part = b.subarray(at + 8, at + 8 + n); if (kind === 'IHDR') head = part; else if (kind === 'PLTE') palette = part; else if (kind === 'tRNS') clear = part; else if (kind === 'IDAT') data.push(part); else if (kind === 'IEND') break; at += n + 12; }
  const w = head.readUInt32BE(0), h = head.readUInt32BE(4), type = head[9], per = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type]; if (head[8] !== 8 || !per || w * h > 9e6) throw new Error('a kind of PNG this can’t read');
  const raw = zlib.inflateSync(Buffer.concat(data), { maxOutputLength: (w * per + 1) * h + 8 * (w + h) * per }), rgb = new Uint8Array(w * h * 3), alpha = new Uint8Array(w * h).fill(255); let from = 0;
  // From coarse to fine in seven goes (first column, first row, every …th of each), or all at once.
  for (const [l, t, dx, dy] of head[12] ? [[0, 0, 8, 8], [4, 0, 8, 8], [0, 4, 4, 8], [2, 0, 4, 4], [0, 2, 2, 4], [1, 0, 2, 2], [0, 1, 1, 2]] : [[0, 0, 1, 1]]) {
    const W = Math.ceil((w - l) / dx), H = Math.ceil((h - t) / dy), line = W * per; if (W < 1 || H < 1) continue; let above = new Uint8Array(line);
    for (let y = 0; y < H; y++) { const f = raw[from++], px = new Uint8Array(line);
      for (let x = 0; x < line; x++) { const a = x >= per ? px[x - per] : 0, u = above[x], c = x >= per ? above[x - per] : 0; let v = 0; if (f === 1) v = a; else if (f === 2) v = u; else if (f === 3) v = (a + u) >> 1; else if (f === 4) { const p = a + u - c, i = Math.abs(p - a), j = Math.abs(p - u), k = Math.abs(p - c); v = i <= j && i <= k ? a : j <= k ? u : c; } px[x] = raw[from++] + v; }
      for (let x = 0; x < W; x++) { const to = (t + y * dy) * w + l + x * dx; for (let j = 0; j < 3; j++) rgb[to * 3 + j] = type === 3 ? palette[px[x] * 3 + j] : px[x * per + (per < 3 ? 0 : j)]; if (type > 3) alpha[to] = px[x * per + per - 1]; else if (type === 3) alpha[to] = clear[px[x]] ?? 255; } above = px; } }
  return { w, h, rgb, alpha };
}
// A part of a picture in another size, each point the average of what it covers. 0 to 255.
export function part({ w, h, rgb }, [l, t, r, b], W, H) {
  const out = new Float32Array(W * H * 3), X = i => (l + (r - l) * i / W) * w, Y = i => (t + (b - t) * i / H) * h;
  for (let y = 0; y < H; y++) { const y0 = Math.min(h - 1, Math.floor(Y(y))), y1 = clamp(Math.round(Y(y + 1)), y0 + 1, h); for (let x = 0; x < W; x++) { const x0 = Math.min(w - 1, Math.floor(X(x))), x1 = clamp(Math.round(X(x + 1)), x0 + 1, w), k = (y1 - y0) * (x1 - x0), o = (y * W + x) * 3; for (let v = y0; v < y1; v++) for (let u = x0; u < x1; u++) for (let j = 0; j < 3; j++) out[o + j] += rgb[(v * w + u) * 3 + j] / k; } }
  return out;
}
// What the model sees, W × H, 0 to 1.
function look(run, pic, box, W, H) {
  const [h, w] = W > H ? [224, 320] : [320, 224], px = part(pic, box, w, h), n = w * h, x = new Float32Array(n * 3), top = px.reduce((a, b) => Math.max(a, b), 1), mean = [.485, .456, .406], sd = [.229, .224, .225];
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) x[j * n + i] = (px[i * 3 + j] / top - mean[j]) / sd[j];
  const y = run(x, h, w), out = new Float32Array(W * H); for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) { let s = 0, k = 0; for (let b = Math.floor(v * h / H); b < Math.ceil((v + 1) * h / H); b++) for (let a = Math.floor(u * w / W); a < Math.ceil((u + 1) * w / W); a++) { s += y[b * w + a]; k++; } out[v * W + u] = Math.min(1, s / k); }
  return out;
}
function parts(on, W, H) { const id = new Int32Array(W * H).fill(-1), list = []; for (let i = 0; i < W * H; i++) { if (id[i] >= 0) continue; const v = on[i], q = [i]; id[i] = list.length; for (let k = 0; k < q.length; k++) { const j = q[k], x = j % W, y = (j - x) / W; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, n = Y * W + X; if (X >= 0 && Y >= 0 && X < W && Y < H && id[n] < 0 && on[n] === v) { id[n] = list.length; q.push(n); } } } list.push({ v, cells: q }); } return list; }

// px: the picture, 2 points to a cell; seen: what the model says of each cell → { mask, sure }. sure: how much it looks like the good ones.
export function cut(px, seen, W, H) {
  const M = W * H, F = new Float32Array(M * 3), C = 2, mask = new Uint8Array(M), share = f => { let n = 0; for (const v of seen) n += f(v); return n / M; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let r = 0, g = 0, b = 0; for (let v = 0; v < C; v++) for (let u = 0; u < C; u++) { const q = ((y * C + v) * W * C + x * C + u) * 3; r += px[q]; g += px[q + 1]; b += px[q + 2]; } const k = C * C * 255, i = (y * W + x) * 3; r /= k; g /= k; b /= k; F[i] = (.3 * r + .59 * g + .11 * b) * 1.2; F[i + 1] = r - g; F[i + 2] = b - (r + g) / 2; }
  const peak = seen.reduce((a, b) => Math.max(a, b), 0), inNN = share(v => v > .5), trust = clamp((.93 - inNN) / .12, .15, 1), say = Float32Array.from(seen, q => q > .5 ? (q - .5) * 6 * trust : -(1 - q / .5) * 1.05 * clamp((peak - .3) / .5, 0, 1));
  // Six colors for the Pokémon, six for the rest.
  const colors = pts => { const K = 6; if (pts.length < 30) return null; let c = Array.from({ length: K }, (_, k) => { const i = pts[Math.floor((k + .5) / K * pts.length)] * 3; return [F[i], F[i + 1], F[i + 2]]; }); const who = new Uint8Array(pts.length);
    for (let t = 0; t < 10; t++) { const s = c.map(() => [0, 0, 0, 0]); for (let q = 0; q < pts.length; q++) { const i = pts[q] * 3; let b = 0, bd = 1e9; for (let k = 0; k < K; k++) { const e = (F[i] - c[k][0]) ** 2 + (F[i + 1] - c[k][1]) ** 2 + (F[i + 2] - c[k][2]) ** 2; if (e < bd) { bd = e; b = k; } } who[q] = b; for (let j = 0; j < 3; j++) s[b][j] += F[i + j]; s[b][3]++; } c = c.map((x, k) => s[k][3] ? [0, 1, 2].map(j => s[k][j] / s[k][3]) : x); }
    const v = c.map(() => [0, 0, 0, 0]); for (let q = 0; q < pts.length; q++) { const k = who[q], i = pts[q] * 3; for (let j = 0; j < 3; j++) v[k][j] += (F[i + j] - c[k][j]) ** 2; v[k][3]++; } return c.map((x, k) => ({ x, v: [0, 1, 2].map(j => v[k][j] / (v[k][3] + 1) + .0013), p: (v[k][3] + 1) / (pts.length + K) })); };
  const like = (m, i) => { let s = 1e-3; for (const { x, v, p } of m) { const e = (F[i] - x[0]) ** 2 / v[0] + (F[i + 1] - x[1]) ** 2 / v[1] + (F[i + 2] - x[2]) ** 2 / v[2]; if (e < 40) s += p * Math.exp(-e / 2) / Math.sqrt(v[0] * v[1] * v[2]); } return s; };
  const dif = (a, b) => (F[a * 3] - F[b * 3]) ** 2 + (F[a * 3 + 1] - F[b * 3 + 1]) ** 2 + (F[a * 3 + 2] - F[b * 3 + 2]) ** 2; let mean = 0; for (let y = 0; y < H; y++) for (let x = 1; x < W; x++) mean += dif(y * W + x, y * W + x - 1); mean = mean / (H * (W - 1)) * 1.2 + 1e-6;
  const wx = new Float32Array(M), wy = new Float32Array(M); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (x) wx[i] = .02 + Math.exp(-dif(i, i - 1) / mean); if (y) wy[i] = .02 + Math.exp(-dif(i, i - W) / mean); }
  let X = Float32Array.from(say, s => 1 / (1 + Math.exp(-s))), apart = 0; const lam = new Float32Array(M), p = new Float32Array(M);
  for (let round = 0; round < 4; round++) {
    const on = [], off = []; for (let i = 0; i < M; i++) if (X[i] > .72) on.push(i); else if (X[i] < .30) off.push(i); const A = colors(on), B = colors(off); if (!A || !B) break; apart = 0;
    for (let i = 0; i < M; i++) { const l = clamp(Math.log(like(A, i * 3) / like(B, i * 3)), -3, 3); apart += Math.abs(l) / M; p[i] = 1 / (1 + Math.exp(-(l * .6 + say[i]))); lam[i] = .02 + .2 * Math.abs(p[i] - .5); }
    X = p.slice(); for (let t = 0; t < 110; t++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; let s = lam[i] * p[i], z = lam[i]; if (x) { s += wx[i] * X[i - 1]; z += wx[i]; } if (x < W - 1) { s += wx[i + 1] * X[i + 1]; z += wx[i + 1]; } if (y) { s += wy[i] * X[i - W]; z += wy[i]; } if (y < H - 1) { s += wy[i + W] * X[i + W]; z += wy[i + W]; } X[i] += 1.6 * (s / z - X[i]); }
  }
  for (let i = 0; i < M; i++) mask[i] = X[i] > .5 ? 1 : 0; for (const [v, most] of [[0, .012], [1, .010], [0, .012]]) for (const c of parts(mask, W, H)) if (c.v === v && c.cells.length < M * most) for (const i of c.cells) mask[i] = 1 - v;
  // How much is it like the ones that were good?
  let area = 0, rim = 0, sureness = 0, both = 0, any = 0; const sides = [0, 0, 0, 0]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, m = mask[i], q = seen[i] > .5; area += m; if (x && mask[i - 1] !== m) rim++; if (y && mask[i - W] !== m) rim++; sureness += Math.abs(X[i] - .5) * 2 / M; both += m && q; any += m || q; if (m) { if (!x) sides[3] += 1 / H; if (x === W - 1) sides[1] += 1 / H; if (!y) sides[0] += 1 / W; if (y === H - 1) sides[2] += 1 / W; } }
  rim /= Math.sqrt(area + 1); const a = area / M, same = both / (any || 1), kept = both / (inNN * M || 1), count = parts(mask, W, H).filter(c => c.v).length, sq = x => x * x;
  const x = [a, sq(a - .35), Math.log(a + .02), inNN, sq(inNN - .35), same, kept, sq(kept), rim, sq(rim - 7), sureness, sq(sureness), peak, 0, 0, 0, a - inNN, Math.abs(a - inNN), apart, sides.reduce((a, b) => a + b), Math.max(...sides), count, 0, 0, rim * count];
  return { mask, area: a, sure: a < .035 || a > .93 ? 0 : 1 / (1 + Math.exp(-x.reduce((s, v, k) => s + RULE.w[k] * (v - RULE.mu[k]) / RULE.sd[k], RULE.w.at(-1)))) };
}
export function outline(run, pic, box) { const shape = box[3] - box[1] > .9 ? 't' : 'w', [W, H] = SIZE[shape], px = part(pic, box, W * 2, H * 2), { mask, area, sure } = cut(px, look(run, pic, box, W, H), W, H); if (sure < RULE.limit) return { text: '', area, sure };
  const twice = Uint8Array.from({ length: W * H * 4 }, (_, i) => mask[(i / (W * 4) | 0) * W + (i % (W * 2) >> 1)]); return { text: pack(tidy(refine(px, twice, W * 2, H * 2), W * 2, H * 2, 60, 40), shape.toUpperCase()), area, sure }; }

// → { product number: text } of what's been found so far. masks: the ones of site/masks.json. At most `most` pictures and `minutes` a day, the dearest cards first; the rest is for the next day.
export async function findOutlines({ pockets, masks, dir, now = new Date(), most = 40, minutes = 5, log = console.log, model = async () => net(await modelFile(dir, log)), picture = bytes, pause = 300 }) {
  const file = path.join(dir, 'outlines.json'), seen = load(file) ?? {}, end = Date.now() + minutes * 60_000, from = new Date(now); from.setUTCMonth(from.getUTCMonth() - 5); const since = from.getUTCFullYear() * 100 + from.getUTCMonth() + 1, todo = new Map();
  for (const p of pockets) { const { subject, at } = foilOf(p); if (!subject || !p.img || p.d < since || p.pid in masks || seen[p.pid]?.[0] === p.img) continue; if (!todo.has(p.pid)) todo.set(p.pid, { ...p, at }); }
  const list = [...todo.values()].sort((a, b) => (b.price ?? 0) - (a.price ?? 0)).slice(0, most); let run, n = 0, good = 0;
  try { for (const p of list) { if (Date.now() > end) break; run ??= await model(); let pic; try { pic = png(await picture(large(p.img).replace(/\.webp$/, '.png'))); } catch (e) { log(`outlines: no picture for ${p.name}: ${e.message}`); continue; }
    const { text } = outline(run, pic, p.at); seen[p.pid] = [p.img, text]; n++; good += !!text; save(file, seen); await new Promise(r => setTimeout(r, pause)); } } catch (e) { log(`outlines: ${e.message}`); }
  if (list.length) log(`outlines: ${good} of ${n} new ones good, ${todo.size - n} to do`);
  return Object.fromEntries(Object.entries(seen).filter(([pid, [, t]]) => t && !(pid in masks)).map(([pid, [, t]]) => [pid, t]));
}
