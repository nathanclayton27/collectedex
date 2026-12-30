// A set symbol, large: most of the pictures there are of them are 25 to 40 dots wide. So it's drawn again, from its few colors, with sharp edges. Dark ones get a white rim, as they have on a card.
const paper = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h }), apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const ROUGH = /neo4/; // a picture full of single dots (Neo Destiny)

// The colors it's made of, up to five. Dots at an edge are a mix of two, so they count little.
function inks(d, W, H) {
  const l = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = (y * W + x) * 4; if (d[q + 3] < 200) continue; let far = 0; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + u, Y = y + v, r = (Y * W + X) * 4; if (X < 0 || Y < 0 || X >= W || Y >= H || d[r + 3] < 60) continue; far = Math.max(far, Math.hypot(d[q] - d[r], d[q + 1] - d[r + 1], d[q + 2] - d[r + 2])); } l.push([d[q], d[q + 1], d[q + 2], far < 60 ? 1 : .15]); }
  // Where every dot is at an edge, all of them count.
  if (l.filter(p => p[3] === 1).length < l.length * .12) for (const p of l) p[3] = 1;
  let c = []; for (let n = 0; n < 5; n++) { let best = null, most = -1; for (const p of l) { const f = c.length ? Math.min(...c.map(z => apart(z, p))) * p[3] : p[3] * 100; if (f > most) { most = f; best = p; } } if (!best || c.length && most < 60) break; c.push(best.slice(0, 3)); }
  for (let t = 0; t < 6; t++) { const sum = c.map(() => [0, 0, 0, 0]); for (const p of l) { let b = 0, m = 1e9; c.forEach((z, n) => { const f = apart(z, p); if (f < m) { m = f; b = n; } }); for (let e = 0; e < 3; e++) sum[b][e] += p[e] * p[3]; sum[b][3] += p[3]; } c = sum.map((q, n) => q[3] ? q.slice(0, 3).map(v => v / q[3]) : c[n]); } return c;
}
// i: the picture, loaded with CORS. size: how many dots wide and high the canvas is.
export function ink(i, size) {
  const W = i.naturalWidth, H = i.naturalHeight, out = paper(size), o = out.getContext('2d'), rim = Math.round(size * .035), k = Math.min((size - rim * 2) / W, (size - rim * 2) / H), w = Math.round(W * k), h = Math.round(H * k), x = (size - w) / 2, y = (size - h) / 2; let art = i; o.imageSmoothingQuality = 'high';
  const small = paper(W, H), s = small.getContext('2d', { willReadFrequently: true }); s.drawImage(i, 0, 0); const d = s.getImageData(0, 0, W, H).data;
  if (Math.max(W, H) <= 130) {
    const c = inks(d, W, H), u = paper(w * 2, h * 2), g = u.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; if ('filter' in g) g.filter = `blur(${k * 2 * (ROUGH.test(i.src) ? 1.15 : .42)}px)`; g.drawImage(i, 0, 0, u.width, u.height); const e = g.getImageData(0, 0, u.width, u.height), z = e.data;
    for (let q = 0; q < z.length; q += 4) { if (z[q + 3] < 118) { z[q + 3] = 0; continue; } let b = c[0], m = 1e9; for (const v of c) { const f = (v[0] - z[q]) ** 2 + (v[1] - z[q + 1]) ** 2 + (v[2] - z[q + 2]) ** 2; if (f < m) { m = f; b = v; } } z[q] = b[0]; z[q + 1] = b[1]; z[q + 2] = b[2]; z[q + 3] = 255; }
    g.putImageData(e, 0, 0); art = u;
  }
  // How much of its outline is dark.
  let n = 0, dark = 0; for (let v = 0; v < H; v++) for (let q = v * W * 4, u = 0; u < W; u++, q += 4) { if (d[q + 3] < 200) continue; if (u === 0 || v === 0 || u === W - 1 || v === H - 1 || [q - 4, q + 4, q - W * 4, q + W * 4].some(r => d[r + 3] < 60)) { n++; if (d[q] * 3 + d[q + 1] * 6 + d[q + 2] < 900) dark++; } }
  if (dark > n * .3) { const m = paper(size), g = m.getContext('2d'); g.drawImage(art, x, y, w, h); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); for (let a = 0; a < 24; a++) o.drawImage(m, Math.cos(a / 24 * 6.2832) * rim, Math.sin(a / 24 * 6.2832) * rim); }
  o.drawImage(art, x, y, w, h); return out;
}
