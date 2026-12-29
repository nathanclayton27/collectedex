// Reads a QR code from a picture: read({ data, width, height }) → its text, or null. For cameras in browsers that can't do it themselves, iPhones among them (swapscan.js), and for the tests of the site's own codes.
// It knows what swapcode.js writes: plain text with correction L or M. The picture may be tilted, turned and unevenly lit.
import { alignment, BLOCKS, EC, formatBits, frame, MASKS, path, raw } from './swapcode.js';

// ── numbers with 256 values, for the correction ──
const EXP = new Uint8Array(512), LOG = new Uint8Array(256); { let x = 1; for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x << 1 ^ (x >>> 7) * 0x11D; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; }
const times = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0, over = (a, b) => a ? EXP[LOG[a] + 255 - LOG[b]] : 0;
// Puts a block right in its place; null when too much of it is wrong. ec: how many of its bytes are for correction.
function mend(block, ec) {
  const n = block.length, sums = Array.from({ length: ec }, (_, i) => block.reduce((s, b) => times(s, EXP[i]) ^ b, 0)); if (sums.every(s => !s)) return block;
  let far = [1], old = [1], miss = 0, gap = 1, b = 1; // Berlekamp and Massey: the shortest rule behind the sums says where the mistakes are
  for (let i = 0; i < ec; i++) { let d = sums[i]; for (let j = 1; j <= miss; j++) d ^= times(far[j] ?? 0, sums[i - j]); if (!d) { gap++; continue; } const was = [...far], f = over(d, b); old.forEach((x, j) => { far[j + gap] = (far[j + gap] ?? 0) ^ times(f, x); }); for (let j = 0; j < far.length; j++) far[j] ??= 0; if (miss * 2 <= i) { miss = i + 1 - miss; old = was; b = d; gap = 1; } else gap++; }
  if (miss * 2 > ec) return null; const places = []; for (let i = 0; i < n; i++) { let s = 0; far.forEach((x, j) => { s ^= times(x, EXP[(255 - i) * j % 255]); }); if (!s) places.push(i); } if (places.length !== miss) return null;
  const value = Array.from({ length: ec }, (_, i) => far.reduce((s, x, j) => j <= i ? s ^ times(x, sums[i - j]) : s, 0)), out = [...block]; // and Forney: how wrong they are
  for (const p of places) { const x = EXP[(255 - p) % 255]; let top = 0, low = 0, by = 1; for (const v of value) { top ^= times(v, by); by = times(by, x); } by = 1; for (let j = 1; j < far.length; j += 2) { low ^= times(far[j], by); by = times(by, times(x, x)); } if (!low) return null; out[n - 1 - p] ^= times(EXP[p], over(top, low)); }
  return Array.from({ length: ec }, (_, i) => out.reduce((s, b) => times(s, EXP[i]) ^ b, 0)).every(s => !s) ? out : null;
}

// ── from the squares to the text ── dark(x, y): whether that square is.
export function textOf(size, dark) {
  const v = (size - 17) / 4; if (!Number.isInteger(v) || v < 1 || v > 40) return null; const { fixed } = frame(v);
  const one = [], two = []; for (let i = 0; i <= 5; i++) one[i] = dark(8, i); one[6] = dark(8, 7); one[7] = dark(8, 8); one[8] = dark(7, 8); for (let i = 9; i < 15; i++) one[i] = dark(14 - i, 8); for (let i = 0; i < 8; i++) two[i] = dark(size - 1 - i, 8); for (let i = 8; i < 15; i++) two[i] = dark(8, size - 15 + i);
  let best = null, least = 5; for (const level of ['L', 'M']) for (let k = 0; k < 8; k++) { const f = formatBits(level, k); for (const l of [one, two]) { const d = l.reduce((n, b, i) => n + (!!b !== !!(f >>> i & 1)), 0); if (d < least) { least = d; best = [level, k]; } } } if (!best) return null; const [level, mask] = best;
  const words = []; let i = 0; for (const [x, y] of path(size, fixed)) { const on = !!dark(x, y) !== (MASKS[mask](x, y) === 0); if (!(i & 7)) words.push(0); if (on) words[i >>> 3] |= 128 >>> (i & 7); i++; }
  const all = Math.floor(raw(v) / 8), n = BLOCKS[level][v - 1], ec = EC[level][v - 1], short = n - all % n, len = Math.floor(all / n), blocks = Array.from({ length: n }, () => []); let k = 0;
  for (let i = 0; i <= len - ec; i++) for (let b = 0; b < n; b++) if (i < len - ec || b >= short) blocks[b].push(words[k++]); for (let i = 0; i < ec; i++) for (let b = 0; b < n; b++) blocks[b].push(words[k++]);
  const data = []; for (const b of blocks) { const right = mend(b, ec); if (!right) return null; data.push(...right.slice(0, -ec)); }
  let at = 0; const take = c => { let x = 0; for (let j = 0; j < c; j++, at++) x = x * 2 + ((data[at >>> 3] ?? 0) >>> 7 - (at & 7) & 1); return x; }, out = [];
  while (at + 4 <= data.length * 8) { const mode = take(4); if (!mode) break; if (mode !== 4) return null; const c = take(v < 10 ? 8 : 16); if (at + c * 8 > data.length * 8) return null; for (let j = 0; j < c; j++) out.push(take(8)); }
  try { return out.length ? new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(out)) : null; } catch { return null; }
}

