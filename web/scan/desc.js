// What the network is given, and the plain fingerprint without a network. Both take a straightened card of 160 × 224.
export const W = 160, H = 224, MEAN = [.485, .456, .406], STD = [.229, .224, .225];
export function input(s, out, at = 0) { const n = s.w * s.h, d = s.data; for (let c = 0; c < 3; c++) { const k = 1 / 255 / STD[c], b = MEAN[c] / STD[c]; for (let i = 0, j = c, o = at + c * n; i < n; i++, j += 3, o++) out[o] = d[j] * k - b; } return out; }
// b2: 96 × 14 × 10, b3: 128 × 7 × 5 → 3360 + 4480 numbers, each half with length 1
export const DIM = 7840;
export function join(b2, b3, out, o = 0, i2 = 0, i3 = 0) {
  let s = 0; for (let c = 0, k = o; c < 96; c++) for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++, k++) { const i = i2 + c * 140 + y * 20 + x * 2, v = (b2[i] + b2[i + 1] + b2[i + 10] + b2[i + 11]) / 4; out[k] = v; s += v * v; } s = 1 / Math.sqrt(s); for (let k = o; k < o + 3360; k++) out[k] *= s;
  s = 0; for (let i = 0; i < 4480; i++) { const v = b3[i3 + i]; out[o + 3360 + i] = v; s += v * v; } s = 1 / Math.sqrt(s); for (let k = o + 3360; k < o + 7840; k++) out[k] *= s; return out;
}
// Without a network: brightness on 20 × 28 fields (each against its surroundings), colour on 10 × 14, direction of edges on 10 × 14 × 4: 560 + 280 + 560 = 1400 numbers
export const PLAIN = 1400;
export function plain(s, out, o = 0) {
  const { data: d } = s, n = 560, L = new Float32Array(n), A = new Float32Array(140), B = new Float32Array(140), G = new Float32Array(560), Y = new Float32Array(W * H);
  for (let i = 0, j = 0; i < W * H; i++, j += 3) Y[i] = .299 * d[j] + .587 * d[j + 1] + .114 * d[j + 2];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, j = i * 3, b = (y >> 4) * 10 + (x >> 4), l = Y[i] + 20; L[(y >> 3) * 20 + (x >> 3)] += Y[i]; A[b] += (d[j] - Y[i]) / l; B[b] += (d[j + 2] - Y[i]) / l;
    if (x && y && x < W - 1 && y < H - 1) { const gx = Y[i + 1] - Y[i - 1], gy = Y[i + W] - Y[i - W], m = Math.sqrt(Math.hypot(gx, gy)); let t = Math.atan2(gy, gx) / Math.PI * 4; if (t < 0) t += 4; const k = t | 0, f = t - k; G[b * 4 + k % 4] += m * (1 - f); G[b * 4 + (k + 1) % 4] += m * f; } }
  const part = (a, k) => { let m = 0; for (const v of a) m += v; m /= a.length; let q = 0; for (let i = 0; i < a.length; i++) { a[i] -= m; q += a[i] * a[i]; } q = 1 / Math.sqrt(q + 1e-9); for (let i = 0; i < a.length; i++) out[k + i] = a[i] * q; };
  // brightness against the mean of 5 × 5 fields around
  const Q = new Float32Array(n); for (let y = 0; y < 28; y++) for (let x = 0; x < 20; x++) { let m = 0, v = 0, c = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = x + i, Z = y + j; if (X < 0 || Z < 0 || X > 19 || Z > 27) continue; const t = L[Z * 20 + X]; m += t; v += t * t; c++; } m /= c; Q[y * 20 + x] = (L[y * 20 + x] - m) / (Math.sqrt(Math.max(0, v / c - m * m)) + 200); }
  part(Q, o); part(A, o + 560); part(B, o + 700); for (let b = 0; b < 140; b++) { let q = 0; for (let k = 0; k < 4; k++) q += G[b * 4 + k] ** 2; q = 1 / (Math.sqrt(q) + 150); for (let k = 0; k < 4; k++) G[b * 4 + k] *= q; } part(G, o + 840); return out;
}
// For the outline without a network: direction and strength of edges on 20 × 28 fields × 6 directions, brightness and colour on the same fields: 3360 + 560 + 280
export const EDGES = 4200;
export function edges(s, out, o = 0) {
  const { data: d } = s, G = new Float32Array(3360), L = new Float32Array(560), A = new Float32Array(140), B = new Float32Array(140), Y = new Float32Array(W * H);
  for (let i = 0, j = 0; i < W * H; i++, j += 3) Y[i] = .299 * d[j] + .587 * d[j + 1] + .114 * d[j + 2];
  let mean = 0; for (const v of Y) mean += v; mean /= Y.length; let sd = 0; for (const v of Y) sd += (v - mean) ** 2; sd = Math.sqrt(sd / Y.length) + 8;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x, j = i * 3, c = (y >> 3) * 20 + (x >> 3), b = (y >> 4) * 10 + (x >> 4), l = Y[i] + 20; L[c] += (Y[i] - mean) / sd / 64; A[b] += (d[j] - Y[i]) / l / 256; B[b] += (d[j + 2] - Y[i]) / l / 256;
    // the strongest of the three colours, so a yellow edge on white counts as well
    let gx = d[j + 3] - d[j - 3], gy = d[j + W * 3] - d[j - W * 3], m = gx * gx + gy * gy; for (let k = 1; k < 3; k++) { const p = d[j + 3 + k] - d[j - 3 + k], q = d[j + W * 3 + k] - d[j - W * 3 + k], z = p * p + q * q; if (z > m) { m = z; gx = p; gy = q; } } m = Math.sqrt(Math.sqrt(m));
    let t = Math.atan2(gy, gx) / Math.PI * 6; if (t < 0) t += 6; const k = t | 0, f = t - k; G[c * 6 + k % 6] += m * (1 - f); G[c * 6 + (k + 1) % 6] += m * f; }
  for (let c = 0; c < 560; c++) { const cy = c / 20 | 0, cx = c % 20; let q = 0; for (let y = Math.max(0, cy - 1); y <= Math.min(27, cy + 1); y++) for (let x = Math.max(0, cx - 1); x <= Math.min(19, cx + 1); x++) { const e = (y * 20 + x) * 6; for (let k = 0; k < 6; k++) q += G[e + k] ** 2; } q = 1 / (Math.sqrt(q) + 60); for (let k = 0; k < 6; k++) out[o + c * 6 + k] = G[c * 6 + k] * q; }
  for (let i = 0; i < 560; i++) out[o + 3360 + i] = L[i] * .25; for (let i = 0; i < 140; i++) { out[o + 3920 + i] = A[i] * .5; out[o + 4060 + i] = B[i] * .5; } return out;
}
