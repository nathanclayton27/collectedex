// Lays a known card's picture exactly over the one in the camera picture and says how well they agree (1 = the same).
import { homography, at, rect, mul, straighten } from './geom.js';
export const grey = s => { const n = s.w * s.h, o = new Float32Array(n), d = s.data; for (let i = 0, j = 0; i < n; i++, j += 3) o[i] = .299 * d[j] + .587 * d[j + 1] + .114 * d[j + 2]; return o; };
// Each pixel against its surroundings (k = half the window), so light, foil and shadow count little
export function local(g, w, h, k, floor = 9) {
  const W = w + 1, A = new Float64Array(W * (h + 1)), B = new Float64Array(W * (h + 1)), o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { let a = 0, b = 0; for (let x = 0; x < w; x++) { const v = g[y * w + x]; a += v; b += v * v; const i = (y + 1) * W + x + 1; A[i] = A[i - W] + a; B[i] = B[i - W] + b; } }
  for (let y = 0; y < h; y++) { const y0 = Math.max(0, y - k), y1 = Math.min(h, y + k + 1); for (let x = 0; x < w; x++) { const x0 = Math.max(0, x - k), x1 = Math.min(w, x + k + 1), n = (x1 - x0) * (y1 - y0), a = y1 * W + x1, b = y0 * W + x1, c = y1 * W + x0, d = y0 * W + x0, m = (A[a] - A[b] - A[c] + A[d]) / n, v = (B[a] - B[b] - B[c] + B[d]) / n - m * m; o[y * w + x] = Math.max(-2.5, Math.min(2.5, (g[y * w + x] - m) / (Math.sqrt(Math.max(0, v)) + floor))); } } return o;
}
// What has to be known about a card's picture, once: t = { data, w, h }
export function template(t, k = Math.round(t.w / 10)) {
  const { w, h } = t, n = w * h, T = local(grey(t), w, h, k), J = new Float32Array(n * 8);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, gx = (T[i + 1] - T[i - 1]) / 2 * w, gy = (T[i + w] - T[i - w]) / 2 * h, u = (x + .5) / w - .5, v = (y + .5) / h - .5, q = -(gx * u + gy * v), j = i * 8; J[j] = gx * u; J[j + 1] = gx * v; J[j + 2] = gx; J[j + 3] = gy * u; J[j + 4] = gy * v; J[j + 5] = gy; J[j + 6] = q * u; J[j + 7] = q * v; }
  return { T, J, w, h, k };
}
function solve(A, b) { const n = 8; for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r * n + c]) > Math.abs(A[p * n + c])) p = r; if (Math.abs(A[p * n + c]) < 1e-9) return null; if (p !== c) { for (let j = 0; j < n; j++) { const t = A[c * n + j]; A[c * n + j] = A[p * n + j]; A[p * n + j] = t; } const t = b[c]; b[c] = b[p]; b[p] = t; } for (let r = c + 1; r < n; r++) { const f = A[r * n + c] / A[c * n + c]; if (f) { for (let j = c; j < n; j++) A[r * n + j] -= f * A[c * n + j]; b[r] -= f * b[c]; } } } for (let r = n - 1; r >= 0; r--) { for (let j = r + 1; j < n; j++) b[r] -= A[r * n + j] * b[j]; b[r] /= A[r * n + r]; } return b; }
// How well picture I and template T agree, as they lie. Weighted by where both have something to see.
export function agree(I, T) { let a = 0, b = 0, c = 0; for (let i = 0; i < I.length; i++) { a += I[i] * T[i]; b += I[i] * I[i]; c += T[i] * T[i]; } return a / Math.sqrt(b * c + 1e-9); }
// The same for the drawing alone: the frame and the text fields look alike on many cards
export function drawing(I, T, w, h) { let a = 0, b = 0, c = 0; const x0 = Math.round(w * .12), x1 = Math.round(w * .88), y0 = Math.round(h * .13), y1 = Math.round(h * .47); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * w + x; a += I[i] * T[i]; b += I[i] * I[i]; c += T[i] * T[i]; } return a / Math.sqrt(b * c + 1e-9); }
// s: the camera picture, q: the corners found so far. → { q, score }
export function align(s, q, t, steps = 12) {
  const { T, J, w, h, k } = t, n = w * h, unit = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]; let M = homography(unit, q), best = { q, score: -1 }; const buf = new Uint8ClampedArray(n * 3);
  for (let it = 0; it <= steps; it++) {
    if (!M) break; const c = unit.map(p => at(M, p[0], p[1])); const I = local(grey(straighten(s, c, w, h, buf)), w, h, k), score = agree(I, T); if (score > best.score) best = { q: c, score, art: drawing(I, T, w, h) }; else if (it > 3 && score < best.score - .05) break; if (it === steps) break;
    const A = new Float64Array(64), b = new Float64Array(8); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, e = I[i] - T[i], f = 1 / (1 + e * e * 1.5), j = i * 8, r = e * f; for (let u = 0; u < 8; u++) { const g = J[j + u]; b[u] += g * r; const gf = g * f; for (let v = u; v < 8; v++) A[u * 8 + v] += gf * J[j + v]; } }
    for (let u = 0; u < 8; u++) { A[u * 8 + u] *= 1.001; A[u * 8 + u] += 1e-3; for (let v = 0; v < u; v++) A[u * 8 + v] = A[v * 8 + u]; } const p = solve(A, b); if (!p) break;
    const D = [1 + p[0], p[1], p[2], p[3], 1 + p[4], p[5], p[6], p[7], 1], inv = inverse(D); if (!inv) break; M = mul(M, inv); const move = Math.max(...[...p].map(Math.abs)); if (move > .5) break; if (move < 4e-4) { const c2 = unit.map(p => at(M, p[0], p[1])), I2 = local(grey(straighten(s, c2, w, h, buf)), w, h, k), z = agree(I2, T); if (z > best.score) best = { q: c2, score: z, art: drawing(I2, T, w, h) }; break; }
  } return best;
}
function inverse(m) { const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C; if (Math.abs(D) < 1e-9) return null; return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map(v => v / D); }
// Same drawing on several cards: only the places where their pictures differ count (sign of the set, number, frame, stamp).
// One card's picture laid over another's, once for each pair: B's local values in A's place, or null if they don't fit
export const flat = (P, w, h) => P.lo ??= local(grey(straighten(P, rect(P.w, P.h), w, h)), w, h, Math.round(w / 40), 12);
export function over(A, B, w, h) { const m = A.on ??= new Map(); if (m.has(B)) return m.get(B); const t = B.tm ??= template(straighten(B, rect(B.w, B.h), 150, 210)), z = align(A, rect(A.w, A.h), t, 14); let v = null; if (z.score > .35) v = local(grey(straighten(B, seen(z.q, A, B), w, h)), w, h, Math.round(w / 40), 12); m.set(B, v); return v; }
const seen = (q, A, B) => { const m = homography(q, rect(B.w, B.h)); return rect(A.w, A.h).map(p => at(m, p[0], p[1])); };
// a, b: two pictures' local values in the same place, I: the photo's. How much the photo looks like each, only around what differs, field by field:
// where it looks like neither (foil, glare) it says nothing. → d: 1 = all a, -1 = all b, against: the strongest field for the loser
const COLS = 5, ROWS = 14;
export function tell(a, b, I, w, h) {
  const n = w * h, e = new Float32Array(n); for (let i = 0; i < n; i++) { const d = a[i] - b[i]; e[i] = d * d; } const k = Math.round(w / 75), f = blurred(e, w, h, k), on = new Float32Array(n), rx = Math.round(w * .025), ry = Math.round(h * .02); let size = 0;
  // Only where a whole little field differs, not single pixels along an edge, and not the outermost rim: outlines are never found that exactly
  for (let y = ry; y < h - ry; y++) for (let x = rx; x < w - rx; x++) if (f[y * w + x] > .55) { on[y * w + x] = 1; size++; } if (size < n * .0003) return { d: 0, against: 0, whole: 0, size: 0 };
  const z = blurred(on, w, h, k), fw = w / COLS, fh = h / ROWS; let whole = 0; { let aa = 0, bb = 0, ii = 0, ai = 0, bi = 0; for (let i = 0; i < n; i++) if (z[i] > 0) { const p = a[i], s = b[i], t = I[i]; aa += p * p; bb += s * s; ii += t * t; ai += p * t; bi += s * t; } whole = ai / Math.sqrt(aa * ii + 1e-6) - bi / Math.sqrt(bb * ii + 1e-6); }
  let sum = 0, all = 0, up = 0, down = 0;
  // fields half over one another, so nothing is cut in two and missed
  for (let r = 0; r < ROWS * 2 - 1; r++) for (let q = 0; q < COLS * 2 - 1; q++) { const x0 = Math.round(q * fw / 2), x1 = Math.min(w, Math.round((q / 2 + 1) * fw)), y0 = Math.round(r * fh / 2), y1 = Math.min(h, Math.round((r / 2 + 1) * fh)); let c = 0, ma = 0, mb = 0, mi = 0;
    for (let y = y0; y < y1; y++) for (let x = x0, i = y * w + x; x < x1; x++, i++) if (z[i] > 0) { c++; ma += a[i]; mb += b[i]; mi += I[i]; } if (c < n * .0006) continue; ma /= c; mb /= c; mi /= c; let aa = 0, bb = 0, ii = 0, ai = 0, bi = 0;
    for (let y = y0; y < y1; y++) for (let x = x0, i = y * w + x; x < x1; x++, i++) if (z[i] > 0) { const p = a[i] - ma, s = b[i] - mb, t = I[i] - mi; aa += p * p; bb += s * s; ii += t * t; ai += p * t; bi += s * t; }
    const A = ai / Math.sqrt(aa * ii + c * .01), B = bi / Math.sqrt(bb * ii + c * .01), best = Math.max(A, B); if (best < .4) continue; const v = (A - B) * Math.min(1, (best - .4) / .2), g = Math.sqrt(c / n); sum += v * g; all += g; up = Math.max(up, v); down = Math.max(down, -v); }
  const d = all ? sum / all : 0; return { d, against: d > 0 ? down : up, whole, size: size / n };
}
// Colours of 10 × 14 fields (more red than green, more blue than green, against the brightness): tells Fire Energy from Lightning Energy, which are drawn alike
export function tint(P, q) { const w = 40, h = 56, d = straighten(P, q, w, h).data, o = new Float32Array(280), z = 1 / 16; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const j = (y * w + x) * 3, i = ((y >> 2) * 10 + (x >> 2)) * 2, l = 1 / (d[j] + d[j + 1] + d[j + 2] + 60); o[i] += (d[j] - d[j + 1]) * l * z; o[i + 1] += (d[j + 2] - d[j + 1]) * l * z; } return o; }
// → { size: share of the fields where a and b have another colour, d: 1 = the photo is all a, -1 = all b }
export function shade(a, b, I) { let n = 0, s = 0, t = 0; for (let i = 0; i < 280; i += 2) { const x = a[i] - b[i], y = a[i + 1] - b[i + 1], l = x * x + y * y; if (l < .03) continue; n++; s += (I[i] - (a[i] + b[i]) / 2) * x + (I[i + 1] - (a[i + 1] + b[i + 1]) / 2) * y; t += l / 2; } return { size: n / 140, d: n ? Math.max(-1, Math.min(1, s / t)) : 0 }; }
function blurred(v, w, h, k) { const W = w + 1, S = new Float64Array(W * (h + 1)), o = new Float32Array(w * h); for (let y = 0; y < h; y++) { let a = 0; for (let x = 0; x < w; x++) { a += v[y * w + x]; S[(y + 1) * W + x + 1] = S[y * W + x + 1] + a; } } for (let y = 0; y < h; y++) { const y0 = Math.max(0, y - k), y1 = Math.min(h, y + k + 1); for (let x = 0; x < w; x++) { const x0 = Math.max(0, x - k), x1 = Math.min(w, x + k + 1); o[y * w + x] = (S[y1 * W + x1] - S[y0 * W + x1] - S[y1 * W + x0] + S[y0 * W + x0]) / ((x1 - x0) * (y1 - y0)); } } return o; }
export { blurred };