// ── from the picture to the squares ──
// Dark or light, each point compared with what's around it.
function shades({ data, width: w, height: h }, part) {
  const g = new Uint8Array(w * h), sums = new Float64Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, v = g[y * w + x] = data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29 >> 8; row += v; sums[(y + 1) * (w + 1) + x + 1] = sums[y * (w + 1) + x + 1] + row; } }
  const r = Math.max(8, Math.round(Math.min(w, h) / part)), out = new Uint8Array(w * h); for (let y = 0; y < h; y++) { const t = Math.max(0, y - r), b = Math.min(h, y + r + 1); for (let x = 0; x < w; x++) { const l = Math.max(0, x - r), q = Math.min(w, x + r + 1), mean = (sums[b * (w + 1) + q] - sums[t * (w + 1) + q] - sums[b * (w + 1) + l] + sums[t * (w + 1) + l]) / ((b - t) * (q - l)); out[y * w + x] = g[y * w + x] < mean - 6 ? 1 : 0; } }
  return { w, h, at: (x, y) => x >= 0 && y >= 0 && x < w && y < h ? out[(y | 0) * w + (x | 0)] : 0 };
}
const near = (runs, unit, slack) => [1, 1, 3, 1, 1].every((n, i) => Math.abs(runs[i] - n * unit) < n * unit * slack);
// The three large squares in the corners: along any line through them dark and light take turns as 1, 1, 3, 1, 1.
function corners(p) {
  const found = [], cross = (x, y, dx, dy, most) => { // from the middle of one both ways along a line
    const run = s => { const n = [0, 0, 0]; let i = 0, k = s > 0 ? 0 : 1; for (;; k++) { const on = p.at(x + dx * s * k, y + dy * s * k), px = x + dx * s * k, py = y + dy * s * k; if (px < 0 || py < 0 || px >= p.w || py >= p.h) return n; if (!!on !== (i !== 1)) { i++; if (i > 2) return n; } if (++n[i] > most * 4) return n; } }, a = run(1), b = run(-1), runs = [b[2], b[1], a[0] + b[0], a[1], a[2]], all = runs.reduce((s, r) => s + r, 0); return { ok: near(runs, all / 7, .6), unit: all / 7, off: (a[0] - b[0]) / 2 }; };
  const gap = Math.max(1, Math.floor(p.h / 400));
  for (let y = 0; y < p.h; y += gap) { let runs = [0, 0, 0, 0, 0], on = 0; for (let x = 0; x <= p.w; x++) { const v = x < p.w ? p.at(x, y) : 2; if (v === on) { runs[4]++; continue; }
    if (on === 1) { const all = runs.reduce((s, r) => s + r, 0); if (all >= 7 && runs[0] && near(runs, all / 7, .55)) { let cx = x - runs[4] - runs[3] - runs[2] / 2, cy = y; const v1 = cross(cx, cy, 0, 1, all / 7); if (v1.ok) { cy += v1.off; const h1 = cross(cx, cy, 1, 0, all / 7); if (h1.ok) { cx += h1.off; const unit = (v1.unit + h1.unit) / 2, same = found.find(f => Math.hypot(f.x - cx, f.y - cy) < unit * 3); if (same) { same.x = (same.x * same.n + cx) / (same.n + 1); same.y = (same.y * same.n + cy) / (same.n + 1); same.unit = (same.unit * same.n + unit) / ++same.n; } else found.push({ x: cx, y: cy, unit, n: 1 }); } } } }
    runs = [...runs.slice(1), 1]; on = v; } }
  return found.sort((a, b) => b.n - a.n).slice(0, 9);
}
// Three of them that stand as in a code: the sides as long as each other, the angle right. The best ones first.
function threes(l) {
  const out = []; for (let i = 0; i < l.length; i++) for (let j = 0; j < l.length; j++) for (let k = j + 1; k < l.length; k++) { if (i === j || i === k) continue; const [a, b, c] = [l[i], l[j], l[k]], u = [b.x - a.x, b.y - a.y], v = [c.x - a.x, c.y - a.y], m = Math.hypot(...u), n = Math.hypot(...v), units = [a.unit, b.unit, c.unit], big = Math.max(...units), low = Math.min(...units); if (big > low * 1.7 || Math.min(m, n) < low * 10) continue; const bent = Math.abs(u[0] * v[0] + u[1] * v[1]) / m / n, uneven = Math.abs(m - n) / Math.max(m, n); if (bent > .45 || uneven > .45) continue; const turn = u[0] * v[1] - u[1] * v[0] > 0; out.push({ score: bent + uneven + (big / low - 1) * .3 - Math.min(a.n, b.n, c.n) * .004, tl: a, tr: turn ? b : c, bl: turn ? c : b }); }
  return out.sort((x, y) => x.score - y.score).slice(0, 6);
}
// Where a point of the code is in the picture, from four that are known (a view in perspective).
function view(from, to) {
  const rows = []; from.forEach(([x, y], i) => { const [u, v] = to[i]; rows.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); });
  for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(rows[r][c]) > Math.abs(rows[p][c])) p = r; [rows[c], rows[p]] = [rows[p], rows[c]]; const d = rows[c][c]; if (Math.abs(d) < 1e-9) return null; for (let k = c; k < 9; k++) rows[c][k] /= d; for (let r = 0; r < 8; r++) if (r !== c) { const f = rows[r][c]; if (f) for (let k = c; k < 9; k++) rows[r][k] -= f * rows[c][k]; } }
  const [a, b, c, d, e, f, g, h] = rows.map(r => r[8]); return (x, y) => { const z = g * x + h * y + 1; return [(a * x + b * y + c) / z, (d * x + e * y + f) / z]; };
}
function sample(p, { tl, tr, bl }, size) {
  const v = (size - 17) / 4, s = size - 7, ux = [(tr.x - tl.x) / s, (tr.y - tl.y) / s], uy = [(bl.x - tl.x) / s, (bl.y - tl.y) / s], flat = (x, y) => [tl.x + ux[0] * (x - 3.5) + uy[0] * (y - 3.5), tl.y + ux[1] * (x - 3.5) + uy[1] * (y - 3.5)], points = [[3.5, 3.5], [size - 3.5, 3.5], [3.5, size - 3.5]], places = [[tl.x, tl.y], [tr.x, tr.y], [bl.x, bl.y]]; let four = [flat(size - 3.5, size - 3.5)];
  // The small square near the fourth corner says how far the picture is tilted. It's looked for around where it would be in a flat one.
  if (v > 1) { const m = alignment(v).at(-1) + .5, reach = Math.min(12, 4 + size * .1), hits = []; for (let dy = -reach; dy <= reach; dy += .5) for (let dx = -reach; dx <= reach; dx += .5) { let n = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) n += !!p.at(...flat(m + dx + i, m + dy + j)) === (Math.max(Math.abs(i), Math.abs(j)) !== 1); if (n >= 21) hits.push([n - Math.hypot(dx, dy) * .12, dx, dy]); }
    hits.sort((a, b) => b[0] - a[0]); const spots = []; for (const [n, dx, dy] of hits) { const c = spots.find(q => Math.hypot(q.x - dx, q.y - dy) < 1.6); if (c) { if (n > c.n - .8) { c.sx += dx; c.sy += dy; c.k++; } } else if (spots.length < 4) spots.push({ n, x: dx, y: dy, sx: dx, sy: dy, k: 1 }); }
    points.push([m, m]); four = [...spots.map(q => flat(m + q.sx / q.k, m + q.sy / q.k)), flat(m, m)]; } else points.push([size - 3.5, size - 3.5]);
  for (const f of four) { const to = view(points, [...places, f]); if (!to) continue; const text = textOf(size, (x, y) => p.at(...to(x + .5, y + .5))); if (text) return text; }
  return null;
}
export function read(picture) {
  for (const part of [7, 14]) { const p = shades(picture, part); for (const t of threes(corners(p))) {
    const unit = (t.tl.unit + t.tr.unit + t.bl.unit) / 3, far = (Math.hypot(t.tr.x - t.tl.x, t.tr.y - t.tl.y) + Math.hypot(t.bl.x - t.tl.x, t.bl.y - t.tl.y)) / 2, lean = Math.max(...['tr', 'bl'].map(k => { const dx = Math.abs(t[k].x - t.tl.x), dy = Math.abs(t[k].y - t.tl.y); return Math.hypot(dx, dy) / Math.max(dx, dy); })), v = Math.round((far / unit * lean + 7 - 17) / 4); // a turned square measures longer along the picture's lines
    for (const d of [0, -1, 1, -2, 2, -3, 3]) { const n = v + d; if (n < 1 || n > 40) continue; const text = sample(p, t, n * 4 + 17); if (text) return text; }
  } }
  return null;
}
