// Runs a small ONNX model in plain JavaScript, without packages: enough of it for U²-Net-p (Apache-2.0, github.com/xuebinqin/U-2-Net), which finds what a picture is of.
// net(bytes) → run(rgb, height, width) → how much each point belongs to the subject, 0 to 1. rgb is all of red, then green, then blue; both sizes are multiples of 32.
const F = Float32Array;
export function net(b, made = 320) {
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength), text = x => new TextDecoder().decode(b.subarray(x.a, x.z)), int = p => { let x = 0n, s = 0n; for (;;) { const c = b[p++]; x |= BigInt(c & 127) << s; s += 7n; if (c < 128) return [Number(BigInt.asIntN(64, x)), p]; } };
  function* fields(p, end) { while (p < end) { let k; [k, p] = int(p); const f = k >> 3, t = k & 7; if (t === 0) { let v; [v, p] = int(p); yield { f, v }; } else { let n = t === 5 ? 4 : 8; if (t === 2) [n, p] = int(p); yield { f, a: p, z: p + n }; p += n; } } }
  const ints = y => { if (y.v !== undefined) return [y.v]; const l = []; for (let p = y.a; p < y.z;) { let v; [v, p] = int(p); l.push(v); } return l; };
  const tensor = x => { const t = { dims: [] }; let raw, list = []; for (const y of fields(x.a, x.z)) if (y.f === 1) t.dims.push(...ints(y)); else if (y.f === 2) t.type = y.v; else if (y.f === 7) list.push(...ints(y)); else if (y.f === 8) t.name = text(y); else if (y.f === 9) raw = y; const n = raw ? (raw.z - raw.a) / (t.type === 7 ? 8 : 4) : 0;
    t.data = t.type === 1 ? F.from({ length: n }, (_, i) => view.getFloat32(raw.a + i * 4, true)) : raw ? Array.from({ length: n }, (_, i) => Number(view.getBigInt64(raw.a + i * 8, true))) : list; return t; };
  const graph = [...fields(0, b.length)].find(x => x.f === 7), known = {}, nodes = []; let out;
  for (const x of fields(graph.a, graph.z)) if (x.f === 5) { const t = tensor(x); known[t.name] = t; } else if (x.f === 12) out ??= text([...fields(x.a, x.z)].find(y => y.f === 1)); else if (x.f === 1) {
    const n = { in: [], out: [], at: {} }; for (const y of fields(x.a, x.z)) if (y.f === 1) n.in.push(text(y)); else if (y.f === 2) n.out.push(text(y)); else if (y.f === 4) n.op = text(y);
      else if (y.f === 5) { let name, v = []; for (const z of fields(y.a, y.z)) if (z.f === 1) name = text(z); else if (z.f === 5) v = tensor(z); else if (z.f === 4) v = text(z); else if (z.f === 3) v = z.v; else if (z.f === 8) v.push(...ints(z)); n.at[name] = v; }
    nodes.push(n); }
  // Only what the first answer needs, each result kept as long as somebody still wants it.
  const maker = new Map(nodes.flatMap(n => n.out.map(o => [o, n]))), used = new Set(), ask = [out]; while (ask.length) { const n = maker.get(ask.pop()); if (n && !used.has(n)) { used.add(n); ask.push(...n.in); } } const list = nodes.filter(n => used.has(n)), last = new Map(); list.forEach((n, i) => n.in.forEach(k => last.set(k, i)));
  const fixed = k => !!known[k] || maker.get(k)?.op === 'Constant' || (maker.get(k)?.op === 'Cast' && fixed(maker.get(k).in[0]));
  return (rgb, h, w) => {
    const v = { ...known, [list[0].in[0]]: { dims: [1, 3, h, w], data: rgb } }, size = [h, w];
    for (const [i, n] of list.entries()) { const [x, y] = n.in.map(k => v[k]); let r;
      if (n.op === 'Conv') r = conv(x, y, v[n.in[2]], n.at.pads?.[0] ?? 0, n.at.dilations?.[0] ?? 1); else if (n.op === 'Relu') { r = x; for (let q = 0; q < x.data.length; q++) if (x.data[q] < 0) x.data[q] = 0; } else if (n.op === 'MaxPool') r = pool(x); else if (n.op === 'Resize') r = scale(x, v[n.in[3]].data.slice(2));
      else if (n.op === 'Add') r = { dims: x.dims, data: x.data.map((q, k) => q + y.data[k]) }; else if (n.op === 'Sigmoid') r = { dims: x.dims, data: x.data.map(q => 1 / (1 + Math.exp(-q))) }; else if (n.op === 'Constant') r = n.at.value; else if (n.op === 'Shape') r = { dims: [4], data: x.dims };
      else if (n.op === 'Gather') r = { dims: [], data: [y.data[0]].map(k => x.data[k]) }; else if (n.op === 'Unsqueeze' || n.op === 'Cast') r = x; else if (n.op === 'Slice') { const a = v[n.in[1]].data[0], z = v[n.in[2]].data[0]; r = { data: x.data.slice(a, z), dims: [] }; }
      else if (n.op === 'Concat') { const all = n.in.map(k => v[k]); if (all[0].data instanceof F) { const d = new F(all.reduce((s, t) => s + t.data.length, 0)); let q = 0; for (const t of all) { d.set(t.data, q); q += t.data.length; } r = { dims: [1, all.reduce((s, t) => s + t.dims[1], 0), ...all[0].dims.slice(2)], data: d }; }
        // Sizes that were written down for the square the model was made for.
        else r = { dims: [], data: all.flatMap((t, k) => [...t.data].map((q, j) => t.data.length === 2 && fixed(n.in[k]) ? Math.ceil(q * size[j] / made) : q)) }; }
      else throw Error('Unknown step ' + n.op);
      v[n.out[0]] = r; for (const k of n.in) if (last.get(k) === i && !known[k]) delete v[k]; }
    return v[out].data;
  };
}
function conv(x, k, bias, pad, gap) {
  const [, C, h, w] = x.dims, [O, , K] = k.dims, W = w + pad * 2, H = h + pad * 2, src = pad ? new F(C * H * W) : x.data, out = new F(O * h * w), n = h * w;
  if (pad) for (let c = 0; c < C; c++) for (let y = 0; y < h; y++) src.set(x.data.subarray((c * h + y) * w, (c * h + y + 1) * w), (c * H + y + pad) * W + pad);
  for (let o = 0; o < O; o++) { const to = out.subarray(o * n, o * n + n).fill(bias ? bias.data[o] : 0);
    for (let c = 0; c < C; c++) { const p = (o * C + c) * K * K, q = k.data, from = src.subarray(c * H * W, (c + 1) * H * W); if (K === 1) { const a = q[p]; for (let i = 0; i < n; i++) to[i] += a * from[i]; } else three(to, from, h, w, W, gap, q[p], q[p + 1], q[p + 2], q[p + 3], q[p + 4], q[p + 5], q[p + 6], q[p + 7], q[p + 8]); } }
  return { dims: [1, O, h, w], data: out };
}
function three(to, from, h, w, W, g, a, b, c, d, e, f, i, j, k) { for (let y = 0, t = 0; y < h; y++) { let p = y * W, q = p + g * W, r = q + g * W; for (let x = 0; x < w; x++, t++, p++, q++, r++) to[t] += a * from[p] + b * from[p + g] + c * from[p + 2 * g] + d * from[q] + e * from[q + g] + f * from[q + 2 * g] + i * from[r] + j * from[r + g] + k * from[r + 2 * g]; } }
function pool(x) { const [, C, h, w] = x.dims, H = Math.ceil(h / 2), W = Math.ceil(w / 2), out = new F(C * H * W), s = x.data; for (let c = 0; c < C; c++) for (let y = 0; y < H; y++) for (let u = 0; u < W; u++) { const a = (c * h + y * 2) * w + u * 2, r = u * 2 + 1 < w, b = y * 2 + 1 < h; let m = s[a]; if (r && s[a + 1] > m) m = s[a + 1]; if (b && s[a + w] > m) m = s[a + w]; if (r && b && s[a + w + 1] > m) m = s[a + w + 1]; out[(c * H + y) * W + u] = m; } return { dims: [1, C, H, W], data: out }; }
function scale(x, [H, W]) { const [, C, h, w] = x.dims, out = new F(C * H * W), s = x.data, spot = (i, N, n) => { const p = Math.max(0, Math.min(n - 1, (i + .5) * n / N - .5)), a = Math.floor(p); return [a, Math.min(n - 1, a + 1), p - a]; }, X = Array.from({ length: W }, (_, i) => spot(i, W, w)); for (let c = 0; c < C; c++) for (let y = 0; y < H; y++) { const [a, b, f] = spot(y, H, h), A = (c * h + a) * w, B = (c * h + b) * w, t = (c * H + y) * W; for (let i = 0; i < W; i++) { const [l, r, g] = X[i]; out[t + i] = (s[A + l] * (1 - g) + s[A + r] * g) * (1 - f) + (s[B + l] * (1 - g) + s[B + r] * g) * f; } } return { dims: [1, C, H, W], data: out }; }
