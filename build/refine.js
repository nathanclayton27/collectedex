// Makes a rough outline exact. For new cards after the small model has looked at them (outlines.js); all the ones in site/masks.json went through it too, and those that were wrong were drawn by hand first.
// An outline drawn exactly: from a rough one (or a shape drawn by hand) to one that follows the picture's own lines.
// c: the picture's colors, W × H × 3, 0 to 255. seed: 0 and 1, the rough outline. band: how far it may be off, in points. trust: how much the rough one counts against the colors.
// Close to the old line every point is compared with the colors around it that are surely inside and surely outside, then the cheapest line is cut that runs where neighbors differ most (a minimum cut).
export function refine(c, seed, W, H, { band = 3, trust = 1, reach = band * 2 + 5, smooth = 2.2, sigma = 16 } = {}) {
  const N = W * H, far = on => { const d = new Float32Array(N).fill(1e6); for (let i = 0; i < N; i++) if (seed[i] === on) d[i] = 0; const s = Math.SQRT2; // how far to the nearest point of that kind, two passes
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; let v = d[i]; if (x) v = Math.min(v, d[i - 1] + 1); if (y) { v = Math.min(v, d[i - W] + 1); if (x) v = Math.min(v, d[i - W - 1] + s); if (x < W - 1) v = Math.min(v, d[i - W + 1] + s); } d[i] = v; }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; let v = d[i]; if (x < W - 1) v = Math.min(v, d[i + 1] + 1); if (y < H - 1) { v = Math.min(v, d[i + W] + 1); if (x < W - 1) v = Math.min(v, d[i + W + 1] + s); if (x) v = Math.min(v, d[i + W - 1] + s); } d[i] = v; } return d; };
  const toIn = far(1), toOut = far(0), sd = new Float32Array(N); for (let i = 0; i < N; i++) sd[i] = seed[i] ? toOut[i] - .5 : .5 - toIn[i];
  const open = new Int32Array(N).fill(-1), list = []; for (let i = 0; i < N; i++) if (Math.abs(sd[i]) <= band) { open[i] = list.length; list.push(i); } const n = list.length, out = Uint8Array.from(seed); if (!n) return out;
  const own = new Float32Array(n), two = 2 * sigma * sigma, R = Math.ceil(reach);
  for (let k = 0; k < n; k++) {
    const i = list[k], x = i % W, y = (i - x) / W, a = c[i * 3], b = c[i * 3 + 1], e = c[i * 3 + 2]; let f = 0, fw = 0, g = 0, gw = 0;
    for (let v = Math.max(0, y - R); v <= Math.min(H - 1, y + R); v++) for (let u = Math.max(0, x - R); u <= Math.min(W - 1, x + R); u++) { const j = v * W + u, s = sd[j], t = Math.abs(s); if (t < band * .5) continue; const w = Math.min(1, t / band) * Math.exp(-((u - x) ** 2 + (v - y) ** 2) / (reach * reach)), d = (c[j * 3] - a) ** 2 + (c[j * 3 + 1] - b) ** 2 + (c[j * 3 + 2] - e) ** 2, q = w * Math.exp(-d / two); if (s > 0) { f += q; fw += w; } else { g += q; gw += w; } }
    const F = fw > .05 ? f / fw : 0, G = gw > .05 ? g / gw : 0; own[k] = (F + G > 1e-4 ? Math.max(-3, Math.min(3, Math.log((F + .004) / (G + .004)))) : 0) + trust * sd[i] / band * 1.5;
  }
  // The cut. Every open point is a place, with a pipe from the inside or to the outside and pipes to its eight neighbors.
  const to = [], cap = [], head = new Int32Array(n + 2).fill(-1), next = [], S = n, Z = n + 1, pipe = (u, v, a, b) => { to.push(v); cap.push(a); next.push(head[u]); head[u] = to.length - 1; to.push(u); cap.push(b); next.push(head[v]); head[v] = to.length - 1; };
  let mean = 0, m = 0; for (const i of list) for (const s of [1, W]) if (i + s < N) { mean += (c[i * 3] - c[(i + s) * 3]) ** 2 + (c[i * 3 + 1] - c[(i + s) * 3 + 1]) ** 2 + (c[i * 3 + 2] - c[(i + s) * 3 + 2]) ** 2; m++; } mean = mean / m + 1;
  const near = (i, j, q) => smooth * q * (.12 + .88 * Math.exp(-((c[i * 3] - c[j * 3]) ** 2 + (c[i * 3 + 1] - c[j * 3 + 1]) ** 2 + (c[i * 3 + 2] - c[j * 3 + 2]) ** 2) / (mean * 1.6)));
  for (let k = 0; k < n; k++) { const i = list[k], x = i % W, y = (i - x) / W; let u = own[k];
    for (const [a, b] of [[1, 0], [0, 1], [1, 1], [-1, 1], [-1, 0], [0, -1], [-1, -1], [1, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X, w = near(i, j, a && b ? .7071 : 1); if (open[j] < 0) u += seed[j] ? w : -w; else if (b > 0 || (b === 0 && a > 0)) pipe(k, open[j], w, w); }
    if (u > 0) pipe(S, k, u, 0); else if (u < 0) pipe(k, Z, -u, 0); }
  const level = new Int32Array(n + 2), at = new Int32Array(n + 2), q = new Int32Array(n + 2), E = 1e-5;
  const wave = () => { level.fill(-1); level[S] = 0; let a = 0, b = 0; q[b++] = S; while (a < b) { const u = q[a++]; for (let e = head[u]; e >= 0; e = next[e]) if (cap[e] > E && level[to[e]] < 0) { level[to[e]] = level[u] + 1; q[b++] = to[e]; } } return level[Z] >= 0; };
  const path = []; while (wave()) { at.set(head); let u = S; path.length = 0; for (;;) { if (u === Z) { let f = 1e9; for (const e of path) f = Math.min(f, cap[e]); let cut = path.length; for (let k = path.length - 1; k >= 0; k--) { const e = path[k]; cap[e] -= f; cap[e ^ 1] += f; if (cap[e] <= E) cut = k; } u = cut ? to[path[cut - 1]] : S; path.length = cut; continue; }
      let e = at[u]; while (e >= 0 && !(cap[e] > E && level[to[e]] === level[u] + 1)) e = next[e]; at[u] = e; if (e >= 0) { path.push(e); u = to[e]; } else { if (u === S) break; level[u] = -1; const p = path.pop(); u = path.length ? to[path[path.length - 1]] : S; at[u] = next[at[u]]; } } }
  for (let k = 0; k < n; k++) out[list[k]] = level[k] >= 0 ? 1 : 0; return out;
}
// Little pieces go: inside smaller than `few` points, holes smaller than `hole`.
export function tidy(m, W, H, few, hole) {
  const N = W * H, id = new Uint8Array(N); for (let i = 0; i < N; i++) { if (id[i]) continue; const v = m[i], q = [i]; id[i] = 1; for (let k = 0; k < q.length; k++) { const j = q[k], x = j % W, y = (j - x) / W; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, n = Y * W + X; if (X >= 0 && Y >= 0 && X < W && Y < H && !id[n] && m[n] === v) { id[n] = 1; q.push(n); } } } if (q.length < (v ? few : hole)) for (const j of q) m[j] = 1 - v; } return m;
}
