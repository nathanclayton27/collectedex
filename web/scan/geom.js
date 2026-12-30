// Pictures as { data, w, h } with 3 bytes a pixel. Points in pixels.
// The matrix that takes the corners p (four [x,y]) to q
export function homography(p, q) {
  const A = []; for (let i = 0; i < 4; i++) { const [x, y] = p[i], [u, v] = q[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); }
  for (let c = 0; c < 8; c++) { let b = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[b][c])) b = r; [A[c], A[b]] = [A[b], A[c]]; const d = A[c][c]; if (Math.abs(d) < 1e-12) return null; for (let j = c; j < 9; j++) A[c][j] /= d; for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r][c]; if (f) for (let j = c; j < 9; j++) A[r][j] -= f * A[c][j]; } }
  return [...A.map(r => r[8]), 1];
}
export const at = (m, x, y) => { const w = m[6] * x + m[7] * y + m[8]; return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w]; };
export const rect = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]];
export const mul = (a, b) => { const o = new Array(9).fill(0); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) o[r * 3 + c] += a[r * 3 + k] * b[k * 3 + c]; return o; };
// Half the size, each pixel the mean of four
export function half(s) { const w = s.w >> 1, h = s.h >> 1, d = new Uint8ClampedArray(w * h * 3), a = s.data, W = s.w * 3; for (let y = 0, o = 0; y < h; y++) { let i = y * 2 * W; for (let x = 0; x < w; x++, i += 6) for (let c = 0; c < 3; c++, o++) d[o] = (a[i + c] + a[i + c + 3] + a[i + c + W] + a[i + c + W + 3] + 2) >> 2; } return { data: d, w, h }; }
// What lies inside the four corners q of s, straightened to w × h. Made smaller first where that's needed, so nothing flickers.
export function straighten(s, q, w, h, out) {
  const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); let k = Math.min((len(q[0], q[1]) + len(q[3], q[2])) / 2 / w, (len(q[0], q[3]) + len(q[1], q[2])) / 2 / h), z = 1;
  let p = s.pyramid ??= [s], n = 0; while (k > 1.6 && p[n].w > 40) { p[n + 1] ??= half(p[n]); n++; k /= 2; z /= 2; } const t = p[n];
  const m = homography(rect(w, h), q.map(([x, y]) => [x * z, y * z])); const d = out ?? new Uint8ClampedArray(w * h * 3); if (!m) return { data: d, w, h };
  const a = t.data, W = t.w, H = t.h;
  for (let y = 0, o = 0; y < h; y++) { const Y = y + .5; let X = m[0] * .5 + m[1] * Y + m[2], V = m[3] * .5 + m[4] * Y + m[5], Q = m[6] * .5 + m[7] * Y + m[8]; for (let x = 0; x < w; x++, X += m[0], V += m[3], Q += m[6], o += 3) {
    let u = X / Q - .5, v = V / Q - .5; if (u < 0) u = 0; else if (u > W - 1.001) u = W - 1.001; if (v < 0) v = 0; else if (v > H - 1.001) v = H - 1.001; const i = u | 0, j = v | 0, f = u - i, g = v - j, b = (j * W + i) * 3, e = b + W * 3, A = (1 - f) * (1 - g), B = f * (1 - g), C = (1 - f) * g, D = f * g;
    d[o] = a[b] * A + a[b + 3] * B + a[e] * C + a[e + 3] * D; d[o + 1] = a[b + 1] * A + a[b + 4] * B + a[e + 1] * C + a[e + 4] * D; d[o + 2] = a[b + 2] * A + a[b + 5] * B + a[e + 2] * C + a[e + 5] * D; } }
  return { data: d, w, h };
}
