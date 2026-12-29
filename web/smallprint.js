// The small print of a reverse holo since Scarlet & Violet, made from the plain card's scan: the box with the set's letters is black on white instead of white on black, and the artist's name, the number and the rarity's sign are black with a white line around them, on dark cards too.
// Seen on photos of real cards of 15 sets, Pokémon, Trainers and Energy, every pattern. The places are the same on every card (parts of its width and height).
const BOX = [.0939, .9380, .1553, .9634], ROWS = [[.058, .9135, .392, .9365], [.1585, .944, .309, .9685]], LINE = .0034, step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// The part of the picture it works on: left, top, width, height
export const stripOf = (w, h) => { const l = Math.floor(.05 * w), t = Math.floor(.905 * h); return [l, t, Math.ceil(.40 * w) - l, Math.ceil(.975 * h) - t]; };
// p: that part's pixels (r, g, b, a …), changed where they are. mon: a Pokémon; on Trainers the rule's box begins sooner. Whether it was a plain card's print at all.
export function reversePrint(p, w, h, mon = true) {
  const [l, t, W, H] = stripOf(w, h), lum = new Float32Array(W * H); for (let i = 0; i < lum.length; i++) lum[i] = p[i * 4] * .3 + p[i * 4 + 1] * .59 + p[i * 4 + 2] * .11;
  const [x0, y0, x1, y1] = [BOX[0] * w - l, BOX[1] * h - t, BOX[2] * w - l, BOX[3] * h - t], mid = [(x0 + x1) / 2, (y0 + y1) / 2], half = [(x1 - x0) / 2, (y1 - y0) / 2], R = .0075 * w;
  let dark = 0, light = 0, n = 0; for (let y = Math.ceil(y0 + .1 * half[1]); y < y1 - .1 * half[1]; y++) for (let x = Math.ceil(x0 + .1 * half[0]); x < x1 - .1 * half[0]; x++) { const v = lum[y * W + x]; n++; if (v < 80) dark++; else if (v > 185) light++; }
  if (dark < light + .02 * n || dark < (w < 400 ? .15 : .22) * n || light < .015 * n) return false; // a box that’s white already, or none at all. On a small picture its black is gray
  const put = (i, a, v) => { for (let c = 0; c < 3; c++) p[i * 4 + c] += (v - p[i * 4 + c]) * a; };
  for (const [a, b, c, d] of ROWS) {
    const X = Math.round(a * w - l), Y = Math.round(b * h - t), X2 = Math.round((mon ? c : Math.min(c, .309)) * w - l), Y2 = Math.round(d * h - t), all = []; for (let y = Y; y < Y2; y++) for (let x = X; x < X2; x++) all.push(lum[y * W + x]);
    const ground = [...all].sort((q, r) => q - r)[all.length >> 1], up = all.filter(v => v > Math.max(ground + 70, 165)).length, white = ground < 105 && up > .02 * all.length;
    const ink = v => white ? step(ground + (235 - ground) * .35, ground + (235 - ground) * .8, v) : 1 - step(30 + (ground - 30) * .3, 30 + (ground - 30) * .72, v), on = new Float32Array(W * H); for (let y = Y; y < Y2; y++) for (let x = X; x < X2; x++) on[y * W + x] = ink(lum[y * W + x]);
    const r = Math.max(1, LINE * w), k = Math.ceil(r), round = new Float32Array(W * H); for (let y = Math.max(0, Y - k); y < Math.min(H, Y2 + k); y++) for (let x = Math.max(0, X - k); x < Math.min(W, X2 + k); x++) { let m = 0; for (let v = -k; v <= k; v++) for (let u = -k; u <= k; u++) { const q = x + u, s = y + v; if (q < 0 || s < 0 || q >= W || s >= H) continue; const o = on[s * W + q]; if (o > m) m = Math.max(m, o * Math.min(1, Math.max(0, r + .5 - Math.hypot(u, v)))); } round[y * W + x] = m; }
    for (let i = 0; i < on.length; i++) if (round[i]) { put(i, round[i], 246); put(i, on[i], 24); if (round[i] > .5) p[i * 4 + 3] = 250; }
  }
  const rim = Math.ceil(.0024 * w); for (let y = Math.floor(y0) - rim; y <= y1 + rim; y++) for (let x = Math.floor(x0) - rim; x <= x1 + rim; x++) {
    const dx = Math.max(0, Math.abs(x + .5 - mid[0]) - half[0] + R), dy = Math.max(0, Math.abs(y + .5 - mid[1]) - half[1] + R), d = R - Math.hypot(dx, dy) + .5, a = Math.min(1, Math.max(0, d)), out = Math.min(1, Math.max(0, d + .0024 * w)), i = y * W + x; if (!out) continue;
    put(i, out, 246); put(i, a, 248 - 226 * step(45, 215, lum[i])); if (out > .5) p[i * 4 + 3] = 250;
  }
  return true;
}
